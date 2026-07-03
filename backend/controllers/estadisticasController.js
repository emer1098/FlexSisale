const asyncHandler = require('../middleware/asyncHandler');
const Venta = require('../models/Venta');
const Producto = require('../models/Producto');
const { AppError } = require('../middleware/errorHandler');
const mongoose = require('mongoose');

exports.obtenerEstadisticas = asyncHandler(async (req, res, next) => {
  // Rango de fechas para "Hoy"
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  // 1. Resumen de Ventas (Ingresos y Ganancias de Hoy)
  const ventasHoy = await Venta.aggregate([
    {
      $match: {
        fecha: { $gte: startOfDay, $lte: endOfDay },
        estado: 'Completada',
      },
    },
    { $unwind: '$detalles' },
    {
      $lookup: {
        from: 'productos',
        localField: 'detalles.producto',
        foreignField: '_id',
        as: 'productoInfo',
      },
    },
    { $unwind: '$productoInfo' },
    {
      $group: {
        _id: null,
        ingresosTotales: { $sum: '$detalles.subtotal' },
        costoTotal: { 
          $sum: { $multiply: ['$detalles.cantidad', { $ifNull: ['$productoInfo.costoUnitario', 0] }] }
        },
        cantidadVentas: { $addToSet: '$_id' }, // Para contar ventas únicas
      },
    },
  ]);

  const resumenVentas = ventasHoy.length > 0 ? {
    ingresos: ventasHoy[0].ingresosTotales,
    ganancia: ventasHoy[0].ingresosTotales - ventasHoy[0].costoTotal,
    totalVentas: ventasHoy[0].cantidadVentas.length,
  } : {
    ingresos: 0,
    ganancia: 0,
    totalVentas: 0,
  };

  // 2. Gráfico de últimos 7 días
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0,0,0,0);

  const ventasSemana = await Venta.aggregate([
    {
      $match: {
        fecha: { $gte: sevenDaysAgo },
        estado: 'Completada',
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$fecha", timezone: "-05:00" } },
        total: { $sum: '$total' },
        cantidad: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  // 3. Análisis de Inventario
  const inventarioStats = await Producto.aggregate([
    { $match: { estado: 'Activo' } },
    {
      $group: {
        _id: null,
        valorTotalVenta: { $sum: { $multiply: ['$precioUnitario', '$stock'] } },
        valorTotalCosto: { $sum: { $multiply: [{ $ifNull: ['$costoUnitario', 0] }, '$stock'] } },
        totalProductos: { $sum: 1 },
      }
    }
  ]);

  const stockBajo = await Producto.find({ estado: 'Activo', stock: { $lte: 10 } })
    .select('codigo nombre stock precioUnitario categoria')
    .sort({ stock: 1 })
    .limit(10);

  // 5. Últimas 5 transacciones
  const ultimasVentas = await Venta.find({})
    .populate('usuario', 'nombre')
    .populate('cliente', 'nombre')
    .sort({ fecha: -1 })
    .limit(5)
    .lean();

  const ultimasTransacciones = ultimasVentas.map(v => ({
    _id: v._id,
    numeroVenta: v.numeroVenta,
    fecha: v.fecha,
    total: v.total,
    estado: v.estado,
    tipoComprobante: v.tipoComprobante,
    metodoPago: v.metodoPago,
    cliente: v.cliente,
    usuario: v.usuario,
  }));

  // 4. Productos más vendidos
  const topProductos = await Venta.aggregate([
    { $match: { estado: 'Completada' } },
    { $unwind: '$detalles' },
    {
      $group: {
        _id: '$detalles.producto',
        cantidadVendida: { $sum: '$detalles.cantidad' },
        ingresosGenerados: { $sum: '$detalles.subtotal' }
      }
    },
    { $sort: { cantidadVendida: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'productos',
        localField: '_id',
        foreignField: '_id',
        as: 'productoInfo'
      }
    },
    { $unwind: '$productoInfo' },
    {
      $project: {
        _id: 1,
        nombre: '$productoInfo.nombre',
        codigo: '$productoInfo.codigo',
        cantidadVendida: 1,
        ingresosGenerados: 1
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      resumenVentas,
      ventasSemana,
      inventario: inventarioStats.length > 0 ? inventarioStats[0] : null,
      stockBajo,
      topProductos,
      ultimasTransacciones
    }
  });
});
