const mongoose = require('mongoose');

const clienteSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del cliente es requerido'],
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Por favor ingresa un email válido'],
    },
    telefono: {
      type: String,
      trim: true,
    },
    dni: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    ruc: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    direccion: {
      type: String,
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

// DNI/RUC uniqueness handled via unique:true above. Text index for name search.
clienteSchema.index({ nombre: 'text' });

module.exports = mongoose.model('Cliente', clienteSchema);
