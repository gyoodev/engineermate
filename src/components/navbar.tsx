'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useToolAvailability } from './tool-availability';
import { useAppNavigation } from '@/hooks/use-mobile-app';
import {
  Home,
  CircuitBoard,
  Wrench,
  Database,
  Crown,
  BrainCircuit,
  Droplets,
  Sparkles,
  Layers,
  Gauge,
  Book,
  Users,
  Globe,
  ChevronDown,
  Menu,
  User,
  LogOut,
  Settings,
  Shield,
  CreditCard,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet';
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation, useLanguage, SUPPORTED_LANGUAGES } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

export function AppLogo() {
  return (
    <svg aria-hidden className="brand-mark" width="36" height="38" viewBox="0 0 36 38" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
      <path d="M32 11 18 3 4 11v16l14 8 14-8M4 11l14 8 14-8M4 19l14 8 14-8"/>
    </svg>
  );
}

const getInitials = (name: string) => {
  if (!name) return 'U';
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase().slice(0, 2);
};

export function Navbar({ settings }: { settings?: any }) {
  const ui = useUiText();
  const pathname = usePathname();
  const { enabled } = useToolAvailability();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { lang, setLanguage } = useLanguage();
  const { t } = useTranslation('common');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const appNavigation = useAppNavigation();

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile } = useDoc(userProfileRef);

  const isAdmin = userProfile?.roleId === 'admin';
  const isModerator = userProfile?.roleId === 'moderator';
  const isMatePlus = userProfile?.roleId === 'mate+' || isAdmin;

  const handleLogout = async () => {
    try {
      if (auth) {
        await signOut(auth);
        toast({
          title: t('logoutSuccess') || 'Logged Out',
          description: t('logoutSuccessDesc') || 'You have been successfully signed out.',
        });
        router.push('/login');
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: error.message || ui("Failed to sign out."),
      });
    }
  };

  const siteName = settings?.siteName || 'TechMate';

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur-md transition-all shadow-sm">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-2">
        {/* 1. Left: Brand Logo & Title */}
        <div className="flex items-center gap-6">
          <Link prefetch={false} href="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <AppLogo />
            <div className="flex flex-col">
              <span className="text-xl font-bold font-headline tracking-tight text-foreground">
                {siteName==='TechMate'?<>Tech<span className="text-primary">Mate</span></>:siteName}
              </span>
            </div>
          </Link>

          {/* 2. Center: Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center gap-1 text-[13px] font-medium">
            {/* Home */}
            <Link
              prefetch={false}
              href="/"
              className={cn(
                "px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5",
                isRouteActive('/') && pathname === '/'
                  ? "bg-primary/10 text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <Home className="w-4 h-4" />
              <span>{t('nav.home') || 'Home'}</span>
            </Link>

            {/* Electrical Calculators */}
            <Link
              prefetch={false}
              href="/electrical"
              className={cn(
                "px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5",
                isRouteActive('/electrical')
                  ? "bg-primary/10 text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <CircuitBoard className="w-4 h-4" />
              <span>{t('nav.electrical') || 'Electrical'}</span>
            </Link>

            {/* Maintenance Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={cn(
                    "px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5 outline-none",
                    isRouteActive('/maintenance') || isRouteActive('/equipment')
                      ? "bg-primary/10 text-primary font-bold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  <Wrench className="w-4 h-4" />
                  <span>{t('nav.maintenance') || 'Maintenance'}</span>
                  <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52 p-1.5 glass-card">
                <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/maintenance" className="flex items-center gap-2">
                    <Wrench className="w-3.5 h-3.5 text-primary" />
                    <span>{t('nav.utilities') || 'Utilities & Tools'}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/equipment" className="flex items-center gap-2">
                    <Database className="w-3.5 h-3.5 text-primary" />
                    <span>{t('nav.equipmentDb') || 'Equipment Database'}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/operations">{ui("Work orders & inventory")}</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/workbench">{ui("Workbench · Ctrl K")}</Link></DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mate+ Pro Tools Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={cn(
                    "px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 outline-none border",
                    isRouteActive('/mateplus') || isRouteActive('/tools/') || isRouteActive('/predictive-maintenance')
                      ? "bg-role-mateplus/15 border-role-mateplus/40 text-role-mateplus font-bold shadow-sm"
                      : "border-role-mateplus/25 bg-role-mateplus/5 text-role-mateplus hover:bg-role-mateplus/15"
                  )}
                >
                  <Crown className="w-4 h-4 fill-current text-role-mateplus" />
                  <span>{t('nav.mateplus') || 'Mate+ Pro'}</span>
                  <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-1.5 glass-card">
                <DropdownMenuItem asChild className="cursor-pointer text-xs font-semibold">
                  <Link href="/mateplus" className="flex items-center gap-2 text-role-mateplus">
                    <Layers className="w-4 h-4" />
                    <span>{t('nav.mateplusHub') || 'Mate+ Hub & All Tools'}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {enabled('/tools/reliability-mtbf-mttr') && <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/tools/reliability-mtbf-mttr" className="flex items-center gap-2">
                    <Gauge className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{t('nav.reliabilitySolver') || 'Reliability & MTBF/MTTR'}</span>
                  </Link>
                </DropdownMenuItem>}
                {enabled('/tools/ai-copilot') && <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/tools/ai-copilot" className="flex items-center gap-2">
                    <BrainCircuit className="w-3.5 h-3.5 text-primary" />
                    <span>{t('nav.aiCopilot') || 'AI Diagnostics Co-Pilot'}</span>
                  </Link>
                </DropdownMenuItem>}
                {enabled('/tools/hydraulic-simulator') && <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/tools/hydraulic-simulator" className="flex items-center gap-2">
                    <Droplets className="w-3.5 h-3.5 text-blue-500" />
                    <span>{t('nav.hydraulicSimulator') || 'Hydraulic Simulator'}</span>
                  </Link>
                </DropdownMenuItem>}
                {enabled('/predictive-maintenance') && <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/predictive-maintenance" className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>{t('nav.predictiveFailure') || 'Predictive Failure AI'}</span>
                  </Link>
                </DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Reference Library */}
            <Link
              prefetch={false}
              href="/reference"
              className={cn(
                "px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5",
                isRouteActive('/reference')
                  ? "bg-primary/10 text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <Book className="w-4 h-4" />
              <span>{t('nav.reference') || 'Knowledge Base'}</span>
            </Link>

            {/* Community Forum */}
            <Link
              prefetch={false}
              href="/community"
              className={cn(
                "px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5",
                isRouteActive('/community')
                  ? "bg-primary/10 text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <Users className="w-4 h-4" />
              <span>{t('nav.community') || 'Community'}</span>
            </Link>
          </nav>
        </div>

        {/* 3. Right: Language Switcher, User Menu & Mobile Trigger */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Language Switcher Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-2 text-xs gap-1.5 bg-transparent border-transparent hover:bg-muted font-semibold"
                title={t('nav.selectLanguage')}
              >
                <Globe className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>{currentLang.code.toUpperCase()}</span>
                <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 p-1 glass-card max-h-80 overflow-y-auto">
              <DropdownMenuLabel className="text-[10px] uppercase font-mono text-muted-foreground px-2 py-1">
                {t('nav.selectLanguage') || 'Select Language'}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {SUPPORTED_LANGUAGES.map((l) => (
                <DropdownMenuItem
                  key={l.code}
                  onClick={() => {
                    setLanguage(l.code);
                    toast({
                      title: `${l.flag} ${l.nativeName}`,
                      description: ui("Language changed"),
                    });
                  }}
                  className={cn(
                    "cursor-pointer text-xs flex items-center justify-between py-1.5 px-2 rounded-md",
                    lang === l.code && "bg-primary/15 font-bold text-primary"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-sm">{l.flag}</span>
                    <span>{l.nativeName}</span>
                  </span>
                  {lang === l.code && <span className="text-xs text-primary font-bold">✓</span>}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Profile Dropdown or Auth Buttons */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-primary/40 transition-all outline-none">
                  <div className="relative">
                    <Avatar className="h-8 w-8 border-2 border-border bg-card">
                      {userProfile?.photoURL && <AvatarImage src={userProfile.photoURL} alt={userProfile.name} />}
                      <AvatarFallback className="text-xs font-bold bg-muted text-primary">
                        {userProfile?.name ? getInitials(userProfile.name) : 'U'}
                      </AvatarFallback>
                    </Avatar>
                    {isMatePlus && (
                      <div className="absolute -bottom-0.5 -right-0.5 p-0.5 rounded-full bg-role-mateplus text-white shadow-sm border border-background">
                        <Crown className="w-2.5 h-2.5 fill-current" />
                      </div>
                    )}
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 p-2 glass-card space-y-1">
                <DropdownMenuLabel className="font-normal p-2">
                  <div className="flex flex-col space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs text-foreground truncate">
                        {userProfile?.name || user.displayName || ui('User')}
                      </span>
                      {userProfile?.roleId === 'mate+' && (
                        <Badge className="bg-role-mateplus text-white text-[9px] px-1.5 py-0 h-4">
                          Mate+
                        </Badge>
                      )}
                      {userProfile?.roleId === 'admin' && (
                        <Badge variant="destructive" className="text-[9px] px-1.5 py-0 h-4">
                          {ui("Admin")}
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground truncate">{user.email}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/profile" className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-primary" />
                    <span>{t('nav.myProfileAndSettings') || 'My Profile & Settings'}</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="cursor-pointer text-xs">
                  <Link href="/subscription" className="flex items-center gap-2">
                    <CreditCard className="w-3.5 h-3.5 text-role-mateplus" />
                    <span>{t('nav.subscriptionPlan') || 'Subscription Plan'}</span>
                  </Link>
                </DropdownMenuItem>

                {(isAdmin || isModerator) && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="cursor-pointer text-xs text-primary font-semibold">
                      <Link href="/admin" className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5" />
                        <span>{t('nav.adminControlPanel') || 'Admin Control Panel'}</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}

                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-xs text-destructive focus:text-destructive focus:bg-destructive/10 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('nav.signOut') || 'Sign Out'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild className="text-xs h-8 px-3">
                <Link prefetch={false} href="/login">{t('nav.signIn') || 'Sign In'}</Link>
              </Button>
              <Button size="sm" asChild className="text-xs h-8 px-3 font-semibold shadow-md">
                <Link prefetch={false} href="/register">{t('nav.getStarted') || 'Register'}</Link>
              </Button>
            </div>
          )}

          {/* 4. Mobile Hamburger Menu Trigger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={ui("Menu")} className="xl:hidden h-10 w-10 text-muted-foreground hover:text-foreground">
                <Menu className="h-5 w-5" />
                <span className="sr-only">{ui("Toggle navigation menu")}</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-xs p-0 glass-card flex flex-col justify-between">
              <div className="p-5 space-y-5 overflow-y-auto">
                <SheetHeader className="text-left pb-2 border-b">
                  <div className="flex items-center gap-2.5">
                    <AppLogo />
                    <div>
                      <SheetTitle className="text-base font-bold font-headline">{siteName}</SheetTitle>
                      <p className="text-[10px] text-muted-foreground font-mono">{t('nav.mobileNav') || 'Mobile Navigation'}</p>
                    </div>
                  </div>
                </SheetHeader>

                {/* User Info / Auth Status */}
                {user ? (
                  <div className="p-3 rounded-xl bg-card border flex items-center gap-3">
                    <Avatar className="h-10 w-10 border">
                      {userProfile?.photoURL && <AvatarImage src={userProfile.photoURL} alt={userProfile.name} />}
                      <AvatarFallback className="text-xs font-bold bg-muted text-primary">
                        {userProfile?.name ? getInitials(userProfile.name) : 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-xs truncate">{userProfile?.name || ui('User')}</div>
                      <div className="text-[10px] text-muted-foreground truncate">{user.email}</div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <SheetClose asChild>
                      <Button variant="outline" size="sm" asChild className="text-xs h-8">
                        <Link href="/login">{t('nav.signIn') || 'Sign In'}</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button size="sm" asChild className="text-xs h-8 font-semibold">
                        <Link href="/register">{t('nav.getStarted') || 'Register'}</Link>
                      </Button>
                    </SheetClose>
                  </div>
                )}

                {/* Mobile Navigation Links */}
                <nav className="space-y-1.5 text-xs font-medium">
                  <SheetClose asChild>
                    <Link
                      href="/"
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors",
                        pathname === '/' ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Home className="w-4 h-4" />
                      <span>{t('nav.home') || 'Home'}</span>
                    </Link>
                  </SheetClose>

                  <SheetClose asChild>
                    <Link
                      href="/electrical"
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors",
                        pathname.startsWith('/electrical') ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <CircuitBoard className="w-4 h-4" />
                      <span>{t('nav.electrical') || 'Electrical Calculators'}</span>
                    </Link>
                  </SheetClose>

                  <SheetClose asChild>
                    <Link
                      href="/maintenance"
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors",
                        pathname.startsWith('/maintenance') ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Wrench className="w-4 h-4" />
                      <span>{t('nav.utilities') || 'Maintenance Utilities'}</span>
                    </Link>
                  </SheetClose>

                  <SheetClose asChild>
                    <Link
                      href="/equipment"
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors",
                        pathname.startsWith('/equipment') ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Database className="w-4 h-4" />
                      <span>{t('nav.equipmentDb') || 'Equipment Database'}</span>
                    </Link>
                  </SheetClose>

                  {/* Mate+ Highlighted Mobile Card */}
                  <SheetClose asChild><Link className="block p-3" href="/operations">{ui("Work orders & inventory")}</Link></SheetClose>
                  <SheetClose asChild><Link className="block p-3" href="/workbench">{ui("Engineering workbench")}</Link></SheetClose>
                  <SheetClose asChild>
                    <Link
                      href="/mateplus"
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all mt-2",
                        pathname.startsWith('/mateplus') || pathname.startsWith('/tools/')
                          ? "bg-role-mateplus/20 border-role-mateplus text-role-mateplus font-bold shadow-md"
                          : "bg-role-mateplus/10 border-role-mateplus/30 text-role-mateplus hover:bg-role-mateplus/15"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Crown className="w-4 h-4 fill-current" />
                        <span>{t('nav.mateplusHub') || 'Mate+ Pro Tools Hub'}</span>
                      </div>
                      <Badge className="bg-role-mateplus text-white text-[9px] px-1 py-0 h-4">
                        PRO
                      </Badge>
                    </Link>
                  </SheetClose>

                  <SheetClose asChild>
                    <Link
                      href="/reference"
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors",
                        pathname.startsWith('/reference') ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Book className="w-4 h-4" />
                      <span>{t('nav.reference') || 'Knowledge Base'}</span>
                    </Link>
                  </SheetClose>

                  <SheetClose asChild>
                    <Link
                      href="/community"
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors",
                        pathname.startsWith('/community') ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Users className="w-4 h-4" />
                      <span>{t('nav.communityForum') || 'Community Forum'}</span>
                    </Link>
                  </SheetClose>

                  {user && (
                    <>
                      <div className="pt-3 border-t my-2" />
                      <SheetClose asChild>
                        <Link
                          href="/profile"
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors",
                            pathname === '/profile' ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <User className="w-4 h-4" />
                          <span>{t('nav.myProfile') || 'My Profile'}</span>
                        </Link>
                      </SheetClose>

                      <SheetClose asChild>
                        <Link
                          href="/subscription"
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors",
                            pathname === '/subscription' ? "bg-primary/15 text-primary font-bold" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <CreditCard className="w-4 h-4 text-role-mateplus" />
                          <span>{t('nav.subscriptionPlan') || 'Subscription'}</span>
                        </Link>
                      </SheetClose>

                      {(isAdmin || isModerator) && (
                        <SheetClose asChild>
                          <Link
                            href="/admin"
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-primary font-semibold hover:bg-primary/10"
                          >
                            <Shield className="w-4 h-4" />
                            <span>{t('nav.adminControlPanel') || 'Admin Panel'}</span>
                          </Link>
                        </SheetClose>
                      )}
                    </>
                  )}
                </nav>
              </div>

              {/* Bottom Mobile Footer */}
              <div className="p-4 border-t bg-card/40 space-y-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs h-9 justify-between px-3 gap-2 font-semibold"
                    >
                      <span className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-primary" />
                        <span>{currentLang.flag} {currentLang.nativeName}</span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-56 p-1 glass-card max-h-72 overflow-y-auto">
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <DropdownMenuItem
                        key={l.code}
                        onClick={() => {
                          setLanguage(l.code);
                          toast({
                            title: `${l.flag} ${l.nativeName}`,
                            description: ui("Language changed"),
                          });
                        }}
                        className={cn(
                          "cursor-pointer text-xs flex items-center justify-between py-2 px-2.5 rounded-md",
                          lang === l.code && "bg-primary/15 font-bold text-primary"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base">{l.flag}</span>
                          <span>{l.nativeName}</span>
                        </span>
                        {lang === l.code && <span className="text-xs text-primary font-bold">✓</span>}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                {user && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-xs h-9 text-destructive hover:bg-destructive/10 gap-2 font-semibold"
                  >
                    <LogOut className="w-3.5 h-3.5" /> {t('nav.signOut') || 'Sign Out'}
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      {appNavigation && pathname === '/' && (
        <nav className="flex items-center justify-evenly gap-2 border-t px-3 text-sm font-semibold sm:hidden">
          <Link href="/mateplus" className="flex min-h-11 items-center gap-1 text-role-mateplus">
            <Crown size={16}/> Mate+
          </Link>
          {!isUserLoading && (user ? (
            <Link href="/profile" className="py-3">{t('nav.myProfile') || ui("Profile")}</Link>
          ) : <>
            <Link href="/login" className="py-3">{t('nav.signIn') || 'Sign In'}</Link>
            <Link href="/register" className="py-3 text-primary">{t('nav.getStarted') || 'Register'}</Link>
          </>)}
        </nav>
      )}
    </header>
  );
}
