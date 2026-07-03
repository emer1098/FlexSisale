const express = require('express');
const {
  obtenerMovimientos,
  obtenerResumenMovimientos,
} = require('../controllers/stockMovimientoController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', authorize('Administrador'), obtenerMovimientos);
router.get('/resumen', authorize('Administrador'), obtenerResumenMovimientos);

module.exports = router;
