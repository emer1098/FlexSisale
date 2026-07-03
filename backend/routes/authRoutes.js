const express = require('express');
const {
  login,
  crearUsuario,
  obtenerPerfil,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/registro', protect, authorize('Administrador'), crearUsuario);
router.get('/perfil', protect, obtenerPerfil);

module.exports = router;
