import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'POS - FlexiSale',
  description: 'Sistema de Punto de Venta FlexiSale',
  icons: {
    icon: [
      {
        url: '/logo.png?v=2',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/logo.png?v=2',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/logo.png?v=2',
        type: 'image/png',
      },
    ],
    apple: '/logo.png?v=2',
  },
};

export default function POSLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
