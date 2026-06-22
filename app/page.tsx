'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import Loading from '@/components/ui/loading';

export default function Page() {
  const router = useRouter();
  const { usuario, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (usuario) {
        router.push('/pos');
      } else {
        router.push('/login');
      }
    }
  }, [usuario, isLoading, router]);

  return <Loading />;
}
