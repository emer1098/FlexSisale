'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface Venta {
  _id: string;
  numeroVenta: string;
  fecha: string;
  usuario: { nombre: string };
  cliente?: { nombre: string };
  total: number;
  estado: string;
}

export default function VentasTab() {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVentaId, setSelectedVentaId] = useState<string | null>(null);
  const [cancelMotive, setCancelMotive] = useState('');

  useEffect(() => {
    loadVentas();
  }, []);

  const loadVentas = async () => {
    try {
      const response = await apiClient.get('/ventas?limit=100');
      setVentas(response.ventas);
    } catch (error) {
      console.error('Error loading sales:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelVenta = async (ventaId: string) => {
    if (!cancelMotive.trim()) {
      alert('El motivo de cancelación es requerido');
      return;
    }

    try {
      await apiClient.patch(`/ventas/${ventaId}/cancelar`, {
        motivo: cancelMotive,
      });
      setCancelMotive('');
      setSelectedVentaId(null);
      loadVentas();
      alert('Venta cancelada exitosamente');
    } catch (error: any) {
      alert(error.message);
    }
  };

  if (isLoading) return <div className="p-8">Cargando...</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Gestión de Ventas</h1>

      {selectedVentaId && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <h3 className="font-bold text-red-900 mb-3">Cancelar Venta</h3>
          <textarea
            value={cancelMotive}
            onChange={(e) => setCancelMotive(e.target.value)}
            placeholder="Ingresa el motivo de la cancelación..."
            className="w-full px-4 py-2 border border-red-300 rounded mb-3"
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              onClick={() => handleCancelVenta(selectedVentaId)}
              className="bg-red-600 hover:bg-red-700"
            >
              Confirmar Cancelación
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedVentaId(null);
                setCancelMotive('');
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">N° Venta</th>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Fecha</th>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Cajero</th>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Cliente</th>
              <th className="px-6 py-3 text-right font-semibold text-gray-700">Total</th>
              <th className="px-6 py-3 text-center font-semibold text-gray-700">Estado</th>
              <th className="px-6 py-3 text-center font-semibold text-gray-700">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {ventas.map((venta) => (
              <tr key={venta._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-blue-600">{venta.numeroVenta}</td>
                <td className="px-6 py-4">{new Date(venta.fecha).toLocaleDateString('es-PE')}</td>
                <td className="px-6 py-4">{venta.usuario.nombre}</td>
                <td className="px-6 py-4">{venta.cliente?.nombre || 'Sin cliente'}</td>
                <td className="px-6 py-4 text-right font-medium">S/ {venta.total.toFixed(2)}</td>
                <td className="px-6 py-4 text-center">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      venta.estado === 'Completada'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {venta.estado}
                  </span>
                </td>
                <td className="px-6 py-4 text-center">
                  {venta.estado === 'Completada' ? (
                    <Button
                      variant="secondary"
                      onClick={() => setSelectedVentaId(venta._id)}
                      className="text-xs"
                    >
                      Cancelar
                    </Button>
                  ) : (
                    <span className="text-gray-500 text-xs">Cancelada</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
