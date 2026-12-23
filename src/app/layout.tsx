import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/components/providers/app-provider';

export const metadata: Metadata = {
  title: 'Hireable — Career Readiness Platform',
  description:
    'Organize your profile, validate skills, match real job descriptions, practise HR & posture interviews, and build clean resumes.',
  manifest: '/manifest.json',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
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
