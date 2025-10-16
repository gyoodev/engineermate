
'use client';

import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Loader2, Crown, AlertTriangle, BrainCircuit, Activity, GitCommitHorizontal, CircleDot, Scaling, Droplets, Barcode, Eye } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

const premiumTools = [
    {
        name: 'predictive-maintenance',
        href: '/predictive-maintenance',
        icon: BrainCircuit,
    },
    {
        name: 'part-recognizer',
        href: '/tools/part-recognizer',
        icon: Eye,
    },
    {
        name: 'barcode-scanner',
        href: '/tools/barcode-scanner',
        icon: Barcode,
    },
    {
        name: 'vibration-analysis',
        href: '/tools/vibration-analysis',
        icon: Activity,
    },
    {
        name: 'shaft-alignment',
        href: '/tools/shaft-alignment',
        icon: GitCommitHorizontal,
    },
    {
        name: 'bearing-life',
        href: '/tools/bearing-life',
        icon: CircleDot,
    },
    {
        name: 'power-factor',
        href: '/tools/power-factor',
        icon: Scaling,
    },
    {
        name: 'pump-flow-efficiency',
        href: '/tools/pump-flow',
        icon: Droplets,
    },
]

export default function MatePlusPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { t } = useTranslation('mateplus');

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  const isPremiumUser = userProfile?.roleId === 'admin' || userProfile?.roleId === 'mate+';

  return (
    <div className="container mx-auto px-4 py-8">
        <PageHeader>
            <PageHeaderTitle>
                <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                {t('title')}
            </PageHeaderTitle>
            <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>

        {!isPremiumUser ? (
             <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{t('notSubscribedTitle')}</AlertTitle>
                <AlertDescription>
                    {t('notSubscribedDescription')}
                    <Button asChild className="mt-4">
                    <Link href="/profile">{t('upgradeButton')}</Link>
                    </Button>
                </AlertDescription>
            </Alert>
        ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {premiumTools.map((tool) => (
                    <Link href={tool.href} key={tool.name} className="flex">
                        <Card className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group w-full flex flex-col">
                            <CardHeader>
                                <tool.icon className="w-10 h-10 text-muted-foreground group-hover:text-primary transition-colors mb-2" />
                                <CardTitle>{t(`tools.${tool.name}.title`)}</CardTitle>
                            </CardHeader>
                            <CardContent className="flex-grow">
                                <p className="text-sm text-muted-foreground">{t(`tools.${tool.name}.description`)}</p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
        )}
    </div>
  );
}
