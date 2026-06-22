# FlexiSale POS - Setup Guide

## Architecture Overview

FlexiSale is a full-stack MERN (MongoDB, Express, React, Node.js) Point of Sale system with:
- **Backend**: Express.js server with Mongoose ODM for MongoDB
- **Frontend**: Next.js 16 with React 19 for the POS interface
- **Authentication**: JWT-based with role-based access control (RBAC)
- **Database**: MongoDB with atomic transactions for sales

## Prerequisites

- Node.js 18+ and pnpm (or npm/yarn)
- MongoDB instance (local or Atlas)
- A terminal/command line

## Backend Setup

### 1. Environment Configuration

Create `backend/.env` with:

```env
MONGODB_URI=mongodb://localhost:27017/flexisale
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRY=8h
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:3000
```

**Important**: Change `JWT_SECRET` to a strong random value in production using:
```bash
openssl rand -base64 32
```

### 2. MongoDB Connection

#### Option A: Local MongoDB
```bash
# Install MongoDB Community Server from https://www.mongodb.com/try/download/community
# Start the MongoDB server
mongod
```

#### Option B: MongoDB Atlas (Cloud)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account and cluster
3. Get your connection string
4. Update `MONGODB_URI` in `backend/.env`

### 3. Start Backend Server

```bash
pnpm run dev:backend
```

Expected output:
```
✓ MongoDB connected successfully
✓ Server running on port 5000
✓ Environment: development
```

## Frontend Setup

### 1. Environment Configuration

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies

Dependencies are already installed. If needed:
```bash
pnpm install
```

### 3. Start Frontend Development Server

```bash
pnpm run dev
```

Frontend will be available at `http://localhost:3000`

## Initial Data Setup

### Create Admin User

You need to create an admin user first. Use MongoDB CLI or a tool like MongoDB Compass:

```javascript
// MongoDB Command
db.usuarios.insertOne({
  nombre: "Admin",
  email: "admin@flexisale.com",
  contraseña: "$2a$12$...", // Use bcryptjs to hash - just use a simple password for testing
  rol: "Administrador",
  estado: "Activo"
})
```

**For testing only**, use these credentials:
- Email: `admin@flexisale.com`
- Password: `password123` (must be hashed with bcryptjs)

Or use the API to create a user:

```bash
curl -X POST http://localhost:5000/api/auth/registro \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Admin User",
    "email": "admin@flexisale.com",
    "contraseña": "password123",
    "rol": "Administrador"
  }'
```

### Add Sample Products

1. Login to the POS system at `http://localhost:3000`
2. Navigate to Admin Panel → Productos
3. Click "Nuevo Producto" and add products

Or use the API:

```bash
curl -X POST http://localhost:5000/api/productos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "codigo": "SKU001",
    "nombre": "Laptop",
    "descripcion": "High performance laptop",
    "precioUnitario": 1500.00,
    "stock": 10,
    "categoria": "Electronics"
  }'
```

## Usage

### Accessing the Application

1. **Frontend**: http://localhost:3000
2. **Login**: Use admin@flexisale.com / password123
3. **POS Interface**: Main point of sale screen
4. **Admin Panel**: Manage products, users, and view sales (Admin only)

### Key Features

#### RF15: Atomic Sales
- Products are deducted atomically with MongoDB transactions
- If any product fails, the entire sale is rolled back
- Stock consistency is guaranteed

#### RF18: Cancellations
- Only administrators can cancel sales
- Stock is automatically restored
- Full audit trail of cancellations

#### RF29: Fast Search
- DNI/RUC autocomplete with indexed queries
- Product search with 200ms debounce
- Results returned in < 300ms

#### RF19-21: Receipt Generation
- Thermal printer formatted receipts (80mm width)
- Boleta (simple receipt) and Factura (invoice) support
- Print directly from browser with Ctrl+P

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/registro` - Register new user
- `GET /api/auth/perfil` - Get current user profile

### Products
- `GET /api/productos` - List products
- `GET /api/productos/buscar?q=query` - Search products
- `POST /api/productos` - Create product (Admin only)
- `PUT /api/productos/:id` - Update product (Admin only)
- `PATCH /api/productos/:id/desactivar` - Deactivate product

### Clients
- `GET /api/clientes` - List clients
- `GET /api/clientes/buscar?q=dni_or_ruc` - Search by DNI/RUC
- `POST /api/clientes` - Create client
- `PUT /api/clientes/:id` - Update client

### Sales
- `POST /api/ventas` - Create sale
- `GET /api/ventas` - List sales
- `GET /api/ventas/:id` - Get sale details
- `PATCH /api/ventas/:id/cancelar` - Cancel sale (Admin only)
- `GET /api/ventas/resumen` - Get sales summary

## Database Schema

### Users (Usuarios)
```javascript
{
  nombre: String,
  email: String (unique),
  contraseña: String (hashed),
  rol: 'Administrador' | 'Cajero',
  estado: 'Activo' | 'Inactivo',
  ultimoAcceso: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Products (Productos)
```javascript
{
  codigo: String (unique),
  nombre: String,
  descripcion: String,
  precioUnitario: Number,
  stock: Number,
  categoria: String,
  estado: 'Activo' | 'Inactivo',
  createdAt: Date,
  updatedAt: Date
}
```

### Clients (Clientes)
```javascript
{
  nombre: String,
  email: String,
  telefono: String,
  dni: String (unique, optional),
  ruc: String (unique, optional),
  direccion: String,
  estado: 'Activo' | 'Inactivo',
  createdAt: Date,
  updatedAt: Date
}
```

### Sales (Ventas)
```javascript
{
  numeroVenta: String (unique),
  fecha: Date,
  usuario: ObjectId (ref: Usuario),
  cliente: ObjectId (ref: Cliente, optional),
  detalles: [{
    producto: ObjectId (ref: Producto),
    cantidad: Number,
    precioUnitario: Number,
    subtotal: Number
  }],
  subtotal: Number,
  descuento: Number,
  igv: Number,
  total: Number,
  metodoPago: 'Efectivo' | 'Tarjeta' | 'Transferencia',
  tipoComprobante: 'Boleta' | 'Factura',
  estado: 'Completada' | 'Cancelada',
  motivoCancelacion: String,
  usuarioCancelacion: ObjectId (ref: Usuario),
  fechaCancelacion: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Security Best Practices

1. **Password Hashing**: Uses bcryptjs with cost 12
2. **JWT Expiry**: 8 hours (configurable)
3. **RBAC**: Role-based access control for admin functions
4. **Input Validation**: Zod schema validation on all endpoints
5. **Error Handling**: Global error middleware prevents info leakage
6. **Transactions**: Atomic operations for data consistency

## Troubleshooting

### MongoDB Connection Failed
```
Error: MONGODB_URI environment variable is not set
```
**Solution**: Add `MONGODB_URI` to `backend/.env`

### CORS Errors
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution**: Ensure `CORS_ORIGIN` matches your frontend URL (http://localhost:3000)

### Token Expired
```
Error: Token JWT expirado
```
**Solution**: Login again to get a new token

### Insufficient Stock
```
Error: Stock insuficiente para Producto X
```
**Solution**: Update product stock in Admin Panel → Productos

## Development

### Backend Structure
```
backend/
├── config/           # Database configuration
├── controllers/      # Request handlers
├── middleware/       # Auth, error handling
├── models/          # Mongoose schemas
├── routes/          # API routes
└── server.js        # Express app
```

### Frontend Structure
```
app/
├── login/           # Login page
├── pos/             # POS interface
├── admin/           # Admin dashboard
└── pos/recibo/      # Receipt generation

components/
├── pos/             # POS components
├── admin/           # Admin components
└── ui/              # Shared UI components

lib/
├── api.ts           # API client
└── auth-context.tsx # Authentication context
```

## Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production` in backend
- [ ] Generate strong `JWT_SECRET`
- [ ] Use MongoDB Atlas for database
- [ ] Enable HTTPS
- [ ] Set proper CORS_ORIGIN
- [ ] Use environment variables for all secrets
- [ ] Enable database backups
- [ ] Monitor error logs

### Deploy Backend
```bash
# Build and start
NODE_ENV=production PORT=5000 node backend/server.js
```

### Deploy Frontend
```bash
pnpm run build
pnpm start
```

## Support

For issues or questions, check the documentation or contact the development team.
