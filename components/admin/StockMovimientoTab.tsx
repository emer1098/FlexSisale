'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { printReport } from '@/lib/printUtils';

interface Movimiento {
  _id: string;
  producto: { _id: string; nombre: string; codigo: string; categoria: string };
  tipo: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  referencia: {
    tipo: string;
    id: string;
    descripcion: string;
  };
  usuario: { _id: string; nombre: string };
  motivo: string;
  createdAt: string;
}

export default function StockMovimientoTab() {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const today = new Date().toLocaleDateString('es-PE', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  useEffect(() => {
    loadMovimientos();
  }, []);

  const loadMovimientos = async (filtroDesde?: string, filtroHasta?: string) => {
    setIsLoading(true);
    try {
      let url = '/stock-movimientos?limit=200';
      if (filtroDesde) url += `&desde=${filtroDesde}`;
      if (filtroHasta) url += `&hasta=${filtroHasta}`;
      const response = await apiClient.get(url);
      setMovimientos(response.movimientos || []);
    } catch (error) {
      console.error('Error loading stock movements:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilter = () => {
    loadMovimientos(desde || undefined, hasta || undefined);
  };

  const tipoLabel = (tipo: string) => {
    switch (tipo) {
      case 'entrada': return 'Entrada';
      case 'salida': return 'Salida';
      case 'ajuste': return 'Ajuste';
      default: return tipo;
    }
  };

  const tipoColor = (tipo: string) => {
    switch (tipo) {
      case 'entrada': return 'print-badge-green bg-green-100 text-green-800';
      case 'salida': return 'print-badge-red bg-red-100 text-red-800';
      case 'ajuste': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) return <div className="p-8">Cargando historial de movimientos...</div>;

  return (
    <div className="p-8">
      <div id="report-print-content">
        <div className="print-header no-print">
          <h1>FlexiSale</h1>
          <p>Sistema de Punto de Venta</p>
          <p>Historial de Movimientos de Stock - {today}</p>
        </div>

        <div className="print-footer no-print">
          FlexiSale POS - Reporte generado el {today} | Página
        </div>

        <div className="flex items-center justify-between mb-8 no-print">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Historial de Movimientos de Stock</h1>
            <p className="text-gray-500 mt-1">Registro de entradas, salidas y ajustes de inventario</p>
          </div>
          <Button onClick={() => printReport('Movimientos de Stock - FlexiSale')}>
            Exportar PDF
          </Button>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8 no-print">
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
              <input
                type="date"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
              <input
                type="date"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <Button onClick={handleFilter}>Filtrar</Button>
            <Button variant="secondary" onClick={() => { setDesde(''); setHasta(''); loadMovimientos(); }}>
              Limpiar
            </Button>
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-4 hidden print:block">
          Historial de Movimientos de Stock
        </h2>
        <p className="text-sm text-gray-500 mb-6 hidden print:block">
          Fecha de generación: {today}
        </p>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden print-section">
          {movimientos.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              No hay movimientos de stock registrados
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="print-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Producto</th>
                    <th>Código</th>
                    <th>Categoría</th>
                    <th className="print-text-center">Tipo</th>
                    <th className="print-text-right">Cantidad</th>
                    <th className="print-text-right">Stock Ant.</th>
                    <th className="print-text-right">Stock Nuevo</th>
                    <th>Referencia</th>
                    <th>Usuario</th>
                    <th className="no-print">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.map((m) => (
                    <tr key={m._id}>
                      <td className="text-gray-600">
                        {new Date(m.createdAt).toLocaleDateString('es-PE', {
                          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                        })}
                      </td>
                      <td className="font-medium text-gray-900">{m.producto?.nombre || '—'}</td>
                      <td className="text-gray-600">{m.producto?.codigo || '—'}</td>
                      <td className="text-gray-600">{m.producto?.categoria || '—'}</td>
                      <td className="print-text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${tipoColor(m.tipo)}`}>
                          {tipoLabel(m.tipo)}
                        </span>
                      </td>
                      <td className="print-text-right font-medium">{m.cantidad}</td>
                      <td className="print-text-right text-gray-600">{m.stockAnterior}</td>
                      <td className="print-text-right text-gray-600">{m.stockNuevo}</td>
                      <td className="text-gray-600">{m.referencia?.descripcion || '—'}</td>
                      <td className="text-gray-600">{m.usuario?.nombre || '—'}</td>
                      <td className="text-gray-500 text-xs no-print">{m.motivo || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
