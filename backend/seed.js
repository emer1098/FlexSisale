require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/database');

// Import models
const Usuario = require('./models/Usuario');
const Producto = require('./models/Producto');
const Cliente = require('./models/Cliente');

const seedData = async () => {
  try {
    await connectDB();
    console.log('\n🌱 Iniciando seed de datos...\n');

    // ─── USUARIOS ────────────────────────────────────────
    const usuariosExistentes = await Usuario.countDocuments();
    if (usuariosExistentes === 0) {
      await Usuario.create([
        {
          nombre: 'Administrador',
          email: 'admin@flexisale.com',
          contraseña: 'admin123',
          rol: 'Administrador',
          estado: 'Activo',
        },
        {
          nombre: 'Cajero Demo',
          email: 'cajero@flexisale.com',
          contraseña: 'cajero123',
          rol: 'Cajero',
          estado: 'Activo',
        },
      ]);
      console.log('✅ Usuarios creados:');
      console.log('   📧 admin@flexisale.com  / contraseña: admin123  (Administrador)');
      console.log('   📧 cajero@flexisale.com / contraseña: cajero123 (Cajero)');
    } else {
      console.log(`⏭  Usuarios: ya existen ${usuariosExistentes} registro(s), omitiendo...`);
    }

    // ─── PRODUCTOS ───────────────────────────────────────
    const productosExistentes = await Producto.countDocuments();
    if (productosExistentes === 0) {
      await Producto.create([
        {
          codigo: 'PROD-001',
          nombre: 'Coca Cola 500ml',
          descripcion: 'Bebida gaseosa Coca Cola botella 500ml',
          precioUnitario: 2.50,
          stock: 100,
          categoria: 'Bebidas',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-002',
          nombre: 'Pan de Molde Integral',
          descripcion: 'Pan de molde integral marca Bimbo',
          precioUnitario: 4.80,
          stock: 50,
          categoria: 'Panadería',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-003',
          nombre: 'Leche Gloria 1L',
          descripcion: 'Leche evaporada Gloria lata 1 litro',
          precioUnitario: 5.20,
          stock: 80,
          categoria: 'Lácteos',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-004',
          nombre: 'Arroz Extra 5kg',
          descripcion: 'Arroz Extra graneado bolsa 5 kilogramos',
          precioUnitario: 18.90,
          stock: 40,
          categoria: 'Abarrotes',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-005',
          nombre: 'Aceite Primor 1L',
          descripcion: 'Aceite vegetal Primor botella 1 litro',
          precioUnitario: 8.50,
          stock: 60,
          categoria: 'Abarrotes',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-006',
          nombre: 'Galletas Oreo',
          descripcion: 'Galletas Oreo paquete familiar',
          precioUnitario: 3.50,
          stock: 120,
          categoria: 'Snacks',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-007',
          nombre: 'Agua San Luis 625ml',
          descripcion: 'Agua mineral sin gas San Luis 625ml',
          precioUnitario: 1.50,
          stock: 200,
          categoria: 'Bebidas',
          estado: 'Activo',
        },
        {
          codigo: 'PROD-008',
          nombre: 'Azúcar Rubia 1kg',
          descripcion: 'Azúcar rubia bolsa de 1 kilogramo',
          precioUnitario: 3.80,
          stock: 70,
          categoria: 'Abarrotes',
          estado: 'Activo',
        },
      ]);
      console.log(`✅ Productos creados: 8 productos de ejemplo`);
    } else {
      console.log(`⏭  Productos: ya existen ${productosExistentes} registro(s), omitiendo...`);
    }

    // ─── CLIENTES ────────────────────────────────────────
    const clientesExistentes = await Cliente.countDocuments();
    if (clientesExistentes === 0) {
      await Cliente.create([
        {
          nombre: 'Cliente General',
          telefono: '000000000',
          estado: 'Activo',
        },
        {
          nombre: 'Juan Pérez López',
          email: 'juan.perez@email.com',
          telefono: '987654321',
          dni: '12345678',
          direccion: 'Av. Principal 123, Lima',
          estado: 'Activo',
        },
        {
          nombre: 'Empresa ABC S.A.C.',
          email: 'contacto@empresaabc.com',
          telefono: '011234567',
          ruc: '20123456789',
          direccion: 'Jr. Comercio 456, Lima',
          estado: 'Activo',
        },
      ]);
      console.log('✅ Clientes creados: 3 clientes de ejemplo');
    } else {
      console.log(`⏭  Clientes: ya existen ${clientesExistentes} registro(s), omitiendo...`);
    }

    console.log('\n🎉 Seed completado exitosamente!\n');
    console.log('────────────────────────────────────────');
    console.log('Ahora puedes iniciar sesión con:');
    console.log('  Email:      admin@flexisale.com');
    console.log('  Contraseña: admin123');
    console.log('────────────────────────────────────────\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error en seed:', error.message);
    process.exit(1);
  }
};

seedData();
