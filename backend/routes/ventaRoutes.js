const express = require('express');
const {
  crearVenta,
  obtenerVentas,
  obtenerVentaPorId,
  cancelarVenta,
  obtenerResumenVentas,
} = require('../controllers/ventaController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', crearVenta);
router.get('/', obtenerVentas);
router.get('/resumen', obtenerResumenVentas);
router.get('/:id', obtenerVentaPorId);
router.patch('/:id/cancelar', authorize('Administrador'), cancelarVenta);

module.exports = router;
