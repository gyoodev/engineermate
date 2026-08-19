'use client';

import React, { useState, useEffect } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { doc, collection, query, where, Timestamp } from 'firebase/firestore';
import {
  Loader2,
  Shield,
  Users,
  MessageSquare,
  Library,
  Wrench,
  Settings,
  CreditCard,
  Crown,
  HelpCircle,
  Activity,
  ArrowRight,
  ChevronRight,
  Radio,
  Clock,
  Sparkles,
  LayoutGrid,
  Menu,
  ChevronDown,
  Mail
} from 'lucide-react';
import { PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

const adminNavLinks = [
  { href: '/admin', label: 'overview', icon: Shield, adminOnly: false },
  { href: '/admin/contact', label: 'contact', icon: Mail, adminOnly: false },
  { href: '/admin/users', label: 'users', icon: Users, adminOnly: true },
  { href: '/admin/subscriptions', label: 'subscriptions', icon: Crown, adminOnly: true },
  { href: '/admin/payments', label: 'payments', icon: CreditCard, adminOnly: true },
  { href: '/admin/community', label: 'community', icon: MessageSquare, adminOnly: true },
  { href: '/admin/content', label: 'content', icon: Library, adminOnly: true },
  { href: '/admin/requests', label: 'requests', icon: HelpCircle, adminOnly: true },
  { href: '/admin/tools', label: 'tools', icon: Wrench, adminOnly: true },
  { href: '/admin/settings', label: 'settings', icon: Settings, adminOnly: true },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation('admin');
  const [time, setTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // Active online sessions query (last 5 min)
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const activeSessionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'sessions'), where('lastActivityDate', '>', Timestamp.fromDate(fiveMinutesAgo)));
  }, [firestore]);
  const { data: activeSessions } = useCollection(activeSessionsQuery);
  const onlineCount = activeSessions ? activeSessions.length : 0;

  const hasAccess = userProfile?.roleId === 'admin' || userProfile?.roleId === 'moderator';
  const isAdmin = userProfile?.roleId === 'admin';

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-8 flex justify-center items-center h-[60vh]">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!user || !hasAccess) {
    return (
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-8 flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-lg text-center glass-card">
          <CardHeader>
            <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
              <Shield className="h-12 w-12 text-destructive" />
            </div>
            <CardTitle className="pt-4 text-xl">{t('layout.accessDenied') || 'Access Denied'}</CardTitle>
            <CardDescription>
              {t('layout.accessDeniedDescription') || 'You need administrator privileges to access this area.'}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button onClick={() => router.push('/')} className="w-full">
              {t('layout.goToDashboard') || 'Return to Home'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const visibleNavLinks = adminNavLinks.filter((link) => !link.adminOnly || isAdmin);
  const currentNav = visibleNavLinks.find(link => link.href === pathname) || visibleNavLinks[0];

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6 min-w-0 overflow-x-hidden">
      {/* Modern Admin Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-3 sm:pb-4 border-b w-full min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge className="bg-destructive text-destructive-foreground font-semibold text-[11px] sm:text-xs px-2.5 py-0.5 shadow-sm">
              <Shield className="w-3.5 h-3.5 mr-1 inline" /> {isAdmin ? 'Root Administrator' : 'Moderator'}
            </Badge>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/60 px-2.5 py-0.5 rounded-full">
              <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
              <span>{onlineCount} online</span>
            </div>
          </div>
          <PageHeaderTitle className="text-xl sm:text-3xl font-bold tracking-tight">
            {isAdmin ? t('layout.adminPanel') || 'EngineerMate Command Center' : t('layout.moderatorPanel')}
          </PageHeaderTitle>
          <PageHeaderDescription className="text-xs text-muted-foreground">
            {isAdmin
              ? t('layout.adminPanelDescription') || 'Platform analytics, subscription monetization, user permissions, and content management.'
              : t('layout.moderatorPanelDescription')}
          </PageHeaderDescription>
        </div>

        {time && (
          <div className="self-start md:self-auto flex items-center gap-2 bg-card border px-3 py-1.5 rounded-xl text-xs text-muted-foreground font-mono shadow-sm flex-shrink-0">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span>{time} Local</span>
          </div>
        )}
      </div>

      {/* Mobile Admin Navigation (lg:hidden) */}
      <div className="w-full lg:hidden space-y-2.5 min-w-0">
        {/* Mobile Quick Dropdown Switcher */}
        <div className="w-full">
          <Select value={pathname} onValueChange={(href) => router.push(href)}>
            <SelectTrigger className="h-10 text-xs w-full rounded-xl bg-card border shadow-sm px-3.5">
              <div className="flex items-center gap-2 truncate">
                <currentNav.icon className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="font-semibold capitalize truncate">{t(`layout.nav.${currentNav.label}`) || currentNav.label}</span>
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {visibleNavLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <SelectItem key={link.href} value={link.href} className="text-xs py-2">
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-primary" />
                      <span className="font-medium">{t(`layout.nav.${link.label}`) || link.label}</span>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Mobile Touch-Scrollable Navigation Pills */}
        <div className="w-full overflow-x-auto pb-1.5 -mx-1 px-1">
          <div className="flex items-center gap-1.5 min-w-max">
            {visibleNavLinks.map((link) => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link href={link.href} key={link.href} className="flex-shrink-0">
                  <Button
                    variant={isActive ? 'default' : 'outline'}
                    size="sm"
                    className={cn(
                      "text-xs font-medium h-8 rounded-full gap-1.5 px-3.5 whitespace-nowrap",
                      isActive ? "shadow-sm" : "bg-card/70 border-border"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t(`layout.nav.${link.label}`) || link.label}</span>
                  </Button>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Admin Content Layout */}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch lg:items-start w-full min-w-0">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:block w-64 flex-shrink-0">
          <Card className="glass-card p-2 space-y-1 sticky top-6">
            <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground font-mono">
              Administration
            </div>
            {visibleNavLinks.map((link) => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link href={link.href} key={link.href} className="block">
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    size="sm"
                    className={cn(
                      "w-full justify-start text-xs font-medium h-9 rounded-lg gap-2.5 transition-all",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "hover:bg-muted/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="capitalize">{t(`layout.nav.${link.label}`) || link.label}</span>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-70" />}
                  </Button>
                </Link>
              );
            })}
          </Card>
        </aside>

        {/* Dynamic Admin Subpage Content */}
        <main className="flex-1 w-full min-w-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
