const { z } = require('zod');
const Cliente = require('../models/Cliente');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../middleware/asyncHandler');

const clienteSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefono: z.string().optional(),
  dni: z.string().optional(),
  ruc: z.string().optional(),
  direccion: z.string().optional(),
});

exports.crearCliente = asyncHandler(async (req, res, next) => {
  const data = clienteSchema.parse(req.body);

  if (data.dni) {
    const clienteDNI = await Cliente.findOne({ dni: data.dni });
    if (clienteDNI) {
      throw new AppError('El DNI ya existe', 400);
    }
  }

  if (data.ruc) {
    const clienteRUC = await Cliente.findOne({ ruc: data.ruc });
    if (clienteRUC) {
      throw new AppError('El RUC ya existe', 400);
    }
  }

  const cliente = await Cliente.create(data);

  res.status(201).json({
    success: true,
    cliente,
  });
});

exports.obtenerClientes = asyncHandler(async (req, res, next) => {
  const { estado, page = 1, limit = 10 } = req.query;

  const filtro = {};
  if (estado) filtro.estado = estado;

  const clientes = await Cliente.find(filtro)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Cliente.countDocuments(filtro);

  res.status(200).json({
    success: true,
    clientes,
    paginacion: {
      total,
      pagina: page,
      paginas: Math.ceil(total / limit),
    },
  });
});

exports.obtenerClientePorId = asyncHandler(async (req, res, next) => {
  const cliente = await Cliente.findById(req.params.id);

  if (!cliente) {
    throw new AppError('Cliente no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    cliente,
  });
});

// RF29: Autocomplete search for DNI/RUC
exports.buscarClientePorDNIRUC = asyncHandler(async (req, res, next) => {
  const { q } = req.query;

  if (!q || q.length < 2) {
    throw new AppError('La búsqueda debe tener al menos 2 caracteres', 400);
  }

  const clienteLocal = await Cliente.findOne({
    $or: [
      { dni: { $regex: q, $options: 'i' } },
      { ruc: { $regex: q, $options: 'i' } },
      { nombre: { $regex: q, $options: 'i' } },
    ],
    estado: 'Activo',
  });

  if (clienteLocal) {
    return res.status(200).json({
      success: true,
      cliente: clienteLocal,
    });
  }

  if (q.length === 8 || q.length === 11) {
    try {
      let nombreExt = '';
      if (q.length === 8) {
        const resExt = await fetch(`https://api.apis.net.pe/v1/dni?numero=${q}`);
        if (resExt.ok) {
          const data = await resExt.json();
          nombreExt = data.nombre || `${data.nombres} ${data.apellidoPaterno} ${data.apellidoMaterno}`;
        }
      } else {
        const resExt = await fetch(`https://api.apis.net.pe/v1/ruc?numero=${q}`);
        if (resExt.ok) {
          const data = await resExt.json();
          nombreExt = data.nombre || data.razonSocial;
        }
      }

      if (nombreExt) {
        const nuevoCliente = await Cliente.create({
          nombre: nombreExt,
          dni: q.length === 8 ? q : undefined,
          ruc: q.length === 11 ? q : undefined,
        });

        return res.status(200).json({
          success: true,
          cliente: nuevoCliente,
        });
      }
    } catch (err) {
      console.error('Error fetching from external API:', err);
    }
  }

  res.status(200).json({
    success: true,
    cliente: null,
  });
});

exports.actualizarCliente = asyncHandler(async (req, res, next) => {
  const data = clienteSchema.partial().parse(req.body);

  const cliente = await Cliente.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });

  if (!cliente) {
    throw new AppError('Cliente no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    cliente,
  });
});

exports.desactivarCliente = asyncHandler(async (req, res, next) => {
  const cliente = await Cliente.findByIdAndUpdate(
    req.params.id,
    { estado: 'Inactivo' },
    { new: true }
  );

  if (!cliente) {
    throw new AppError('Cliente no encontrado', 404);
  }

  res.status(200).json({
    success: true,
    mensaje: 'Cliente desactivado correctamente',
    cliente,
  });
});
