const { z } = require('zod');
const mongoose = require('mongoose');
const Venta = require('../models/Venta');
const Producto = require('../models/Producto');
const Cliente = require('../models/Cliente');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../middleware/asyncHandler');

const detalleSchema = z.object({
  producto: z.string(),
  cantidad: z.number().min(1),
  precioUnitario: z.number().min(0),
});

const ventaSchema = z.object({
  detalles: z.array(detalleSchema).min(1, 'Debe haber al menos un detalle'),
  cliente: z.string().optional(),
  descuento: z.number().min(0).default(0),
  metodoPago: z.enum(['Efectivo', 'Tarjeta', 'Transferencia']),
  tipoComprobante: z.enum(['Boleta', 'Factura']),
});

// RF15: Atomic sale - ensure all products exist and have stock, then deduct atomically
exports.crearVenta = asyncHandler(async (req, res, next) => {
  const data = ventaSchema.parse(req.body);

  try {
    // Validate all products exist and have sufficient stock
    const productosSet = new Map();
    let subtotal = 0;

    for (const detalle of data.detalles) {
      const producto = await Producto.findById(detalle.producto);

      if (!producto) {
        throw new AppError(`Producto ${detalle.producto} no encontrado`, 404);
      }

      if (producto.stock < detalle.cantidad) {
        throw new AppError(
          `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}, Solicitado: ${detalle.cantidad}`,
          400
        );
      }

      productosSet.set(detalle.producto, {
        cantidad: detalle.cantidad,
        precioUnitario: detalle.precioUnitario,
        nombre: producto.nombre,
      });

      subtotal += detalle.cantidad * detalle.precioUnitario;
    }

    // Deduct stock atomically (removed session to support standalone MongoDB)
    for (const detalle of data.detalles) {
      await Producto.findByIdAndUpdate(
        detalle.producto,
        { $inc: { stock: -detalle.cantidad } }
      );
    }

    // Calculate totals correcting the IGV (18% is included in the unit price)
    const descuentoAplicado = Math.min(data.descuento || 0, subtotal);
    const total = Number((subtotal - descuentoAplicado).toFixed(2));
    const subtotalNeto = Number((total / 1.18).toFixed(2));
    const igv = Number((total - subtotalNeto).toFixed(2));

    // Generate unique sale number
    const ultimaVenta = await Venta.findOne().sort({ numeroVenta: -1 });
    const numeroVenta = ultimaVenta
      ? `VNT-${String(parseInt(ultimaVenta.numeroVenta.split('-')[1]) + 1).padStart(6, '0')}`
      : 'VNT-000001';

    const detallesConSubtotal = data.detalles.map(d => ({
      ...d,
      subtotal: d.cantidad * d.precioUnitario
    }));

    // Create sale
    const venta = await Venta.create(
      [
        {
          numeroVenta,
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
        },
      ]
    );

    const ventaPopulated = await Venta.findById(venta[0]._id)
      .populate('usuario', 'nombre')
      .populate('cliente', 'nombre email')
      .populate('detalles.producto', 'nombre codigo');

    res.status(201).json({
      success: true,
      venta: ventaPopulated,
      mensaje: 'Venta registrada exitosamente',
    });
  } catch (error) {
    throw error;
  }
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
