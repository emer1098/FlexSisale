const mongoose = require('mongoose');

const detalleVentaSchema = new mongoose.Schema(
  {
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto',
      required: true,
    },
    cantidad: {
      type: Number,
      required: true,
      min: 1,
    },
    precioUnitario: {
      type: Number,
      required: true,
    },
    subtotal: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const ventaSchema = new mongoose.Schema(
  {
    numeroVenta: {
      type: String,
      required: true,
      unique: true,
    },
    fecha: {
      type: Date,
      default: Date.now,
      required: true,
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
    },
    cliente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cliente',
    },
    detalles: [detalleVentaSchema],
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    descuento: {
      type: Number,
      default: 0,
      min: 0,
    },
    igv: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    metodoPago: {
      type: String,
      enum: {
        values: ['Efectivo', 'Tarjeta', 'Transferencia'],
        message: 'Método de pago no válido',
      },
      required: true,
    },
    tipoComprobante: {
      type: String,
      enum: {
        values: ['Boleta', 'Factura'],
        message: 'El tipo de comprobante debe ser Boleta o Factura',
      },
      required: true,
    },
    estado: {
      type: String,
      enum: {
        values: ['Completada', 'Cancelada'],
        message: 'El estado debe ser Completada o Cancelada',
      },
      default: 'Completada',
    },
    motivoCancelacion: {
      type: String,
      trim: true,
    },
    usuarioCancelacion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
    },
    fechaCancelacion: Date,
  },
  { timestamps: true }
);

// numeroVenta uniqueness handled via unique:true above. Keep operational indexes.
ventaSchema.index({ fecha: -1 });
ventaSchema.index({ usuario: 1 });
ventaSchema.index({ cliente: 1 });
ventaSchema.index({ estado: 1 });

module.exports = mongoose.model('Venta', ventaSchema);
