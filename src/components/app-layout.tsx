
'use client';

import Link from 'next/link';
import Image from 'next/image';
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
import { User, LogOut, LogIn, X, Shield, AlertTriangle, Info, Crown, ShieldQuestion, Loader2 } from 'lucide-react';
import { SidebarNav } from './sidebar-nav';
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter, usePathname } from 'next/navigation';
import { CookieConsent } from './cookie-consent';
import { useTranslation, LanguageProvider } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { cn } from '@/lib/utils';
import React, { useEffect } from 'react';
import { AnimatedCodeIcon } from './animated-code-icon';
import { useSession } from '@/hooks/use-session';
import { Badge } from './ui/badge';

function SessionManager() {
    useSession(); // Initialize and manage the user session
    return null; // This component renders nothing.
}

function AppLogo() {
  return (
    <Image src="/images/logo.png" alt="EngineerMate Logo" width={48} height={48} priority />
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

function MainAppContent({ children }: { children: React.ReactNode }) {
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
  const isModerator = userProfile?.roleId === 'moderator';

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
      <SessionManager />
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
               {(isModerator && !isAdmin) && (
                 <Link href="/moderator" className="w-full">
                    <Button variant={pathname.startsWith('/moderator') ? 'default' : 'ghost'} className="w-full justify-start gap-2 group-data-[collapsible=icon]:justify-center">
                        <ShieldQuestion className="w-10 h-10" />
                        <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                            <span className="font-medium">{t('moderatorPanel')}</span>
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
                    {userProfile?.photoURL && <AvatarImage src={userProfile.photoURL} alt={userProfile.name} />}
                    <AvatarFallback className="text-xl">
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
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-2 sm:gap-4 border-b bg-card/75 backdrop-blur-md px-3 sm:px-4 lg:h-[60px] lg:px-6 transition-all w-full min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <SidebarTrigger />
            <Link href="/" className="flex items-center gap-2 md:hidden min-w-0">
              <AppLogo />
              <span className="text-base sm:text-lg font-semibold font-headline truncate max-w-[130px] sm:max-w-none">
                {appSettings?.siteName || 'EngineerMate'}
              </span>
            </Link>
          </div>

          {/* Right Header Navigation Pill */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                {userProfile?.roleId === 'mate+' && (
                  <Badge className="bg-role-mateplus text-white text-[10px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 shadow-sm">
                    <Crown className="w-3 h-3 mr-1 inline" /> Mate+
                  </Badge>
                )}
                {userProfile?.roleId === 'admin' && (
                  <Badge variant="destructive" className="text-[10px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5">
                    <Shield className="w-3 h-3 mr-1 inline" /> Admin
                  </Badge>
                )}
                <Link href="/profile" className="flex items-center gap-2 hover:opacity-85 transition-opacity">
                  <Avatar className="h-7 w-7 sm:h-8 sm:w-8 border border-border">
                    {userProfile?.photoURL && <AvatarImage src={userProfile.photoURL} alt={userProfile.name} />}
                    <AvatarFallback className="text-[10px] sm:text-xs font-semibold">
                      {userProfile?.name ? getInitials(userProfile.name) : 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Button variant="ghost" size="sm" asChild className="text-xs h-7 sm:h-8 px-2 sm:px-3">
                  <Link href="/login">{t('login')}</Link>
                </Button>
                <Button size="sm" asChild className="text-xs h-7 sm:h-8 px-2 sm:px-3 font-semibold">
                  <Link href="/register">{t('register')}</Link>
                </Button>
              </div>
            )}
          </div>
        </header>
        <div className="flex-1 w-full min-w-0 max-w-full overflow-x-hidden">
          {children}
        </div>
        <footer className="p-4 sm:p-6 border-t w-full min-w-0">
          <div className="w-full max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center text-center text-xs sm:text-sm text-muted-foreground gap-4">
            <p>&copy; {new Date().getFullYear()} {appSettings?.siteName || 'EngineerMate'}. {t('allRightsReserved')}</p>
             <div className="animated-pill">
              <div className="animated-pill-content">
                <Button variant="outline" size="sm" asChild className="rounded-full h-8 text-xs">
                  <a href="https://gkdev.org" target="_blank" rel="noopener noreferrer">
                    <AnimatedCodeIcon />
                    {t('developedBy')}
                  </a>
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs">
              <Link href="/faq" className="hover:text-primary transition-colors">{t('faq')}</Link>
              <Link href="/privacy" className="hover:text-primary transition-colors">{t('privacyPolicy')}</Link>
              <Link href="/terms" className="hover:text-primary transition-colors">{t('termsOfUse')}</Link>
            </div>
          </div>
        </footer>
        <CookieConsent />
      </SidebarInset>
    </SidebarProvider>
  );
}


export function AppLayout({ children }: { children: React.ReactNode }) {
    return (
        <LanguageProvider>
            <MainAppContent>{children}</MainAppContent>
        </LanguageProvider>
    )
}
