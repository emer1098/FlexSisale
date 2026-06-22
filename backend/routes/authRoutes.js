const express = require('express');
const {
  login,
  crearUsuario,
  obtenerPerfil,
  usuariosRegistrados,
} = require('../controllers/authController');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/registro', crearUsuario);
router.get('/perfil', protect, obtenerPerfil);

module.exports = router;
