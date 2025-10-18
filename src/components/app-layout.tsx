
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
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-8 h-8"
    >
      <path d="M497.58 232.7c-2.52-12.06-9.48-22.38-20.28-28.98L429 179.34V128h-52.74l-24.36-42.24c-6.6-10.8-16.92-17.76-28.98-20.28L304.5 64h-97l-18.42-1.44c-12.06-2.52-22.38-9.48-28.98-20.28L135.74 0H83.02l-24.36 42.24c-6.6 10.8-16.92 17.76-28.98 20.28L11.26 64v97l-1.44 18.42c-2.52 12.06-9.48 22.38-20.28 28.98L-14.84 232.7v46.62l24.36 24.36c6.6 10.8 16.92 17.76 28.98 20.28L40.26 342v52.74l42.24 24.36c10.8 6.6 17.76 16.92 20.28 28.98L104.22 466.5h97l18.42 1.44c12.06 2.52 22.38 9.48 28.98 20.28l24.36 42.24h52.74l24.36-42.24c6.6-10.8 16.92-17.76 28.98-20.28l18.42-1.44h97l18.42 1.44c12.06 2.52 22.38 9.48 28.98 20.28l24.36 42.24h52.74l-24.36-42.24c-6.6-10.8-16.92-17.76-28.98-20.28L471.74 342v-52.74l-24.36-24.36c-10.8-6.6-17.76-16.92-20.28-28.98L408.38 214.5h-97l-18.42-1.44c-12.06-2.52-22.38-9.48-28.98-20.28L239.62 150.54h-52.74l-24.36 42.24c-6.6 10.8-16.92 17.76-28.98 20.28L115.12 214.5v97l1.44 18.42c2.52 12.06 9.48 22.38 20.28 28.98l24.36 24.36h52.74l24.36-42.24c6.6-10.8 16.92-17.76 28.98-20.28l18.42-1.44h97l18.42 1.44c12.06 2.52 22.38 9.48 28.98 20.28l24.36 42.24h52.74l-24.36-42.24c-6.6-10.8-16.92-17.76-28.98-20.28L408.38 279.3v-46.6z" fill="#D3D3D3"/>
      <path d="M256 128c-70.68 0-128 57.32-128 128s57.32 128 128 128 128-57.32 128-128-57.32-128-128-128zm0 224c-52.92 0-96-43.08-96-96s43.08-96 96-96 96 43.08 96 96-43.08 96-96 96z" fill="#292929"/>
      <path d="M281.08 215.18l-52.92 74.04 18.24 13.08 52.92-74.04-18.24-13.08z" fill="#FFC107"/>
      <path d="M256.36 208.3l-33.12-16.56-11.28 22.56 33.12 16.56 11.28-22.56zM292.84 316.3l33.12 16.56 11.28-22.56-33.12-16.56-11.28 22.56z" fill="#FFC107"/>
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
