'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

interface UltimaVenta {
  _id: string;
  numeroVenta: string;
  fecha: string;
  total: number;
  estado: string;
  tipoComprobante: string;
  metodoPago: string;
  cliente?: { _id: string; nombre: string } | null;
  usuario?: { _id: string; nombre: string } | null;
}

interface Estadisticas {
  resumenVentas: {
    ingresos: number;
    ganancia: number;
    totalVentas: number;
  };
  ventasSemana: Array<{ _id: string; total: number; cantidad: number }>;
  inventario: {
    valorTotalVenta: number;
    valorTotalCosto: number;
    totalProductos: number;
  };
  stockBajo: Array<{
    _id: string;
    codigo: string;
    nombre: string;
    stock: number;
    precioUnitario: number;
    categoria: string;
  }>;
  topProductos: Array<{
    _id: string;
    nombre: string;
    codigo: string;
    cantidadVendida: number;
    ingresosGenerados: number;
  }>;
  ultimasTransacciones: UltimaVenta[];
}

export default function DashboardTab() {
  const [stats, setStats] = useState<Estadisticas | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const response = await apiClient.get('/estadisticas');
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <div className="p-8">Cargando métricas...</div>;
  if (!stats) return <div className="p-8">Error cargando métricas</div>;

  const maxVentaSemana = Math.max(...(stats.ventasSemana.map(v => v.total) || [0]), 1);

  return (
    <div className="p-8 pb-20">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Total Ventas del Día</p>
          <p className="text-3xl font-bold text-gray-900">S/ {stats.resumenVentas.ingresos.toFixed(2)}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Transacciones del Día</p>
          <p className="text-3xl font-bold text-blue-600">{stats.resumenVentas.totalVentas}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Productos con Stock Bajo</p>
          <p className="text-3xl font-bold text-red-600">{stats.stockBajo.length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Valor Total Inventario</p>
          <p className="text-3xl font-bold text-gray-900">S/ {stats.inventario?.valorTotalVenta?.toFixed(2) || '0.00'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Gráfico de Ventas Semanales */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Ventas Últimos 7 Días</h2>
          {stats.ventasSemana.length === 0 ? (
            <p className="text-gray-500 text-sm">No hay suficientes datos esta semana.</p>
          ) : (
            <div className="flex items-end gap-2 h-64 mt-4">
              {stats.ventasSemana.map((dia) => {
                const heightPercentage = (dia.total / maxVentaSemana) * 100;
                return (
                  <div key={dia._id} className="flex-1 flex flex-col justify-end items-center group relative">
                    <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 bg-gray-900 text-white text-xs rounded py-1 px-2 pointer-events-none transition-opacity whitespace-nowrap z-10">
                      S/ {dia.total.toFixed(2)} ({dia.cantidad} prod)
                    </div>
                    <div
                      className="w-full bg-blue-500 rounded-t-sm hover:bg-blue-600 transition-colors"
                      style={{ height: `${Math.max(heightPercentage, 2)}%` }}
                    ></div>
                    <p className="text-xs text-gray-500 mt-2 truncate w-full text-center" title={dia._id}>
                      {dia._id.split('-').slice(1).join('/')}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Productos */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Productos Más Vendidos</h2>
          {stats.topProductos.length === 0 ? (
            <p className="text-sm text-gray-500">Sin datos de ventas</p>
          ) : (
            <div className="space-y-4">
              {stats.topProductos.map((p, i) => (
                <div key={p._id} className="flex items-center justify-between border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">{i + 1}</span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 truncate w-32">{p.nombre}</p>
                      <p className="text-xs text-gray-500">{p.cantidadVendida} unid.</p>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-green-600">S/ {p.ingresosGenerados.toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Últimas 5 Transacciones */}
        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Últimas 5 Transacciones</h2>
          {stats.ultimasTransacciones.length === 0 ? (
            <p className="text-sm text-gray-500">No hay transacciones registradas</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 font-medium text-gray-500"># Venta</th>
                    <th className="text-left py-2 font-medium text-gray-500">Fecha</th>
                    <th className="text-left py-2 font-medium text-gray-500">Cliente</th>
                    <th className="text-left py-2 font-medium text-gray-500">Comprobante</th>
                    <th className="text-left py-2 font-medium text-gray-500">Pago</th>
                    <th className="text-right py-2 font-medium text-gray-500">Total</th>
                    <th className="text-center py-2 font-medium text-gray-500">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {stats.ultimasTransacciones.map((v) => (
                    <tr key={v._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 font-medium text-blue-600">{v.numeroVenta}</td>
                      <td className="py-3 text-gray-600">
                        {new Date(v.fecha).toLocaleDateString('es-PE', {
                          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 text-gray-900">{v.cliente?.nombre || '—'}</td>
                      <td className="py-3 text-gray-600">{v.tipoComprobante}</td>
                      <td className="py-3 text-gray-600">{v.metodoPago}</td>
                      <td className="py-3 text-right font-medium">S/ {v.total.toFixed(2)}</td>
                      <td className="py-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                          v.estado === 'Completada'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {v.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Alerta de Stock Bajo */}
        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
            Productos con Stock Bajo
            <span className="ml-2 inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-100 text-red-800 text-xs font-bold">
              {stats.stockBajo.length}
            </span>
          </h2>
          {stats.stockBajo.length === 0 ? (
            <p className="text-sm text-green-600 font-medium">¡Todo el inventario tiene buen nivel de stock!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 font-medium text-gray-500">Código</th>
                    <th className="text-left py-2 font-medium text-gray-500">Producto</th>
                    <th className="text-left py-2 font-medium text-gray-500">Categoría</th>
                    <th className="text-right py-2 font-medium text-gray-500">Stock Actual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {stats.stockBajo.map(p => (
                    <tr key={p._id} className="hover:bg-red-50/50 transition-colors">
                      <td className="py-3 text-gray-600">{p.codigo}</td>
                      <td className="py-3 font-medium text-gray-900">{p.nombre}</td>
                      <td className="py-3 text-gray-600">{p.categoria}</td>
                      <td className="py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                          {p.stock} unid.
                        </span>
                      </td>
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
