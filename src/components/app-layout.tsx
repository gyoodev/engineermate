'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar, AppLogo } from './navbar';
import { AlertTriangle, Info, ArrowUp, ArrowUpRight, Calculator, MessagesSquare, BookOpen, UserRound, Mail, CircleHelp } from 'lucide-react';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { CookieConsent } from './cookie-consent';
import { useTranslation, LanguageProvider } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { useSession } from '@/hooks/use-session';
import { QuickSearch } from './quick-search';
import { StoreButtons } from './store-buttons';
import { PlayPassProvider } from './play-pass';
import { ToolAvailabilityProvider, ToolGate } from './tool-availability';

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
        <ToolGate>{children}</ToolGate>
      </main>

      {/* Global Footer */}
      <footer className="site-end">
        <div className="landing-width">
          <div className="end-grid">
            <div>
              <Link prefetch={false} href="/" className="end-logo"><AppLogo/>{appSettings?.siteName || 'TechMate'}</Link>
              <a className="end-credit" href="https://gkdev.org" target="_blank" rel="noopener noreferrer">{t('developedBy')} <ArrowUpRight size={15}/></a>
              <StoreButtons links={appSettings?.storeLinks}/>
            </div>
            {[
              [t('nav.utilities') || 'Utilities & Tools', ['/workbench','Workbench',Calculator], ['/reference',t('nav.reference') || 'Knowledge Base',BookOpen]],
              [t('nav.community') || 'Community', ['/community',t('nav.communityForum') || 'Community Forum',MessagesSquare], ['/profile',t('nav.myProfile') || 'My Profile',UserRound]],
              [t('footerSupport') || 'Support', ['/faq',t('faq') || 'FAQ',CircleHelp], ['/contact',t('contactUs') || 'Contact Us',Mail]],
            ].map(([label,...items]) => (
              <nav key={String(label)} aria-label={String(label)}>
                <h2>{String(label)}</h2>
                {(items as [string,string,typeof Mail][]).map(([href,text,Icon])=>
                  <Link prefetch={false} key={href} href={href}><Icon size={16}/>{text}</Link>)}
              </nav>
            ))}
            <button type="button" aria-label={t('backToTop')} title={t('backToTop')} onClick={()=>{
              document.querySelector<HTMLElement>('header a')?.focus({preventScroll:true});
              window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
            }}><ArrowUp size={19}/></button>
          </div>
          <div className="end-legal">
            <p>&copy; {new Date().getFullYear()} {appSettings?.siteName || 'TechMate'}. {t('allRightsReserved')}</p>
            <Link prefetch={false} href="/terms" className="hover:text-primary transition-colors">{t('termsOfService') || 'Terms'}</Link>
            <Link prefetch={false} href="/privacy" className="hover:text-primary transition-colors">{t('privacyPolicy') || 'Privacy'}</Link>
            <Link prefetch={false} href="/cookie-policy" className="hover:text-primary transition-colors">{t('cookiePolicy') || 'Cookies'}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <ToolAvailabilityProvider>
        <QuickSearch />
        <PlayPassProvider><MainAppContent>{children}</MainAppContent></PlayPassProvider>
      </ToolAvailabilityProvider>
      <CookieConsent />
    </LanguageProvider>
  );
}
export default AppLayout;
