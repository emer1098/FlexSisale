const { z } = require('zod');
const Producto = require('../models/Producto');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../middleware/asyncHandler');

const productoSchema = z.object({
  codigo: z.string().min(1, 'El código es requerido'),
  nombre: z.string().min(1, 'El nombre es requerido'),
  descripcion: z.string().optional(),
  imagen: z.string().optional().nullable(),
  precioUnitario: z.number().min(0, 'El precio debe ser mayor o igual a 0'),
  precioMayorista: z.number().min(0, 'El precio mayorista debe ser mayor o igual a 0').optional().nullable(),
  costoUnitario: z.number().min(0, 'El costo debe ser mayor o igual a 0').optional().nullable(),
  stock: z.number().min(0, 'El stock debe ser mayor o igual a 0'),
  categoria: z.string().min(1, 'La categoría es requerida'),
});

exports.crearProducto = asyncHandler(async (req, res, next) => {
  const data = productoSchema.parse(req.body);

  const productoExistente = await Producto.findOne({ codigo: data.codigo });
  if (productoExistente) {
    throw new AppError('El código del producto ya existe', 400);
  }

  const producto = await Producto.create(data);

  res.status(201).json({
    success: true,
    producto,
  });
});

exports.obtenerProductos = asyncHandler(async (req, res, next) => {
  const { categoria, estado, page = 1, limit = 10 } = req.query;

  const filtro = {};
  if (categoria) filtro.categoria = categoria;
  if (estado) filtro.estado = estado;

  const productos = await Producto.find(filtro)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Producto.countDocuments(filtro);

  res.status(200).json({
    success: true,
    productos,
    paginacion: {
      total,
      pagina: page,
      paginas: Math.ceil(total / limit),
    },
  });
});

exports.obtenerProductoPorId = asyncHandler(async (req, res, next) => {
  const producto = await Producto.findById(req.params.id);

  if (!producto) {
    throw new AppError('Producto no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    producto,
  });
});

exports.buscarProductos = asyncHandler(async (req, res, next) => {
  const { q, tipo = 'nombre' } = req.query;

  if (!q || q.length < 2) {
    throw new AppError('La búsqueda debe tener al menos 2 caracteres', 400);
  }

  let filtro = { estado: 'Activo' };

  if (tipo === 'codigo') {
    filtro.codigo = { $regex: q, $options: 'i' };
  } else if (tipo === 'nombre') {
    filtro.nombre = { $regex: q, $options: 'i' };
  } else {
    filtro.$text = { $search: q };
  }

  const productos = await Producto.find(filtro).limit(10);

  res.status(200).json({
    success: true,
    productos,
  });
});

exports.actualizarProducto = asyncHandler(async (req, res, next) => {
  const data = productoSchema.partial().parse(req.body);

  const producto = await Producto.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });

  if (!producto) {
    throw new AppError('Producto no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    producto,
  });
});

exports.eliminarProducto = asyncHandler(async (req, res, next) => {
  const producto = await Producto.findByIdAndDelete(req.params.id);

  if (!producto) {
    throw new AppError('Producto no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    mensaje: 'Producto eliminado correctamente',
  });
});

exports.desactivarProducto = asyncHandler(async (req, res, next) => {
  const producto = await Producto.findByIdAndUpdate(
    req.params.id,
    { estado: 'Inactivo' },
    { new: true }
  );

  if (!producto) {
    throw new AppError('Producto no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    mensaje: 'Producto desactivado correctamente',
    producto,
  });
});
