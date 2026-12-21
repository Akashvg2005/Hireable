import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/components/providers/app-provider';

export const metadata: Metadata = {
  title: 'Hireable — Career Intelligence & Employability Platform',
  description:
    'Build an evidence-based professional identity, validate skills adaptively, analyse job descriptions, close priority gaps, and craft truthful role-specific resumes.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#f7f8fa] text-slate-900 min-h-screen">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
