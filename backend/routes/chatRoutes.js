const express = require('express');
const { chat } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Protegida por auth — solo usuarios logueados pueden usar el chat
router.use(protect);

router.post('/', chat);

module.exports = router;
