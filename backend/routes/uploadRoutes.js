const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `producto-${Date.now()}-${crypto.randomUUID()}${ext.toLowerCase()}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExt = new Set(['.jpeg', '.jpg', '.png', '.webp']);
  const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const extOk = allowedExt.has(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowedMime.has(file.mimetype);

  if (!extOk || !mimeOk) {
    const error = new Error('Solo se permiten imagenes JPG, PNG o WebP');
    error.statusCode = 400;
    return cb(error);
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post('/', protect, authorize('Administrador'), upload.single('imagen'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No se subió ninguna imagen' });
  }

  const url = `/uploads/${req.file.filename}`;

  res.status(200).json({
    success: true,
    url,
    filename: req.file.filename,
  });
});

module.exports = router;
