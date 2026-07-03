'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { printReport } from '@/lib/printUtils';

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
  usuario: { _id: string; nombre: string };
  cliente?: { _id: string; nombre: string };
  detalles: ProductDetail[];
  subtotal: number;
  descuento: number;
  igv: number;
  total: number;
  metodoPago: string;
  tipoComprobante: string;
  estado: string;
}

interface Resumen {
  totalVentas: number;
  montoTotal: number;
  montoDescuentos: number;
  igvTotal: number;
}

export default function ReportePorPeriodoTab() {
  const today = new Date().toISOString().split('T')[0];
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [desde, setDesde] = useState(sevenDaysAgo);
  const [hasta, setHasta] = useState(today);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedVenta, setSelectedVenta] = useState<Venta | null>(null);

  const loadReporte = async () => {
    if (!desde || !hasta) return;
    setIsLoading(true);
    setSearched(true);
    setSelectedVenta(null);
    try {
      const desdeDate = new Date(desde);
      desdeDate.setHours(0, 0, 0, 0);
      const hastaDate = new Date(hasta);
      hastaDate.setHours(23, 59, 59, 999);

      const [ventasRes, resumenRes] = await Promise.all([
        apiClient.get(`/ventas?fecha=${desde}&limit=10000`),
        apiClient.get(`/ventas/resumen?desde=${desde}&hasta=${hasta}`),
      ]);

      const filtered = (ventasRes.ventas || []).filter((v: Venta) => {
        const vFecha = new Date(v.fecha);
        return vFecha >= desdeDate && vFecha <= hastaDate;
      });

      setVentas(filtered);
      setResumen(resumenRes.resumen);
    } catch (error) {
      console.error('Error loading period report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const periodoLabel = `${new Date(desde).toLocaleDateString('es-PE')} - ${new Date(hasta).toLocaleDateString('es-PE')}`;

  return (
    <div className="p-8">
      <div id="report-print-content">
        <div className="print-header no-print">
          <h1>FlexiSale</h1>
          <p>Sistema de Punto de Venta</p>
          <p>Reporte de Ventas por Período - {periodoLabel}</p>
        </div>

        <div className="print-footer no-print">
          FlexiSale POS - Reporte generado el {new Date().toLocaleDateString('es-PE')} | Página
        </div>

        <div className="flex items-center justify-between mb-8 no-print">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reporte por Período</h1>
            <p className="text-gray-500 mt-1">{periodoLabel}</p>
          </div>
          {searched && (
            <Button onClick={() => printReport('Reporte por Periodo - FlexiSale')}>
              Exportar PDF
            </Button>
          )}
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
            <Button onClick={loadReporte} disabled={isLoading}>
              {isLoading ? 'Cargando...' : 'Generar Reporte'}
            </Button>
          </div>
        </div>

        {isLoading && <div className="p-8 text-center text-gray-500">Cargando reporte...</div>}

        {!isLoading && searched && (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-4 hidden print:block">
              Reporte de Ventas por Período
            </h2>
            <p className="text-sm text-gray-500 mb-6 hidden print:block">
              Período: {periodoLabel}
            </p>

            <div className="print-summary-grid print-summary">
              <div className="print-summary-item">
                <p className="label">Total de Ventas</p>
                <p className="value">{resumen?.totalVentas ?? 0}</p>
              </div>
              <div className="print-summary-item">
                <p className="label">Transacciones</p>
                <p className="value">{ventas.length}</p>
              </div>
              <div className="print-summary-item">
                <p className="label">Monto Total Recaudado</p>
                <p className="value">S/ {resumen?.montoTotal?.toFixed(2) ?? '0.00'}</p>
              </div>
              <div className="print-summary-item">
                <p className="label">IGV Total Cobrado</p>
                <p className="value">S/ {resumen?.igvTotal?.toFixed(2) ?? '0.00'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 no-print">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <p className="text-sm font-medium text-gray-500 mb-1">Total de Ventas</p>
                <p className="text-3xl font-bold text-gray-900">{resumen?.totalVentas ?? 0}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <p className="text-sm font-medium text-gray-500 mb-1">Transacciones</p>
                <p className="text-3xl font-bold text-blue-600">{ventas.length}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <p className="text-sm font-medium text-gray-500 mb-1">Monto Total Recaudado</p>
                <p className="text-3xl font-bold text-green-600">S/ {resumen?.montoTotal?.toFixed(2) ?? '0.00'}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <p className="text-sm font-medium text-gray-500 mb-1">IGV Total Cobrado</p>
                <p className="text-3xl font-bold text-gray-900">S/ {resumen?.igvTotal?.toFixed(2) ?? '0.00'}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden print-section">
              <div className="p-6 border-b border-gray-100 no-print">
                <h2 className="text-lg font-bold text-gray-900">
                  {selectedVenta ? `Detalle - ${selectedVenta.numeroVenta}` : `Ventas del Período (${ventas.length})`}
                </h2>
              </div>

              {selectedVenta ? (
                <div className="p-6">
                  <button onClick={() => setSelectedVenta(null)} className="text-blue-600 hover:text-blue-800 mb-4 font-medium text-sm no-print">
                    ← Volver al listado
                  </button>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
                    <div>
                      <p className="text-gray-500">N° Venta</p>
                      <p className="font-semibold">{selectedVenta.numeroVenta}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Fecha</p>
                      <p className="font-semibold">{new Date(selectedVenta.fecha).toLocaleString('es-PE')}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Cliente</p>
                      <p className="font-semibold">{selectedVenta.cliente?.nombre || '—'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Cajero</p>
                      <p className="font-semibold">{selectedVenta.usuario?.nombre || '—'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Comprobante</p>
                      <p className="font-semibold">{selectedVenta.tipoComprobante}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Pago</p>
                      <p className="font-semibold">{selectedVenta.metodoPago}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Estado</p>
                      <span className={`print-badge ${selectedVenta.estado === 'Completada' ? 'print-badge-green' : 'print-badge-red'}`}>
                        {selectedVenta.estado}
                      </span>
                    </div>
                  </div>
                  <table className="print-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th className="print-text-center">Código</th>
                        <th className="print-text-center">Cant.</th>
                        <th className="print-text-right">P. Unit.</th>
                        <th className="print-text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedVenta.detalles.map((det, i) => (
                        <tr key={i}>
                          <td>{det.producto?.nombre || 'Producto'}</td>
                          <td className="print-text-center">{det.producto?.codigo || '—'}</td>
                          <td className="print-text-center">{det.cantidad}</td>
                          <td className="print-text-right">S/ {det.precioUnitario.toFixed(2)}</td>
                          <td className="print-text-right font-medium">S/ {det.subtotal.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-gray-200">
                      <tr>
                        <td colSpan={4} className="py-2 print-text-right font-medium text-gray-500">Subtotal:</td>
                        <td className="py-2 print-text-right font-medium">S/ {selectedVenta.subtotal.toFixed(2)}</td>
                      </tr>
                      {selectedVenta.descuento > 0 && (
                        <tr>
                          <td colSpan={4} className="py-1 print-text-right font-medium text-green-600">Descuento:</td>
                          <td className="py-1 print-text-right font-medium text-green-600">-S/ {selectedVenta.descuento.toFixed(2)}</td>
                        </tr>
                      )}
                      {selectedVenta.igv > 0 && (
                        <tr>
                          <td colSpan={4} className="py-1 print-text-right font-medium text-gray-500">IGV (18%):</td>
                          <td className="py-1 print-text-right font-medium">S/ {selectedVenta.igv.toFixed(2)}</td>
                        </tr>
                      )}
                      <tr className="border-t border-gray-200">
                        <td colSpan={4} className="py-2 print-text-right font-bold">TOTAL:</td>
                        <td className="py-2 print-text-right font-bold">S/ {selectedVenta.total.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : ventas.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  No hay ventas en el período seleccionado
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="print-table">
                    <thead>
                      <tr>
                        <th>N° Venta</th>
                        <th>Fecha</th>
                        <th>Hora</th>
                        <th>Cliente</th>
                        <th>Cajero</th>
                        <th>Comp.</th>
                        <th>Pago</th>
                        <th className="print-text-center">Prod.</th>
                        <th className="print-text-right">Total</th>
                        <th className="print-text-center">Estado</th>
                        <th className="no-print"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {ventas.map((venta) => (
                        <tr key={venta._id}>
                          <td className="font-medium text-blue-600">{venta.numeroVenta}</td>
                          <td>{new Date(venta.fecha).toLocaleDateString('es-PE')}</td>
                          <td>{new Date(venta.fecha).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</td>
                          <td>{venta.cliente?.nombre || '—'}</td>
                          <td>{venta.usuario?.nombre || '—'}</td>
                          <td>{venta.tipoComprobante}</td>
                          <td>{venta.metodoPago}</td>
                          <td className="print-text-center">{venta.detalles.reduce((sum, d) => sum + d.cantidad, 0)}</td>
                          <td className="print-text-right font-medium">S/ {venta.total.toFixed(2)}</td>
                          <td className="print-text-center">
                            <span className={`print-badge ${venta.estado === 'Completada' ? 'print-badge-green' : 'print-badge-red'}`}>
                              {venta.estado}
                            </span>
                          </td>
                          <td className="print-text-center no-print">
                            <Button variant="ghost" size="sm" onClick={() => setSelectedVenta(venta)}>
                              Ver
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {!isLoading && !searched && (
          <div className="p-12 text-center text-gray-500">
            Selecciona un rango de fechas y haz clic en "Generar Reporte"
          </div>
        )}
      </div>
    </div>
  );
}
