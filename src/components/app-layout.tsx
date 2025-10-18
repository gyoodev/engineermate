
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
import { User, LogOut, LogIn, X, Shield, AlertTriangle, Info, Crown } from 'lucide-react';
import { SidebarNav } from './sidebar-nav';
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter, usePathname } from 'next/navigation';
import { CookieConsent } from './cookie-consent';
import { AnimatedCodeIcon } from './animated-code-icon';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';

function AppLogo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-8 h-8"
    >
      <defs>
        <linearGradient id="cog-gradient" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id="lightning-gradient" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path
        d="M57.5,35.1c0,1.3-0.1,2.6-0.3,3.9l-8.6-2.8c-0.3-1.2-0.8-2.4-1.3-3.5l5.2-8.3-4.5-4.5-8.3,5.2c-1.1-0.5-2.3-1-3.5-1.3l-2.8-8.6C33.1,6.6,32.1,6.5,31,6.5s-2.1,0.1-3.1,0.3L25.1,15c-1.2,0.3-2.4,0.8-3.5,1.3l-8.3-5.2-4.5,4.5l5.2,8.3c-0.5,1.1-1,2.3-1.3,3.5l-8.6,2.8C4,36.4,4,37.7,4,39c0,1.3,0.1,2.6,0.3,3.9l8.6-2.8c0.3-1.2,0.8-2.4,1.3-3.5l-5.2-8.3,4.5-4.5,8.3,5.2c1.1-0.5,2.3-1,3.5-1.3l2.8-8.6c1-0.2,2.1-0.3,3.1-0.3s2.1,0.1,3.1,0.3l2.8,8.6c1.2,0.3,2.4,0.8,3.5,1.3l8.3-5.2,4.5,4.5-5.2,8.3c0.5,1.1,1,2.3,1.3,3.5l8.6,2.8C57.4,36.4,57.5,37.7,57.5,39s-0.1,2.6-0.3,3.9l-8.6-2.8c-0.3-1.2-0.8-2.4-1.3-3.5l5.2-8.3-4.5-4.5-8.3,5.2c-1.1-0.5-2.3-1-3.5-1.3l-2.8-8.6c-1-0.2-2.1-0.3-3.1-0.3s-2.1,0.1-3.1,0.3L25.1,24c-1.2,0.3-2.4,0.8-3.5,1.3l-8.3-5.2-4.5,4.5,5.2,8.3c-0.5,1.1-1,2.3-1.3,3.5l-8.6,2.8c-0.2-1.3-0.3-2.6-0.3-3.9s0.1-2.6,0.3-3.9l8.6,2.8c0.3,1.2,0.8,2.4,1.3,3.5l-5.2,8.3,4.5,4.5,8.3-5.2c1.1,0.5,2.3,1,3.5,1.3l2.8,8.6c1,0.2,2.1,0.3,3.1,0.3s2.1-0.1,3.1-0.3l2.8-8.6c1.2-0.3,2.4-0.8,3.5-1.3l8.3,5.2,4.5-4.5-5.2-8.3c0.5-1.1,1-2.3,1.3-3.5l8.6,2.8C57.4,41.6,57.5,40.3,57.5,39C57.5,37.7,57.4,36.4,57.5,35.1z M45,39c0,7.2-5.8,13-13,13s-13-5.8-13-13s5.8-13,13-13S45,31.8,45,39z"
        fill="url(#cog-gradient)"
      />
      <path
        d="M39.5,31.2l-9.8,11.3h7.3l-5.2,9.4l9.8-11.3h-7.3L39.5,31.2z"
        fill="url(#lightning-gradient)"
      />
    </svg>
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
                        <Shield className="w-8 h-8" />
                        <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                            <span className="font-medium">{t('adminPanel')}</span>
                        </div>
                    </Button>
                </Link>
              )}
               <Link href="/subscription" className="w-full">
                <Button variant={pathname.startsWith('/subscription') ? 'default' : 'ghost'} className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center">
                    <Crown className="w-8 h-8" />
                    <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                        <span className="font-medium">{t('subscription')}</span>
                    </div>
                </Button>
              </Link>
              <Link href="/profile" className="w-full">
                <Button variant="ghost" className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`} alt="User Avatar" />
                    <AvatarFallback>
                      <User />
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
        <footer className="p-6 border-t">
          <div className="container mx-auto flex flex-col sm:flex-row justify-center items-center text-center text-sm text-muted-foreground gap-4">
            <p className="order-last sm:order-first">&copy; {new Date().getFullYear()} {appSettings?.siteName || 'EngineerMate'}. {t('allRightsReserved')}</p>
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <a href="https://gkdev.org" target="_blank" rel="noopener noreferrer">
                <AnimatedCodeIcon />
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
