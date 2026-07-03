'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface ProductDetail {
  producto: { _id: string; nombre: string; codigo: string };
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

interface Venta {
  _id: string;
  numeroVenta: string;
  fecha: string;
  total: number;
  estado: string;
  detalles: ProductDetail[];
  metodoPago: string;
  tipoComprobante: string;
  usuario: { _id: string; nombre: string };
}

interface ClienteHistorial {
  cliente: {
    _id: string;
    nombre: string;
    email?: string;
    dni?: string;
    ruc?: string;
    telefono?: string;
  };
  totalGastado: number;
  totalCompras: number;
  ventas: Venta[];
}

export default function HistorialClientesTab() {
  const [historial, setHistorial] = useState<ClienteHistorial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCliente, setSelectedCliente] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadHistorial();
  }, []);

  const loadHistorial = async () => {
    try {
      const response = await apiClient.get('/ventas/historial-clientes');
      setHistorial(response.historial || []);
    } catch (error) {
      console.error('Error loading customer history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredHistorial = historial.filter((entry) =>
    entry.cliente.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.cliente.dni?.includes(searchTerm) ||
    entry.cliente.ruc?.includes(searchTerm)
  );

  const selectedData = historial.find((h) => h.cliente._id === selectedCliente);

  if (isLoading) return <div className="p-8">Cargando historial de clientes...</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Historial de Clientes</h1>

      {selectedCliente && selectedData ? (
        <div>
          <button
            onClick={() => setSelectedCliente(null)}
            className="text-blue-600 hover:text-blue-800 mb-4 font-medium"
          >
            ← Volver al listado
          </button>

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900">{selectedData.cliente.nombre}</h2>
            <div className="mt-2 text-sm text-gray-600 space-y-1">
              {selectedData.cliente.dni && <p>DNI: {selectedData.cliente.dni}</p>}
              {selectedData.cliente.ruc && <p>RUC: {selectedData.cliente.ruc}</p>}
              {selectedData.cliente.email && <p>Email: {selectedData.cliente.email}</p>}
              {selectedData.cliente.telefono && <p>Teléfono: {selectedData.cliente.telefono}</p>}
            </div>
            <div className="mt-4 flex gap-6">
              <div className="bg-blue-50 rounded-lg px-4 py-3">
                <p className="text-xs text-blue-600 font-medium">Total Gastado</p>
                <p className="text-xl font-bold text-blue-700">S/ {selectedData.totalGastado.toFixed(2)}</p>
              </div>
              <div className="bg-green-50 rounded-lg px-4 py-3">
                <p className="text-xs text-green-600 font-medium">Compras Realizadas</p>
                <p className="text-xl font-bold text-green-700">{selectedData.totalCompras}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {selectedData.ventas.map((venta) => (
              <div key={venta._id} className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className="text-lg font-bold text-blue-600">{venta.numeroVenta}</span>
                    <span className="text-gray-500 ml-4 text-sm">
                      {new Date(venta.fecha).toLocaleDateString('es-PE', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                    <span className="text-xl font-bold text-gray-900">
                      S/ {venta.total.toFixed(2)}
                    </span>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        venta.estado === 'Completada'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {venta.estado}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => window.open(`/pos/recibo/${venta._id}`, '_blank')}
                    >
                      Ver Boleta
                    </Button>
                  </div>
                </div>

                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 font-medium text-gray-500">Producto</th>
                      <th className="text-center py-2 font-medium text-gray-500">Código</th>
                      <th className="text-center py-2 font-medium text-gray-500">Cant.</th>
                      <th className="text-right py-2 font-medium text-gray-500">P. Unit.</th>
                      <th className="text-right py-2 font-medium text-gray-500">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {venta.detalles.map((det, i) => (
                      <tr key={i}>
                        <td className="py-2 text-gray-900">{det.producto?.nombre || 'Producto'}</td>
                        <td className="py-2 text-center text-gray-500">{det.producto?.codigo || '—'}</td>
                        <td className="py-2 text-center">{det.cantidad}</td>
                        <td className="py-2 text-right">S/ {det.precioUnitario.toFixed(2)}</td>
                        <td className="py-2 text-right font-medium">S/ {det.subtotal.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-3 text-xs text-gray-500 flex gap-4">
                  <span>Cajero: {venta.usuario?.nombre || '—'}</span>
                  <span>Comprobante: {venta.tipoComprobante}</span>
                  <span>Pago: {venta.metodoPago}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cliente por nombre, DNI o RUC..."
              className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Cliente</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Documento</th>
                  <th className="px-6 py-3 text-center font-semibold text-gray-700">Compras</th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">Total Gastado</th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">Última Compra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredHistorial.map((entry) => (
                  <tr
                    key={entry.cliente._id}
                    onClick={() => setSelectedCliente(entry.cliente._id)}
                    className="hover:bg-blue-50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 font-medium text-gray-900">{entry.cliente.nombre}</td>
                    <td className="px-6 py-4 text-gray-600">
                      {entry.cliente.dni || entry.cliente.ruc || '—'}
                    </td>
                    <td className="px-6 py-4 text-center">{entry.totalCompras}</td>
                    <td className="px-6 py-4 text-right font-medium">
                      S/ {entry.totalGastado.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-right text-gray-500">
                      {entry.ventas[0]?.fecha
                        ? new Date(entry.ventas[0].fecha).toLocaleDateString('es-PE', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
                {filteredHistorial.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      {searchTerm
                        ? 'No se encontraron clientes con ese término de búsqueda'
                        : 'No hay clientes con compras registradas'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
