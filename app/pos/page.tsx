'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import POSInterface from '@/components/pos/POSInterface';
import Loading from '@/components/ui/loading';

export default function POSPage() {
  const router = useRouter();
  const { usuario, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !usuario) {
      router.push('/login');
    }
  }, [usuario, isLoading, router]);

  if (isLoading) {
    return <Loading />;
  }

  if (!usuario) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <POSInterface />
    </div>
  );
}
