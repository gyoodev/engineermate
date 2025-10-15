'use client';

import React from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { doc } from 'firebase/firestore';
import { Loader2, Shield, Users, MessageSquare, Library, Wrench, Settings, CreditCard, Star } from 'lucide-react';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from '@/components/page-header';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { AdminProvider } from '@/context/admin-context';

const adminNavLinks = [
  { href: '/admin', label: 'overview', icon: Shield },
  { href: '/admin/users', label: 'users', icon: Users },
  { href: '/admin/community', label: 'community', icon: MessageSquare },
  { href: '/admin/content', label: 'content', icon: Library },
  { href: '/admin/settings', label: 'settings', icon: Settings },
  { href: '/admin/tools', label: 'tools', icon: Wrench },
  { href: '/admin/payments', label: 'payments', icon: CreditCard },
  { href: '/admin/subscriptions', label: 'subscriptions', icon: Star },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation('admin.nav');

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  
  const isAdmin = userProfile?.roleId === 'admin';

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-full">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <Shield className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You do not have permission to view this page. This area is restricted to administrators.
          </AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/')} className="mt-4">Go to Dashboard</Button>
      </div>
    );
  }

  return (
    <AdminProvider isAdmin={isAdmin}>
        <div className="container mx-auto px-4 py-8">
        <PageHeader>
            <PageHeaderTitle>
            <Shield className="w-8 h-8 mr-2 inline-block" />
            {t('adminPanel')}
            </PageHeaderTitle>
            <PageHeaderDescription>{t('adminPanelDescription')}</PageHeaderDescription>
        </PageHeader>
        
        <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-1/4 xl:w-1/5">
            <nav className="flex flex-col gap-2">
                {adminNavLinks.map(link => {
                    const isActive = pathname === link.href;
                    return (
                        <Link href={link.href} key={link.href}>
                            <Button variant={isActive ? 'default' : 'ghost'} className="w-full justify-start">
                                <link.icon className="mr-2 h-4 w-4" />
                                {t(link.label)}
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
    </AdminProvider>
  );
}
