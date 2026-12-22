
import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './globals.css';
import './design.css';
import './social.css';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import React from 'react';
import { AppLayout } from '@/components/app-layout';


export const viewport: Viewport = {
  themeColor: '#0d1117',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'TechMate',
  manifest: '/manifest.webmanifest?v=3',
  appleWebApp: { capable: true, title: 'TechMate', statusBarStyle: 'default' },
  icons: { icon: '/mark.svg', apple: { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' } },
  description: 'Your all-in-one partner for engineering challenges.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-body">
          <FirebaseClientProvider>
            <AppLayout>
                {children}
            </AppLayout>
          </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
