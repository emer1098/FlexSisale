const mongoose = require('mongoose');

const stockMovimientoSchema = new mongoose.Schema(
  {
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto',
      required: true,
    },
    tipo: {
      type: String,
      enum: {
        values: ['entrada', 'salida', 'ajuste'],
        message: 'El tipo debe ser entrada, salida o ajuste',
      },
      required: true,
    },
    cantidad: {
      type: Number,
      required: true,
    },
    stockAnterior: {
      type: Number,
      required: true,
    },
    stockNuevo: {
      type: Number,
      required: true,
    },
    referencia: {
      tipo: {
        type: String,
        enum: ['venta', 'cancelacion', 'compra', 'manual'],
        default: 'manual',
      },
      id: {
        type: mongoose.Schema.Types.ObjectId,
      },
      descripcion: String,
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
    },
    motivo: String,
  },
  { timestamps: true }
);

stockMovimientoSchema.index({ producto: 1, createdAt: -1 });
stockMovimientoSchema.index({ createdAt: -1 });

module.exports = mongoose.model('StockMovimiento', stockMovimientoSchema);
