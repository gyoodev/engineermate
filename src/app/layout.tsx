
import type { Metadata } from 'next';
import './globals.css';
import 'animate.css';
import { AppLayout } from '@/components/app-layout';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import { LanguageProvider } from '@/hooks/use-translation';
import { Analytics } from '@vercel/analytics/react';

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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=Source+Code+Pro&display=swap" rel="stylesheet" />
      </head>
      <body>
          <LanguageProvider>
            <FirebaseClientProvider>
              <AppLayout>
                {children}
              </AppLayout>
            </FirebaseClientProvider>
          </LanguageProvider>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
