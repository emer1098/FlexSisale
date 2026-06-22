'use client';

import { Usuario } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface POSHeaderProps {
  usuario: Usuario | null;
  onLogout: () => void;
}

export default function POSHeader({ usuario, onLogout }: POSHeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">FlexiSale</h1>
            <p className="text-sm text-gray-600">Sistema POS</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900">{usuario?.nombre}</p>
            <p className="text-xs text-gray-600">{usuario?.rol}</p>
          </div>

          <div className="flex gap-2">
            {usuario?.rol === 'Administrador' && (
              <Link href="/admin">
                <Button variant="secondary">Panel Admin</Button>
              </Link>
            )}
            <Button variant="secondary" onClick={onLogout}>
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
