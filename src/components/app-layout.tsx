
'use client';

import Link from 'next/link';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from './ui/button';
import { User, LogOut, LogIn, X, Shield, AlertTriangle, Info, Crown, Users2 } from 'lucide-react';
import { SidebarNav } from './sidebar-nav';
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, increment, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter, usePathname } from 'next/navigation';
import { CookieConsent } from './cookie-consent';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import React, { useEffect } from 'react';


function AppLogo() {
  return (
    <img src="/images/logo.png" alt="EngineerMate Logo" className="w-12 h-12" />
  );
}


function SidebarCloseButton() {
    const { setOpenMobile } = useSidebar();
    const { t } = useTranslation('common');
    return (
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpenMobile(false)}>
            <X />
            <span className="sr-only">{t('closeSidebar')}</span>
        </Button>
    )
}

function SiteBanners({ settings }: { settings: any }) {
    const { t } = useTranslation('common');
    if (!settings) return null;

    return (
        <>
            {settings.maintenanceMode && (
                <div className="bg-destructive text-destructive-foreground text-center p-2 text-sm flex items-center justify-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    {t('maintenanceBanner')}
                </div>
            )}
             {settings.showNotification && settings.notificationMessage && (
                <div className={cn("bg-blue-600 text-white text-center p-2 text-sm flex items-center justify-center gap-2", settings.maintenanceMode && "mt-0")}>
                    <Info className="h-4 w-4" />
                    {settings.notificationMessage}
                </div>
            )}
        </>
    );
}

const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}


function SiteStats() {
  const firestore = useFirestore();
  const today = new Date().toISOString().split('T')[0];
  const dailyMetricsRef = useMemoFirebase(() => firestore ? doc(firestore, 'daily_metrics', today) : null, [firestore, today]);
  const { data: dailyMetrics, isLoading } = useDoc(dailyMetricsRef);

  const guestCount = dailyMetrics?.guests || 0;
  const userCount = dailyMetrics?.users || 0;

  return (
    <div className="container mx-auto py-4">
      <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <Users2 className="h-5 w-5" />
          <span>
            <span className="font-bold">{guestCount + userCount}</span> members online today (<span className="font-bold">{userCount}</span> users, <span className="font-bold">{guestCount}</span> guests)
          </span>
        </div>
      </div>
    </div>
  );
}


export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation('common');

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile } = useDoc(userProfileRef);

  const appSettingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
  const { data: appSettings } = useDoc(appSettingsRef);

  useEffect(() => {
    if (isUserLoading || !firestore) return;

    const today = new Date().toISOString().split('T')[0];
    const visitorKey = `last_visit_${today}`;
    const lastVisit = localStorage.getItem(visitorKey);

    if (!lastVisit) {
      const metricRef = doc(firestore, 'daily_metrics', today);
      const fieldToIncrement = user ? 'users' : 'guests';

      getDoc(metricRef).then(docSnap => {
        if (docSnap.exists()) {
          setDoc(metricRef, { [fieldToIncrement]: increment(1) }, { merge: true });
        } else {
          setDoc(metricRef, {
            id: today,
            date: serverTimestamp(),
            users: user ? 1 : 0,
            guests: user ? 0 : 1,
          });
        }
      });
      
      localStorage.setItem(visitorKey, 'true');
    }

  }, [isUserLoading, firestore, user]);

  const isAdmin = userProfile?.roleId === 'admin';

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast({
        title: t('logoutToast.title'),
        description: t('logoutToast.description'),
      });
      router.push('/login');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('logoutToast.errorTitle'),
        description: t('logoutToast.errorDescription'),
      });
    }
  };

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="border-b border-sidebar-border">
          <div className="flex items-center justify-between p-1">
            <Link href="/" className='flex items-center gap-2'>
              <AppLogo />
              <span className="text-lg font-semibold font-headline group-data-[collapsible=icon]:hidden">
                {appSettings?.siteName || 'EngineerMate'}
              </span>
            </Link>
            <SidebarCloseButton />
          </div>
        </SidebarHeader>
        <SidebarContent className="p-2">
          <SidebarNav />
        </SidebarContent>
        <SidebarFooter className="p-2 border-t border-sidebar-border">
          {isUserLoading ? (
            <div className="flex items-center gap-2 p-2">
              <User className="h-8 w-8" />
            </div>
          ) : user ? (
            <div className="flex flex-col gap-2 w-full">
              {isAdmin && (
                 <Link href="/admin" className="w-full">
                    <Button variant={pathname.startsWith('/admin') ? 'default' : 'ghost'} className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center">
                        <Shield className="w-10 h-10" />
                        <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                            <span className="font-medium">{t('adminPanel')}</span>
                        </div>
                    </Button>
                </Link>
              )}
               <Link href="/subscription" className="w-full">
                <Button variant={pathname.startsWith('/subscription') ? 'default' : 'ghost'} className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center">
                    <Crown className="w-10 h-10" />
                    <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                        <span className="font-medium">{t('subscription')}</span>
                    </div>
                </Button>
              </Link>
              <Link href="/profile" className="w-full">
                <Button variant="ghost" className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center">
                  <Avatar className="h-10 w-10">
                    {user.photoURL && <AvatarImage src={user.photoURL} alt={userProfile?.name || 'User Avatar'} />}
                    <AvatarFallback>
                      {userProfile?.name ? getInitials(userProfile.name) : <User />}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                    <span className="font-medium">{userProfile?.name || user.email}</span>
                    <span className="text-xs text-muted-foreground">{t('viewProfile')}</span>
                  </div>
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full group-data-[collapsible=icon]:hidden">
                <LogOut className="mr-2" /> {t('logout')}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 w-full group-data-[collapsible=icon]:hidden">
              <Link href="/login" passHref>
                <Button className="w-full"><LogIn className="mr-2"/>{t('login')}</Button>
              </Link>
              <Link href="/register" passHref>
                <Button variant="outline" className="w-full">{t('register')}</Button>
              </Link>
            </div>
          )}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
         <SiteBanners settings={appSettings} />
        <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-4 lg:h-[60px] lg:px-6">
          <SidebarTrigger className="md:hidden" />
          <div className="flex-1">
             <Link href="/" className="flex items-center gap-2 md:hidden">
              <AppLogo />
              <span className="text-lg font-semibold font-headline">
                {appSettings?.siteName || 'EngineerMate'}
              </span>
            </Link>
          </div>
        </header>
        <main className="flex-1">
          {children}
        </main>
        <SiteStats />
        <footer className="p-6 border-t">
          <div className="container mx-auto flex flex-col sm:flex-row justify-center items-center text-center text-sm text-muted-foreground gap-4">
            <p className="order-last sm:order-first">&copy; {new Date().getFullYear()} {appSettings?.siteName || 'EngineerMate'}. {t('allRightsReserved')}</p>
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <a href="https://gkdev.org" target="_blank" rel="noopener noreferrer">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="inline-block mr-1">
                    <path d="M12 2C6.477 2 2 6.477 2 12C2 17.523 6.477 22 12 22C17.523 22 22 17.523 22 12C22 6.477 17.523 2 12 2ZM12.636 17.364L9.101 13.829C8.847 13.575 8.719 13.231 8.719 12.871C8.719 12.512 8.847 12.168 9.101 11.914L11.018 9.997C11.526 9.489 12.343 9.489 12.851 9.997L13.518 10.664C14.026 11.172 14.026 11.989 13.518 12.497L12.636 13.379L14.899 15.642C15.407 16.15 15.407 16.967 14.899 17.475L14.111 18.263C13.603 18.771 12.786 18.771 12.278 18.263L10.828 16.813L12.636 17.364ZM14.899 9.101L17.475 6.525C17.983 6.017 18.8 6.017 19.308 6.525L20.096 7.313C20.604 7.821 20.604 8.638 20.096 9.146L17.52 11.722L14.899 9.101Z" fill="currentColor"/>
                </svg>
                {t('developedBy')}
              </a>
            </Button>
            <div className="flex gap-4">
              <Link href="/faq" className="hover:text-primary">{t('faq')}</Link>
              <Link href="/privacy" className="hover:text-primary">{t('privacyPolicy')}</Link>
              <Link href="/terms" className="hover:text-primary">{t('termsOfUse')}</Link>
            </div>
          </div>
        </footer>
        <CookieConsent />
      </SidebarInset>
    </SidebarProvider>
  );
}
