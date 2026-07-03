const asyncHandler = require('../middleware/asyncHandler');
const StockMovimiento = require('../models/StockMovimiento');

exports.obtenerMovimientos = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 50, desde, hasta, producto } = req.query;

  const filtro = {};

  if (producto) {
    filtro.producto = producto;
  }

  if (desde || hasta) {
    filtro.createdAt = {};
    if (desde) filtro.createdAt.$gte = new Date(desde);
    if (hasta) {
      const hastaDate = new Date(hasta);
      hastaDate.setHours(23, 59, 59, 999);
      filtro.createdAt.$lte = hastaDate;
    }
  }

  const movimientos = await StockMovimiento.find(filtro)
    .populate('producto', 'nombre codigo categoria')
    .populate('usuario', 'nombre')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await StockMovimiento.countDocuments(filtro);

  res.status(200).json({
    success: true,
    movimientos,
    paginacion: {
      total,
      pagina: page * 1,
      paginas: Math.ceil(total / limit),
    },
  });
});

exports.obtenerResumenMovimientos = asyncHandler(async (req, res, next) => {
  const { desde, hasta } = req.query;

  const filtro = {};
  if (desde || hasta) {
    filtro.createdAt = {};
    if (desde) filtro.createdAt.$gte = new Date(desde);
    if (hasta) {
      const hastaDate = new Date(hasta);
      hastaDate.setHours(23, 59, 59, 999);
      filtro.createdAt.$lte = hastaDate;
    }
  }

  const resumen = await StockMovimiento.aggregate([
    { $match: filtro },
    {
      $group: {
        _id: '$tipo',
        totalMovimientos: { $sum: 1 },
        totalCantidad: { $sum: '$cantidad' },
      },
    },
  ]);

  const totalMovimientos = await StockMovimiento.countDocuments(filtro);

  res.status(200).json({
    success: true,
    resumen: {
      totalMovimientos,
      porTipo: resumen,
    },
  });
});
