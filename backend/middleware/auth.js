const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');
const Usuario = require('../models/Usuario');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new AppError('No estás autorizado para acceder a este recurso', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = await Usuario.findById(decoded.id);

    if (!req.usuario) {
      throw new AppError('El usuario no existe', 404);
    }

    if (req.usuario.estado === 'Inactivo') {
      throw new AppError('Tu cuenta está inactiva', 403);
    }

    next();
  } catch (error) {
    next(error);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol)) {
      return next(
        new AppError(`Solo los usuarios con rol ${roles.join(' o ')} pueden acceder a este recurso`, 403)
      );
    }
    next();
  };
};

module.exports = { protect, authorize };
