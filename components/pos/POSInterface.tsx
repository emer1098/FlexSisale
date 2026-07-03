'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiClient } from '@/lib/api';
import POSHeader from './POSHeader';
import ProductSearch from './ProductSearch';
import ShoppingCart from './ShoppingCart';
import CustomerInfo from './CustomerInfo';
import CheckoutPanel from './CheckoutPanel';

export interface CartItem {
  producto: {
    id: string;
    nombre: string;
    codigo: string;
    imagen?: string;
    precioUnitario: number;
    precioMayorista?: number;
  };
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Cliente {
  id: string;
  nombre: string;
  dni?: string;
  ruc?: string;
  email?: string;
}

export default function POSInterface() {
  const { usuario, logout } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [descuento, setDescuento] = useState(0);
  const [tipoDescuento, setTipoDescuento] = useState<'monto' | 'porcentaje'>('monto');
  const [metodoPago, setMetodoPago] = useState<'Efectivo' | 'Tarjeta' | 'Transferencia'>('Efectivo');
  const [tipoComprobante, setTipoComprobante] = useState<'Boleta' | 'Factura'>('Boleta');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const addToCart = (producto: any) => {
    setError('');
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.producto.id === producto._id);

      if (existingItem) {
        return prevCart.map((item) => {
          if (item.producto.id === producto._id) {
            const nuevaCantidad = item.cantidad + 1;
            const isWholesale = nuevaCantidad > 3;
            const originalPrice = item.producto.precioUnitario;
            const wholesalePrice = item.producto.precioMayorista || originalPrice * 0.90;
            const priceToUse = isWholesale ? wholesalePrice : originalPrice;

            return {
              ...item,
              cantidad: nuevaCantidad,
              precioUnitario: priceToUse,
              subtotal: nuevaCantidad * priceToUse,
            };
          }
          return item;
        });
      }

      return [
        ...prevCart,
        {
          producto: {
            id: producto._id,
            nombre: producto.nombre,
            codigo: producto.codigo,
            imagen: producto.imagen,
            precioUnitario: producto.precioUnitario,
            precioMayorista: producto.precioMayorista,
          },
          cantidad: 1,
          precioUnitario: producto.precioUnitario,
          subtotal: producto.precioUnitario,
        },
      ];
    });
  };

  const removeFromCart = (productoId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.producto.id !== productoId));
  };

  const updateQuantity = (productoId: string, cantidad: number) => {
    if (cantidad <= 0) {
      removeFromCart(productoId);
      return;
    }

    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.producto.id === productoId) {
          const originalPrice = item.producto.precioUnitario;
          const isWholesale = cantidad > 3;
          const wholesalePrice = item.producto.precioMayorista || originalPrice * 0.90;
          const priceToUse = isWholesale ? wholesalePrice : originalPrice;

          return {
            ...item,
            cantidad,
            precioUnitario: priceToUse,
            subtotal: cantidad * priceToUse,
          };
        }
        return item;
      })
    );
  };

  const calcularTotales = () => {
    const subtotalTotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const descuentoCalc = tipoDescuento === 'porcentaje'
      ? Number((subtotalTotal * (Math.min(descuento, 100) / 100)).toFixed(2))
      : descuento;
    const descuentoAplicado = Math.min(descuentoCalc, subtotalTotal);
    const total = Number((subtotalTotal - descuentoAplicado).toFixed(2));

    if (tipoComprobante === 'Factura') {
      const subtotalNeto = Number((total / 1.18).toFixed(2));
      const igv = Number((total - subtotalNeto).toFixed(2));
      return { subtotal: subtotalNeto, igv, descuentoAplicado, total };
    }

    return { subtotal: total, igv: 0, descuentoAplicado, total };
  };

  const completarVenta = async () => {
    if (cart.length === 0) {
      setError('El carrito está vacío');
      return;
    }

    if (tipoComprobante === 'Factura') {
      if (!cliente) {
        setError('Para emitir una Factura es obligatorio buscar y asociar un cliente con RUC.');
        return;
      }
      if (!cliente.ruc || cliente.ruc.length !== 11) {
        setError('El cliente seleccionado debe tener un RUC válido de 11 dígitos para emitir una Factura.');
        return;
      }
    }

    setIsProcessing(true);
    setError('');

    try {
      const detalles = cart.map((item) => ({
        producto: item.producto.id,
        cantidad: item.cantidad,
      }));

      const response = await apiClient.post('/ventas', {
        detalles,
        cliente: cliente?.id,
        descuento: descuentoAplicado,
        metodoPago,
        tipoComprobante,
      });

      // Reset cart and form
      setCart([]);
      setCliente(null);
      setDescuento(0);
      setMetodoPago('Efectivo');
      setTipoComprobante('Boleta');

      // Show success message
      alert(`Venta registrada: ${response.venta.numeroVenta}`);

      // Print receipt
      window.open(`/pos/recibo/${response.venta._id}`, '_blank');
    } catch (err: any) {
      setError(err.message || 'Error al completar la venta');
    } finally {
      setIsProcessing(false);
    }
  };

  const { subtotal, igv, descuentoAplicado, total } = calcularTotales();

  return (
    <div className="flex flex-col h-screen bg-gray-50/50">
      <POSHeader usuario={usuario} onLogout={logout} />

      <div className="flex-1 flex gap-6 p-6 overflow-hidden">
        {/* Columna Izquierda (60%): Búsqueda de Productos y Carrito */}
        <div className="flex-[1.5] flex flex-col gap-5 overflow-hidden">
          {/* Panel Superior: Buscador de productos */}
          <div className="flex-shrink-0">
            <ProductSearch onAddToCart={addToCart} />
          </div>
          
          {/* Panel Inferior: Carrito de Compras en Tabla */}
          <div className="flex-1 overflow-hidden">
            <ShoppingCart
              items={cart}
              onRemove={removeFromCart}
              onUpdateQuantity={updateQuantity}
            />
          </div>
        </div>

        {/* Columna Derecha (40%): Cliente y Totales/Pago */}
        <div className="flex-1 flex flex-col gap-5 overflow-y-auto max-w-[450px]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold flex gap-2 items-center">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <CustomerInfo
            cliente={cliente}
            onClienteChange={setCliente}
            tipoComprobante={tipoComprobante}
            onTipoComprobanteChange={setTipoComprobante}
          />

          <CheckoutPanel
            subtotal={subtotal}
            igv={igv}
            descuento={descuentoAplicado}
            total={total}
            metodoPago={metodoPago}
            onMetodoPagoChange={setMetodoPago}
            descuentoManual={descuento}
            onDescuentoChange={setDescuento}
            tipoDescuento={tipoDescuento}
            onTipoDescuentoChange={setTipoDescuento}
            tipoComprobante={tipoComprobante}
            onCompleteVenta={completarVenta}
            isProcessing={isProcessing}
          />
        </div>
      </div>
    </div>
  );
}
