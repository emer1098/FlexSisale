# FlexiSale Quick Start

Get FlexiSale running in 5 minutes.

## Step 1: Environment Setup (1 min)

### Backend Configuration
Create `backend/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/flexisale
JWT_SECRET=your-secret-key-here
JWT_EXPIRY=8h
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:3000
```

### Frontend Configuration
Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Step 2: Start MongoDB (1 min)

**Using Local MongoDB:**
```bash
mongod
```

**Or use MongoDB Atlas:**
- Create account at mongodb.com/cloud/atlas
- Create a free cluster
- Get connection string
- Update `MONGODB_URI` in `backend/.env`

## Step 3: Start Backend (1 min)

```bash
pnpm run dev:backend
```

You should see:
```
✓ MongoDB connected successfully
✓ Server running on port 5000
```

## Step 4: Start Frontend (1 min)

In another terminal:
```bash
pnpm run dev
```

Open http://localhost:3000 in your browser.

## Step 5: Login & Test (1 min)

### Create Admin User via API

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

### Login to POS
1. Go to http://localhost:3000
2. Enter: admin@flexisale.com / password123
3. Click "Iniciar Sesión"

## Step 6: Add Test Data (2 min)

### Create Products

```bash
# Get token first
TOKEN=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@flexisale.com","contraseña":"password123"}' \
  | jq -r '.token')

# Add a product
curl -X POST http://localhost:5000/api/productos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "codigo": "SKU001",
    "nombre": "Laptop",
    "precioUnitario": 1500,
    "stock": 10,
    "categoria": "Electronics"
  }'
```

### Or Use Admin Panel
1. Login to POS
2. Click "Panel Admin" (top right)
3. Select "Productos"
4. Click "Nuevo Producto"
5. Fill form and click "Crear Producto"

## Testing the POS

### Make a Sale
1. From main POS screen, click on a product
2. Click "Agregar" to add to cart
3. Enter customer DNI/RUC (optional)
4. Select payment method
5. Click "Completar Venta"
6. Receipt prints in new window

### Cancel a Sale (Admin Only)
1. Go to Admin Panel → Ventas
2. Find a completed sale
3. Click "Cancelar"
4. Enter cancellation reason
5. Stock automatically restored

### Search Customers (RF29)
1. On POS screen, enter customer DNI/RUC
2. Search results appear in < 300ms
3. Click to select

## Troubleshooting

### "Cannot connect to MongoDB"
```
Error: MONGODB_URI environment variable is not set
```
**Fix:** Add MONGODB_URI to backend/.env

### "CORS error"
```
Access to XMLHttpRequest blocked by CORS policy
```
**Fix:** Verify CORS_ORIGIN in backend/.env matches http://localhost:3000

### "Unable to login"
```
Email or password incorrect
```
**Fix:** Make sure admin user was created with correct email/password

### "Stock deduction failed"
```
Error: Stock insuficiente
```
**Fix:** Add more stock to product in Admin Panel

## Next Steps

1. **Customize Products**: Add your actual products
2. **Add Users**: Create Cajero accounts in Admin Panel
3. **Configure Printer**: Set up thermal printer
4. **Deploy**: Follow SETUP.md production checklist

## Full Documentation

See **README.md** for features and **SETUP.md** for detailed configuration.

---

**Having issues?** Check SETUP.md for detailed troubleshooting.
