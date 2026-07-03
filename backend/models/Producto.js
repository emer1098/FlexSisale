const mongoose = require('mongoose');

const productoSchema = new mongoose.Schema(
  {
    codigo: {
      type: String,
      required: [true, 'El código del producto es requerido'],
      unique: true,
      trim: true,
    },
    nombre: {
      type: String,
      required: [true, 'El nombre del producto es requerido'],
      trim: true,
    },
    descripcion: {
      type: String,
      trim: true,
    },
    precioUnitario: {
      type: Number,
      required: [true, 'El precio unitario es requerido'],
      min: [0, 'El precio debe ser mayor o igual a 0'],
    },
    precioMayorista: {
      type: Number,
      min: [0, 'El precio mayorista debe ser mayor o igual a 0'],
    },
    costoUnitario: {
      type: Number,
      default: 0,
      min: [0, 'El costo debe ser mayor o igual a 0'],
    },
    stock: {
      type: Number,
      required: [true, 'El stock es requerido'],
      default: 0,
      min: [0, 'El stock no puede ser negativo'],
    },
    imagen: {
      type: String,
      trim: true,
    },
    categoria: {
      type: String,
      required: true,
      trim: true,
    },
    estado: {
      type: String,
      enum: {
        values: ['Activo', 'Inactivo'],
        message: 'El estado debe ser Activo o Inactivo',
      },
      default: 'Activo',
    },
  },
  { timestamps: true }
);

// Codigo uniqueness handled via unique:true above. Keep text and category indexes.
productoSchema.index({ nombre: 'text', descripcion: 'text' });
productoSchema.index({ categoria: 1 });

module.exports = mongoose.model('Producto', productoSchema);
