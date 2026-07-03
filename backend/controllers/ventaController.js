const { z } = require('zod');
const mongoose = require('mongoose');
const Venta = require('../models/Venta');
const Producto = require('../models/Producto');
const Cliente = require('../models/Cliente');
const StockMovimiento = require('../models/StockMovimiento');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../middleware/asyncHandler');

const detalleSchema = z.object({
  producto: z.string().refine((id) => mongoose.Types.ObjectId.isValid(id), 'Producto invalido'),
  cantidad: z.number().min(1),
});

const ventaSchema = z.object({
  detalles: z.array(detalleSchema).min(1, 'Debe haber al menos un detalle'),
  cliente: z.string().refine((id) => mongoose.Types.ObjectId.isValid(id), 'Cliente invalido').optional(),
  descuento: z.number().min(0).default(0),
  metodoPago: z.enum(['Efectivo', 'Tarjeta', 'Transferencia']),
  tipoComprobante: z.enum(['Boleta', 'Factura']),
});

const calcularPrecioVenta = (producto, cantidad) => {
  if (cantidad > 3) {
    return producto.precioMayorista || Number((producto.precioUnitario * 0.9).toFixed(2));
  }

  return producto.precioUnitario;
};

const generarNumeroVenta = async () => {
  const ultimaVenta = await Venta.findOne({ numeroVenta: /^VNT-\d+$/ }).sort({ numeroVenta: -1 });
  const ultimoNumero = ultimaVenta ? Number(ultimaVenta.numeroVenta.split('-')[1]) : 0;
  return `VNT-${String(ultimoNumero + 1).padStart(6, '0')}`;
};

const crearVentaConNumeroUnico = async (ventaData, intentos = 5) => {
  for (let intento = 0; intento < intentos; intento += 1) {
    const numeroVenta = await generarNumeroVenta();

    try {
      return await Venta.create({
        ...ventaData,
        numeroVenta,
      });
    } catch (error) {
      if (error.code === 11000 && intento < intentos - 1) {
        continue;
      }
      throw error;
    }
  }

  throw new AppError('No se pudo generar un numero de venta unico', 500);
};

const restaurarStock = async (detalles) => {
  await Promise.all(
    detalles.map((detalle) =>
      Producto.findByIdAndUpdate(detalle.producto, { $inc: { stock: detalle.cantidad } })
    )
  );
};

// RF15: Sale creation with server-side pricing and guarded stock updates.
exports.crearVenta = asyncHandler(async (req, res, next) => {
  const data = ventaSchema.parse(req.body);

  if (data.cliente) {
    const cliente = await Cliente.findById(data.cliente);
    if (!cliente) {
      throw new AppError('Cliente no encontrado', 404);
    }
  }

  const cantidadesPorProducto = new Map();
  for (const detalle of data.detalles) {
    const cantidadActual = cantidadesPorProducto.get(detalle.producto) || 0;
    cantidadesPorProducto.set(detalle.producto, cantidadActual + detalle.cantidad);
  }

  let subtotal = 0;
  const detallesConSubtotal = [];

  for (const [productoId, cantidad] of cantidadesPorProducto) {
    const producto = await Producto.findById(productoId);

    if (!producto || producto.estado !== 'Activo') {
      throw new AppError(`Producto ${productoId} no encontrado o inactivo`, 404);
    }

    if (producto.stock < cantidad) {
      throw new AppError(
        `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}, Solicitado: ${cantidad}`,
        400
      );
    }

    const precioUnitario = calcularPrecioVenta(producto, cantidad);
    const subtotalDetalle = Number((cantidad * precioUnitario).toFixed(2));

    subtotal += subtotalDetalle;
    detallesConSubtotal.push({
      producto: producto._id,
      cantidad,
      precioUnitario,
      subtotal: subtotalDetalle,
    });
  }

  const detallesDescontados = [];
  let venta;

  try {
    for (const detalle of detallesConSubtotal) {
      const productoActualizado = await Producto.findOneAndUpdate(
        {
          _id: detalle.producto,
          estado: 'Activo',
          stock: { $gte: detalle.cantidad },
        },
        { $inc: { stock: -detalle.cantidad } },
        { new: true }
      );

      if (!productoActualizado) {
        throw new AppError('Stock insuficiente. La venta fue actualizada por otra operacion.', 409);
      }

      detallesDescontados.push(detalle);
    }

    // Calculate totals - IGV (18%) only applies to Factura
    const descuentoAplicado = Math.min(data.descuento || 0, subtotal);
    const total = Number((subtotal - descuentoAplicado).toFixed(2));
    const esFactura = data.tipoComprobante === 'Factura';
    const subtotalNeto = esFactura ? Number((total / 1.18).toFixed(2)) : total;
    const igv = esFactura ? Number((total - subtotalNeto).toFixed(2)) : 0;

    // Create sale
    venta = await crearVentaConNumeroUnico({
      usuario: req.usuario._id,
      cliente: data.cliente || undefined,
      detalles: detallesConSubtotal,
      subtotal: subtotalNeto,
      descuento: descuentoAplicado,
      igv,
      total,
      metodoPago: data.metodoPago,
      tipoComprobante: data.tipoComprobante,
      estado: 'Completada',
    });

    // Record stock movements
    await Promise.all(
      detallesConSubtotal.map(async (detalle) => {
        const prod = await Producto.findById(detalle.producto).select('stock');
        return StockMovimiento.create({
          producto: detalle.producto,
          tipo: 'salida',
          cantidad: detalle.cantidad,
          stockAnterior: (prod?.stock || 0) + detalle.cantidad,
          stockNuevo: prod?.stock || 0,
          referencia: {
            tipo: 'venta',
            id: venta._id,
            descripcion: `Venta #${venta.numeroVenta}`,
          },
          usuario: req.usuario._id,
          motivo: `Venta registrada - ${venta.numeroVenta}`,
        });
      })
    );
  } catch (error) {
    if (!venta && detallesDescontados.length > 0) {
      await restaurarStock(detallesDescontados);
    }
    throw error;
  }

  const ventaPopulated = await Venta.findById(venta._id)
    .populate('usuario', 'nombre')
    .populate('cliente', 'nombre email')
    .populate('detalles.producto', 'nombre codigo');

  res.status(201).json({
    success: true,
    venta: ventaPopulated,
    mensaje: 'Venta registrada exitosamente',
  });
});

exports.obtenerVentas = asyncHandler(async (req, res, next) => {
  const { estado, usuario, fecha, page = 1, limit = 10 } = req.query;

  const filtro = {};
  if (estado) filtro.estado = estado;
  if (usuario) filtro.usuario = usuario;
  if (fecha) {
    const date = new Date(fecha);
    filtro.fecha = {
      $gte: new Date(date.setHours(0, 0, 0, 0)),
      $lt: new Date(date.setHours(23, 59, 59, 999)),
    };
  }

  const ventas = await Venta.find(filtro)
    .populate('usuario', 'nombre')
    .populate('cliente', 'nombre')
    .populate('detalles.producto', 'nombre codigo')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ fecha: -1 });

  const total = await Venta.countDocuments(filtro);

  res.status(200).json({
    success: true,
    ventas,
    paginacion: {
      total,
      pagina: page,
      paginas: Math.ceil(total / limit),
    },
  });
});

exports.obtenerVentaPorId = asyncHandler(async (req, res, next) => {
  const venta = await Venta.findById(req.params.id)
    .populate('usuario', 'nombre')
    .populate('cliente', 'nombre email')
    .populate('detalles.producto', 'nombre codigo');

  if (!venta) {
    throw new AppError('Venta no encontrada', 404);
  }

  res.status(200).json({
    success: true,
    venta,
  });
});

// RF18: Cancel sale - only Admin, restore stock, audit log
exports.cancelarVenta = asyncHandler(async (req, res, next) => {
  const { motivo } = req.body;

  if (!motivo || motivo.trim().length === 0) {
    throw new AppError('El motivo de cancelación es requerido', 400);
  }

  const venta = await Venta.findById(req.params.id);

  if (!venta) {
    throw new AppError('Venta no encontrada', 404);
  }

  if (venta.estado === 'Cancelada') {
    throw new AppError('La venta ya está cancelada', 400);
  }

  try {
    // Restore stock for each product
    for (const detalle of venta.detalles) {
      await Producto.findByIdAndUpdate(
        detalle.producto,
        { $inc: { stock: detalle.cantidad } }
      );
    }

    // Record stock movements for cancellation (restore)
    await Promise.all(
      venta.detalles.map(async (detalle) => {
        const prod = await Producto.findById(detalle.producto).select('stock');
        return StockMovimiento.create({
          producto: detalle.producto,
          tipo: 'entrada',
          cantidad: detalle.cantidad,
          stockAnterior: (prod?.stock || 0) - detalle.cantidad,
          stockNuevo: prod?.stock || 0,
          referencia: {
            tipo: 'cancelacion',
            id: venta._id,
            descripcion: `Cancelación #${venta.numeroVenta}`,
          },
          usuario: req.usuario._id,
          motivo: `Cancelación de venta - ${motivo}`,
        });
      })
    );

    // Update sale status with audit info
    venta.estado = 'Cancelada';
    venta.motivoCancelacion = motivo;
    venta.usuarioCancelacion = req.usuario._id;
    venta.fechaCancelacion = new Date();

    await venta.save();

    const ventaPopulated = await Venta.findById(venta._id)
      .populate('usuario', 'nombre')
      .populate('usuarioCancelacion', 'nombre')
      .populate('detalles.producto', 'nombre');

    res.status(200).json({
      success: true,
      venta: ventaPopulated,
      mensaje: 'Venta cancelada exitosamente. Stock restaurado.',
    });
  } catch (error) {
    throw error;
  }
});

exports.obtenerHistorialClientes = asyncHandler(async (req, res, next) => {
  const ventas = await Venta.find({ cliente: { $ne: null } })
    .populate('usuario', 'nombre')
    .populate('cliente', 'nombre email dni ruc telefono')
    .populate('detalles.producto', 'nombre codigo')
    .sort({ fecha: -1 })
    .limit(500);

  const historialMap = new Map();

  for (const venta of ventas) {
    const clienteId = venta.cliente._id.toString();
    if (!historialMap.has(clienteId)) {
      historialMap.set(clienteId, {
        cliente: venta.cliente,
        totalGastado: 0,
        totalCompras: 0,
        ventas: [],
      });
    }
    const entry = historialMap.get(clienteId);
    entry.totalGastado += venta.total;
    entry.totalCompras += 1;
    entry.ventas.push({
      _id: venta._id,
      numeroVenta: venta.numeroVenta,
      fecha: venta.fecha,
      total: venta.total,
      estado: venta.estado,
      detalles: venta.detalles,
      metodoPago: venta.metodoPago,
      tipoComprobante: venta.tipoComprobante,
      usuario: venta.usuario,
    });
  }

  const historial = Array.from(historialMap.values()).sort((a, b) => {
    const aLast = new Date(a.ventas[0]?.fecha || 0).getTime();
    const bLast = new Date(b.ventas[0]?.fecha || 0).getTime();
    return bLast - aLast;
  });

  res.status(200).json({
    success: true,
    historial,
  });
});

exports.obtenerResumenVentas = asyncHandler(async (req, res, next) => {
  const { desde, hasta } = req.query;

  const filtro = { estado: 'Completada' };

  if (desde || hasta) {
    filtro.fecha = {};
    if (desde) filtro.fecha.$gte = new Date(desde);
    if (hasta) filtro.fecha.$lte = new Date(hasta);
  }

  const resumen = await Venta.aggregate([
    { $match: filtro },
    {
      $group: {
        _id: null,
        totalVentas: { $sum: 1 },
        montoTotal: { $sum: '$total' },
        montoDescuentos: { $sum: '$descuento' },
        igvTotal: { $sum: '$igv' },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    resumen: resumen[0] || {
      totalVentas: 0,
      montoTotal: 0,
      montoDescuentos: 0,
      igvTotal: 0,
    },
  });
});
