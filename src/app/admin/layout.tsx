
'use client';

import React from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { doc } from 'firebase/firestore';
import { Loader2, Shield, Users, MessageSquare, Library, Wrench, Settings, CreditCard, Crown, HelpCircle } from 'lucide-react';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

const adminNavLinks = [
  { href: '/admin', label: 'overview', icon: Shield, adminOnly: false },
  { href: '/admin/users', label: 'users', icon: Users, adminOnly: true },
  { href: '/admin/community', label: 'community', icon: MessageSquare, adminOnly: true },
  { href: '/admin/content', label: 'content', icon: Library, adminOnly: true },
  { href: '/admin/requests', label: 'requests', icon: HelpCircle, adminOnly: true },
  { href: '/admin/settings', label: 'settings', icon: Settings, adminOnly: true },
  { href: '/admin/tools', label: 'tools', icon: Wrench, adminOnly: true },
  { href: '/admin/payments', label: 'payments', icon: CreditCard, adminOnly: true },
  { href: '/admin/subscriptions', label: 'subscriptions', icon: Crown, adminOnly: true },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation('admin');

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  
  const hasAccess = userProfile?.roleId === 'admin';
  const isAdmin = userProfile?.roleId === 'admin';

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-screen">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user || !hasAccess) {
    return (
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-lg text-center">
            <CardHeader>
                 <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
                    <Shield className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="pt-4">{t('layout.accessDenied')}</CardTitle>
                <CardDescription>
                     {t('layout.accessDeniedDescription')}
                </CardDescription>
            </CardHeader>
            <CardFooter>
                 <Button onClick={() => router.push('/')} className="w-full">{t('layout.goToDashboard')}</Button>
            </CardFooter>
        </Card>
      </div>
    );
  }

  const visibleNavLinks = adminNavLinks.filter(link => !link.adminOnly || isAdmin);

  return (
    <div className="container mx-auto px-4 py-8">
    <PageHeader>
        <PageHeaderTitle>
        <Shield className="w-8 h-8 mr-2 inline-block" />
        {isAdmin ? t('layout.adminPanel') : t('layout.moderatorPanel')}
        </PageHeaderTitle>
        <PageHeaderDescription>{isAdmin ? t('layout.adminPanelDescription') : t('layout.moderatorPanelDescription')}</PageHeaderDescription>
    </PageHeader>
    
    <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-1/4 xl:w-1/5">
        <nav className="flex flex-col gap-2">
            {visibleNavLinks.map(link => {
                const isActive = pathname === link.href;
                return (
                    <Link href={link.href} key={link.href}>
                        <Button variant={isActive ? 'default' : 'ghost'} className="w-full justify-start">
                            <link.icon className="mr-2 h-4 w-4" />
                            {t(`layout.nav.${link.label}`)}
                        </Button>
                    </Link>
                )
            })}
        </nav>
        </aside>
        <main className="flex-1 lg:w-3/4 xl:w-4/5">
            {children}
        </main>
    </div>
    </div>
  );
}
