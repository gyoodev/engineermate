
import type { Metadata } from 'next';
import './globals.css';
import { AppLayout } from '@/components/app-layout';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import { LanguageProvider } from '@/hooks/use-translation';
import { Analytics } from '@vercel/analytics/react';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';

export const metadata: Metadata = {
  title: 'EngineerMate',
  description: 'Your all-in-one partner for engineering challenges.',
};

const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "AUv1jsLuw7oWJ8n8LYvU8qZ6m4-p_mSJEsDsnfDDX3TFVA3UusKZIkE-2QTPyZ0x1hpTCR3w7AaMXGOb";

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
        <PayPalScriptProvider options={{ clientId: PAYPAL_CLIENT_ID, components: "hosted-buttons", currency: "EUR" }}>
          <LanguageProvider>
            <FirebaseClientProvider>
              <AppLayout>
                {children}
              </AppLayout>
            </FirebaseClientProvider>
          </LanguageProvider>
        </PayPalScriptProvider>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
