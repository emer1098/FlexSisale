# FlexiSale API Reference

Base URL: `http://localhost:5000/api`

## Authentication Endpoints

### Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "admin@flexisale.com",
  "contraseña": "password123"
}

Response: 200 OK
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": "507f1f77bcf86cd799439011",
    "nombre": "Admin User",
    "email": "admin@flexisale.com",
    "rol": "Administrador"
  }
}
```

### Register
```
POST /auth/registro
Content-Type: application/json

{
  "nombre": "New User",
  "email": "user@flexisale.com",
  "contraseña": "password123",
  "rol": "Cajero"
}

Response: 201 Created
{
  "success": true,
  "token": "...",
  "usuario": { ... }
}
```

### Get Profile
```
GET /auth/perfil
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "usuario": {
    "id": "507f1f77bcf86cd799439011",
    "nombre": "Admin User",
    "email": "admin@flexisale.com",
    "rol": "Administrador",
    "estado": "Activo",
    "ultimoAcceso": "2024-06-19T10:30:00Z"
  }
}
```

## Product Endpoints (Protected)

### List Products
```
GET /productos?categoria=Electronics&estado=Activo&page=1&limit=10
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "productos": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "codigo": "SKU001",
      "nombre": "Laptop",
      "descripcion": "High performance laptop",
      "precioUnitario": 1500,
      "stock": 10,
      "categoria": "Electronics",
      "estado": "Activo",
      "createdAt": "2024-06-19T10:00:00Z"
    }
  ],
  "paginacion": {
    "total": 50,
    "pagina": 1,
    "paginas": 5
  }
}
```

### Search Products
```
GET /productos/buscar?q=laptop&tipo=nombre
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "productos": [...]
}
```

### Get Product by ID
```
GET /productos/507f1f77bcf86cd799439011
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "producto": { ... }
}
```

### Create Product (Admin Only)
```
POST /productos
Authorization: Bearer <token>
Content-Type: application/json

{
  "codigo": "SKU002",
  "nombre": "Monitor",
  "descripcion": "4K Monitor",
  "precioUnitario": 450,
  "stock": 20,
  "categoria": "Electronics"
}

Response: 201 Created
{
  "success": true,
  "producto": { ... }
}
```

### Update Product (Admin Only)
```
PUT /productos/507f1f77bcf86cd799439011
Authorization: Bearer <token>
Content-Type: application/json

{
  "precioUnitario": 400,
  "stock": 15
}

Response: 200 OK
{
  "success": true,
  "producto": { ... }
}
```

### Deactivate Product (Admin Only)
```
PATCH /productos/507f1f77bcf86cd799439011/desactivar
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "mensaje": "Producto desactivado correctamente",
  "producto": { ... }
}
```

## Customer Endpoints (Protected)

### List Customers
```
GET /clientes?estado=Activo&page=1&limit=10
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "clientes": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "nombre": "Juan Pérez",
      "email": "juan@email.com",
      "telefono": "987654321",
      "dni": "12345678",
      "ruc": "20123456789",
      "direccion": "Av. Principal 123",
      "estado": "Activo"
    }
  ],
  "paginacion": { ... }
}
```

### Search Customer by DNI/RUC (RF29)
```
GET /clientes/buscar?q=12345678
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "cliente": {
    "_id": "507f1f77bcf86cd799439012",
    "nombre": "Juan Pérez",
    "dni": "12345678",
    "email": "juan@email.com"
  }
}
```

### Get Customer by ID
```
GET /clientes/507f1f77bcf86cd799439012
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "cliente": { ... }
}
```

### Create Customer
```
POST /clientes
Authorization: Bearer <token>
Content-Type: application/json

{
  "nombre": "Maria García",
  "email": "maria@email.com",
  "telefono": "987654321",
  "dni": "87654321",
  "ruc": "20987654321",
  "direccion": "Calle Secundaria 456"
}

Response: 201 Created
{
  "success": true,
  "cliente": { ... }
}
```

### Update Customer
```
PUT /clientes/507f1f77bcf86cd799439012
Authorization: Bearer <token>
Content-Type: application/json

{
  "telefono": "999999999",
  "email": "newemail@email.com"
}

Response: 200 OK
{
  "success": true,
  "cliente": { ... }
}
```

### Deactivate Customer
```
PATCH /clientes/507f1f77bcf86cd799439012/desactivar
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "cliente": { ... }
}
```

## Sales Endpoints (Protected) - RF15/RF18

### Create Sale (RF15 - Atomic Transaction)
```
POST /ventas
Authorization: Bearer <token>
Content-Type: application/json

{
  "detalles": [
    {
      "producto": "507f1f77bcf86cd799439011",
      "cantidad": 2,
      "precioUnitario": 1500
    }
  ],
  "cliente": "507f1f77bcf86cd799439012",
  "descuento": 100,
  "metodoPago": "Efectivo",
  "tipoComprobante": "Boleta"
}

Response: 201 Created
{
  "success": true,
  "venta": {
    "_id": "507f1f77bcf86cd799439013",
    "numeroVenta": "VNT-000001",
    "fecha": "2024-06-19T10:30:00Z",
    "usuario": {
      "_id": "507f1f77bcf86cd799439011",
      "nombre": "Admin User"
    },
    "cliente": {
      "_id": "507f1f77bcf86cd799439012",
      "nombre": "Juan Pérez"
    },
    "detalles": [
      {
        "producto": {
          "_id": "507f1f77bcf86cd799439011",
          "nombre": "Laptop",
          "codigo": "SKU001"
        },
        "cantidad": 2,
        "precioUnitario": 1500,
        "subtotal": 3000
      }
    ],
    "subtotal": 3000,
    "descuento": 100,
    "igv": 522,
    "total": 3422,
    "metodoPago": "Efectivo",
    "tipoComprobante": "Boleta",
    "estado": "Completada"
  },
  "mensaje": "Venta registrada exitosamente"
}

Error Response: 400 Bad Request
{
  "success": false,
  "message": "Stock insuficiente para Laptop. Disponible: 5, Solicitado: 10"
}
```

### List Sales
```
GET /ventas?estado=Completada&usuario=507f1f77bcf86cd799439011&page=1&limit=10
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "ventas": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "numeroVenta": "VNT-000001",
      "fecha": "2024-06-19T10:30:00Z",
      "total": 3422,
      "estado": "Completada"
    }
  ],
  "paginacion": { ... }
}
```

### Get Sale by ID
```
GET /ventas/507f1f77bcf86cd799439013
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "venta": { ... }
}
```

### Cancel Sale (RF18 - Admin Only, Restores Stock)
```
PATCH /ventas/507f1f77bcf86cd799439013/cancelar
Authorization: Bearer <token>
Content-Type: application/json

{
  "motivo": "Cliente solicita devolución"
}

Response: 200 OK
{
  "success": true,
  "venta": {
    "_id": "507f1f77bcf86cd799439013",
    "numeroVenta": "VNT-000001",
    "estado": "Cancelada",
    "motivoCancelacion": "Cliente solicita devolución",
    "usuarioCancelacion": {
      "_id": "507f1f77bcf86cd799439011",
      "nombre": "Admin User"
    },
    "fechaCancelacion": "2024-06-19T11:00:00Z"
  },
  "mensaje": "Venta cancelada exitosamente. Stock restaurado."
}

Error Response: 403 Forbidden
{
  "success": false,
  "message": "Solo los usuarios con rol Administrador pueden acceder a este recurso"
}
```

### Get Sales Summary
```
GET /ventas/resumen?desde=2024-06-01&hasta=2024-06-30
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true,
  "resumen": {
    "totalVentas": 150,
    "montoTotal": 45000,
    "montoDescuentos": 500,
    "igvTotal": 8100
  }
}
```

## Response Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing/invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 500 | Server Error - Internal error |

## Error Response Format

```json
{
  "success": false,
  "message": "Error description in Spanish"
}
```

## Authentication Header Format

All protected endpoints require:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Pagination

List endpoints support pagination:
```
GET /endpoint?page=1&limit=10

Response includes:
{
  "success": true,
  "data": [...],
  "paginacion": {
    "total": 100,
    "pagina": 1,
    "paginas": 10
  }
}
```

## Rate Limiting

No built-in rate limiting. Recommended for production:
- Implement Redis-based rate limiting
- 100 requests per minute per IP
- 1000 requests per hour per user

## CORS

All endpoints support CORS. Frontend CORS_ORIGIN:
```
http://localhost:3000 (development)
https://yourdomain.com (production)
```

## Testing with cURL

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@flexisale.com","contraseña":"password123"}'
```

### Create Sale
```bash
TOKEN="your_jwt_token_here"

curl -X POST http://localhost:5000/api/ventas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "detalles": [{
      "producto": "507f1f77bcf86cd799439011",
      "cantidad": 1,
      "precioUnitario": 1500
    }],
    "metodoPago": "Efectivo",
    "tipoComprobante": "Boleta"
  }'
```

---

For more details, see README.md and SETUP.md
