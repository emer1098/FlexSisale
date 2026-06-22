'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import Loading from '@/components/ui/loading';
import AdminLayout from '@/components/admin/AdminLayout';

export default function AdminPage() {
  const router = useRouter();
  const { usuario, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!usuario || usuario.rol !== 'Administrador')) {
      router.push('/pos');
    }
  }, [usuario, isLoading, router]);

  if (isLoading) {
    return <Loading />;
  }

  if (!usuario || usuario.rol !== 'Administrador') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminLayout />
    </div>
  );
}
