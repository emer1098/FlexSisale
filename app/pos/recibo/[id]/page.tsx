'use client';

import { useEffect, useState, use } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface Venta {
  _id: string;
  numeroVenta: string;
  fecha: string;
  usuario: { nombre: string };
  cliente?: { nombre: string; dni?: string; ruc?: string };
  detalles: Array<{
    producto: { nombre: string; codigo: string };
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  }>;
  subtotal: number;
  descuento: number;
  igv: number;
  total: number;
  tipoComprobante: string;
  metodoPago: string;
}

export default function ReciboPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [venta, setVenta] = useState<Venta | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadVenta();
  }, [id]);

  const loadVenta = async () => {
    try {
      const response = await apiClient.get(`/ventas/${id}`);
      setVenta(response.venta);
    } catch (error) {
      console.error('Error loading sale:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Cargando...</div>;
  }

  if (!venta) {
    return <div className="flex items-center justify-center h-screen">Venta no encontrada</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto">
        {/* Receipt Container - 80mm thermal printer width */}
        <div
          id="receipt"
          className="bg-white p-8 font-mono text-sm"
          style={{ width: '210mm', margin: '0 auto' }}
        >
          {/* Header */}
          <div className="text-center border-b-2 border-dashed border-gray-400 pb-4 mb-4">
            <h1 className="text-2xl font-bold">FlexiSale</h1>
            <p className="text-xs text-gray-600">Sistema de Punto de Venta</p>
            <p className="text-xs text-gray-600 mt-2">{venta.tipoComprobante.toUpperCase()}</p>
          </div>

          {/* Sale Number and Date */}
          <div className="text-center mb-4 pb-4 border-b-2 border-dashed border-gray-400">
            <p className="font-bold">{venta.numeroVenta}</p>
            <p className="text-xs text-gray-600">
              {new Date(venta.fecha).toLocaleString('es-PE')}
            </p>
            <p className="text-xs text-gray-600 mt-1">Cajero: {venta.usuario.nombre}</p>
          </div>

          {/* Customer Info */}
          {venta.cliente && (
            <div className="mb-4 pb-4 border-b-2 border-dashed border-gray-400 text-xs">
              <p className="font-bold">{venta.cliente.nombre}</p>
              {venta.cliente.dni && <p>DNI: {venta.cliente.dni}</p>}
              {venta.cliente.ruc && <p>RUC: {venta.cliente.ruc}</p>}
            </div>
          )}

          {/* Items */}
          <div className="mb-4 pb-4 border-b-2 border-dashed border-gray-400">
            <div className="flex justify-between text-xs font-bold mb-2">
              <span>DESCRIPCIÓN</span>
              <span>CANT.</span>
              <span>P.U.</span>
              <span className="text-right">TOTAL</span>
            </div>
            <div className="text-xs space-y-1">
              {venta.detalles.map((detalle, idx) => (
                <div key={idx}>
                  <div className="flex justify-between">
                    <span className="flex-1">{detalle.producto.nombre}</span>
                    <span className="w-8 text-center">{detalle.cantidad}</span>
                    <span className="w-12 text-right">S/ {detalle.precioUnitario.toFixed(2)}</span>
                    <span className="w-16 text-right">S/ {detalle.subtotal.toFixed(2)}</span>
                  </div>
                  <p className="text-gray-600">Cod: {detalle.producto.codigo}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="mb-4 pb-4 border-b-2 border-dashed border-gray-400 text-sm">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>S/ {venta.subtotal.toFixed(2)}</span>
            </div>
            {venta.descuento > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Descuento:</span>
                <span>-S/ {venta.descuento.toFixed(2)}</span>
              </div>
            )}
            {venta.tipoComprobante === 'Factura' && (
              <div className="flex justify-between">
                <span>IGV (18%):</span>
                <span>S/ {venta.igv.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg mt-2">
              <span>TOTAL:</span>
              <span>S/ {venta.total.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="text-center text-xs mb-4 pb-4 border-b-2 border-dashed border-gray-400">
            <p>Método de Pago: {venta.metodoPago}</p>
          </div>

          {/* Footer */}
          <div className="text-center text-xs space-y-2">
            <p className="font-bold">¡Gracias POR SU COMPRA!</p>
            <p className="text-gray-600">Vuelva pronto</p>
            <p className="text-gray-400 mt-4">FlexiSale - Sistema de POS</p>
            <p className="text-gray-400">{new Date().toLocaleDateString('es-PE')}</p>
          </div>
        </div>

        {/* Print Buttons */}
        <div className="mt-8 flex gap-4 justify-center">
          <Button onClick={() => window.print()}>Imprimir</Button>
          <Button variant="secondary" onClick={() => window.close()}>
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
}
