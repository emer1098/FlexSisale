const jwt = require('jsonwebtoken');
const { z } = require('zod');
const Usuario = require('../models/Usuario');
const { AppError } = require('../middleware/errorHandler');
const asyncHandler = require('../middleware/asyncHandler');

// Validation schemas
const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  contraseña: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

const crearUsuarioSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  contraseña: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  rol: z.enum(['Administrador', 'Cajero']).optional(),
});

const generarToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRY || '8h',
  });
};

exports.login = asyncHandler(async (req, res, next) => {
  const { email, contraseña } = loginSchema.parse(req.body);

  const usuario = await Usuario.findOne({ email }).select('+contraseña');
  if (!usuario || !(await usuario.compararContraseña(contraseña))) {
    throw new AppError('Email o contraseña incorrectos', 401);
  }

  if (usuario.estado === 'Inactivo') {
    throw new AppError('Tu cuenta está inactiva', 403);
  }

  usuario.ultimoAcceso = new Date();
  await usuario.save();

  const token = generarToken(usuario._id);

  res.status(200).json({
    success: true,
    token,
    usuario: {
      id: usuario._id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    },
  });
});

exports.crearUsuario = asyncHandler(async (req, res, next) => {
  const data = crearUsuarioSchema.parse(req.body);

  const usuarioExistente = await Usuario.findOne({ email: data.email });
  if (usuarioExistente) {
    throw new AppError('El email ya está registrado', 400);
  }

  const usuario = await Usuario.create(data);

  const token = generarToken(usuario._id);

  res.status(201).json({
    success: true,
    token,
    usuario: {
      id: usuario._id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    },
  });
});

exports.obtenerPerfil = asyncHandler(async (req, res, next) => {
  res.status(200).json({
    success: true,
    usuario: {
      id: req.usuario._id,
      nombre: req.usuario.nombre,
      email: req.usuario.email,
      rol: req.usuario.rol,
      estado: req.usuario.estado,
      ultimoAcceso: req.usuario.ultimoAcceso,
    },
  });
});
