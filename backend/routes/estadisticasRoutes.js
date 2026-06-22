const express = require('express');
const { obtenerEstadisticas } = require('../controllers/estadisticasController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', authorize('Administrador'), obtenerEstadisticas);

module.exports = router;
