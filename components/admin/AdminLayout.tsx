'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import ProductsTab from './ProductsTab';
import VentasTab from './VentasTab';
import UsuariosTab from './UsuariosTab';
import DashboardTab from './DashboardTab';
import HistorialClientesTab from './HistorialClientesTab';
import ReporteDiarioTab from './ReporteDiarioTab';
import ReportePorPeriodoTab from './ReportePorPeriodoTab';
import StockMovimientoTab from './StockMovimientoTab';

export default function AdminLayout() {
  const { usuario, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'productos' | 'ventas' | 'usuarios' | 'historial' | 'reporte' | 'reporte-periodo' | 'stock'>('dashboard');

  const tabs = [
    { id: 'dashboard', label: ' Dashboard' },
    { id: 'productos', label: 'Productos' },
    { id: 'ventas', label: 'Ventas' },
    { id: 'historial', label: 'Historial Clientes' },
    { id: 'reporte', label: 'Reporte Diario' },
    { id: 'reporte-periodo', label: 'Reporte por Periodo' },
    { id: 'stock', label: 'Mov. Stock' },
    { id: 'usuarios', label: 'Usuarios' },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">FlexiSale</h1>
          <p className="text-sm text-gray-600">Panel Admin</p>
        </div>

        <nav className="p-4 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full text-left px-4 py-2 rounded font-medium transition-colors ${activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 w-64 p-4 bg-white border-t border-gray-200">
          <div className="mb-4 pb-4 border-b border-gray-200">
            <p className="text-sm font-medium text-gray-900">{usuario?.nombre}</p>
            <p className="text-xs text-gray-600">{usuario?.rol}</p>
          </div>
          <div className="space-y-2">
            <Link href="/pos" className="block">
              <Button variant="secondary" className="w-full text-sm">
                Ir a POS
              </Button>
            </Link>
            <Button variant="secondary" onClick={logout} className="w-full text-sm">
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto">
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'productos' && <ProductsTab />}
          {activeTab === 'ventas' && <VentasTab />}
          {activeTab === 'historial' && <HistorialClientesTab />}
          {activeTab === 'reporte' && <ReporteDiarioTab />}
          {activeTab === 'reporte-periodo' && <ReportePorPeriodoTab />}
          {activeTab === 'stock' && <StockMovimientoTab />}
          {activeTab === 'usuarios' && <UsuariosTab />}
        </div>
      </div>
    </div>
  );
}
