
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
import {QuickSearch} from '@/components/quick-search';


export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'EngineerMate',
  manifest:'/manifest.webmanifest',
  icons:{icon:'/mark.svg'},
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
          <QuickSearch/>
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
