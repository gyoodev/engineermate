
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import { Analytics } from '@vercel/analytics/react';
import React from 'react';
import { Inter, Space_Grotesk, Source_Code_Pro } from 'next/font/google';
import { cn } from '@/lib/utils';
import { AppLayout } from '@/components/app-layout';

const fontBody = Inter({
  subsets: ['latin'],
  variable: '--font-body',
});

const fontHeadline = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-headline',
});

const fontCode = Source_Code_Pro({
    subsets: ['latin'],
    variable: '--font-code',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'EngineerMate',
  description: 'Your all-in-one partner for engineering challenges.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={cn("font-body", fontBody.variable, fontHeadline.variable, fontCode.variable)}>
          <FirebaseClientProvider>
            <AppLayout>
                {children}
            </AppLayout>
          </FirebaseClientProvider>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
