const express = require('express');
const {
  crearCliente,
  obtenerClientes,
  obtenerClientePorId,
  buscarClientePorDNIRUC,
  actualizarCliente,
  desactivarCliente,
} = require('../controllers/clienteController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', crearCliente);
router.get('/', obtenerClientes);
router.get('/buscar', buscarClientePorDNIRUC);
router.get('/:id', obtenerClientePorId);
router.put('/:id', actualizarCliente);
router.patch('/:id/desactivar', desactivarCliente);

module.exports = router;
