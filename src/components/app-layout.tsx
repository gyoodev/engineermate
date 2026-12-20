'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from './navbar';
import { Button } from './ui/button';
import { AlertTriangle, Info } from 'lucide-react';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { CookieConsent } from './cookie-consent';
import { useTranslation, LanguageProvider } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { AnimatedCodeIcon } from './animated-code-icon';
import { useSession } from '@/hooks/use-session';

function SessionManager() {
  useSession(); // Initialize and manage the user session
  return null;
}

function SiteBanners({ settings }: { settings: any }) {
  const { t } = useTranslation('common');
  if (!settings) return null;

  return (
    <>
      {settings.maintenanceMode && (
        <div className="bg-destructive text-destructive-foreground text-center p-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>{t('maintenanceBanner') || 'Site is currently in maintenance mode.'}</span>
        </div>
      )}
      {settings.showNotification && settings.notificationMessage && (
        <div className={cn("bg-primary text-white text-center p-2 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shadow-sm", settings.maintenanceMode && "mt-0")}>
          <Info className="h-4 w-4 flex-shrink-0" />
          <span>{settings.notificationMessage}</span>
        </div>
      )}
    </>
  );
}

function MainAppContent({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { t } = useTranslation('common');

  const appSettingsRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'public_settings', 'general') : null),
    [firestore]
  );
  const { data: appSettings } = useDoc(appSettingsRef);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground w-full max-w-full overflow-x-hidden selection:bg-primary/20 selection:text-primary">
      <SessionManager />
      <SiteBanners settings={appSettings} />
      
      {/* Standard Top Navigation Bar with Integrated Language Selector */}
      <Navbar settings={appSettings} />

      {/* Main Page Body */}
      <main className="flex-1 w-full min-w-0 max-w-full overflow-x-hidden">
        {children}
      </main>

      {/* Global Footer */}
      <footer className="p-4 sm:p-6 border-t border-border/80 bg-card/40 w-full min-w-0 mt-auto">
        <div className="w-full max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center text-center text-xs sm:text-sm text-muted-foreground gap-4">
          <p>&copy; {new Date().getFullYear()} {appSettings?.siteName || 'EngineerMate'}. {t('allRightsReserved') || 'All rights reserved.'}</p>
          
          <div className="animated-pill">
            <div className="animated-pill-content">
              <Button variant="outline" size="sm" asChild className="rounded-full h-8 text-xs">
                <a href="https://gkdev.org" target="_blank" rel="noopener noreferrer">
                  <AnimatedCodeIcon />
                  {t('developedBy') || 'Engineered with Precision'}
                </a>
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs">
            <Link href="/faq" className="hover:text-primary transition-colors">{t('faq') || 'FAQ'}</Link>
            <Link href="/terms" className="hover:text-primary transition-colors">{t('termsOfService') || 'Terms'}</Link>
            <Link href="/privacy" className="hover:text-primary transition-colors">{t('privacyPolicy') || 'Privacy'}</Link>
            <Link href="/cookie-policy" className="hover:text-primary transition-colors">{t('cookiePolicy') || 'Cookies'}</Link>
            <Link href="/contact" className="hover:text-primary transition-colors">{t('contactUs') || 'Contact'}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <MainAppContent>{children}</MainAppContent>
      <CookieConsent />
    </LanguageProvider>
  );
}
export default AppLayout;
