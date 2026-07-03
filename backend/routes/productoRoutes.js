const express = require('express');
const {
  crearProducto,
  obtenerProductos,
  obtenerProductoPorId,
  buscarProductos,
  actualizarProducto,
  eliminarProducto,
  desactivarProducto,
} = require('../controllers/productoController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', authorize('Administrador'), crearProducto);
router.get('/', obtenerProductos);
router.get('/buscar', buscarProductos);
router.get('/:id', obtenerProductoPorId);
router.put('/:id', authorize('Administrador'), actualizarProducto);
router.delete('/:id', authorize('Administrador'), eliminarProducto);
router.patch('/:id/desactivar', authorize('Administrador'), desactivarProducto);

module.exports = router;
