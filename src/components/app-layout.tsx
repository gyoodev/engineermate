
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
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-8 h-8"
    >
      <path
        d="M12 2C6.48 2 2 6.48 2 12C2 13.85 2.54 15.58 3.51 17.07L8.93 11.65L7.5 10.22L12 5.72L16.5 10.22L15.07 11.65L19.49 17.07C20.46 15.58 21 13.85 21 12C21 6.48 16.52 2 12 2Z"
        fill="hsl(var(--primary))"
        fillOpacity="0.3"
      />
      <path
        d="M12 21.88C13.85 21.88 15.58 21.34 17.07 20.37L12.65 14.95L14.08 13.52L18.58 18.02L17.15 19.45C15.69 20.42 13.92 21 12 21C10.08 21 8.31 20.42 6.85 19.45L8.28 18.02L12.78 13.52L11.35 14.95L6.93 20.37C8.42 21.34 10.15 21.88 12 21.88Z"
        fill="hsl(var(--primary))"
        fillOpacity="0.3"
      />
      <path
        d="M19.49 17.07L15.07 11.65L16.5 10.22L19.95 13.67L20.49 13.12C21.46 11.63 22 9.9 22 8.02C22 3.58 17.52 0 12 0C6.48 0 2 3.58 2 8.02C2 9.9 2.54 11.63 3.51 13.12L4.05 13.67L7.5 10.22L8.93 11.65L4.51 17.07C5.53 18.59 7.08 19.82 8.93 20.55L10.36 19.12L12 17.48L13.64 19.12L15.07 20.55C16.92 19.82 18.47 18.59 19.49 17.07Z"
        fill="hsl(var(--foreground))"
      />
      <path d="M11 10.5H13L12 14.5L14 12.5H11L12 8.5L10 10.5H13" fill="hsl(var(--primary))" />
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
