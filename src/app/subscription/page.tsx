
'use client';

import React from 'react';

import { useState, useMemo } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUser, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Loader2, Crown, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const premiumFeatures = [
    'predictive-maintenance',
    'part-recognizer',
    'barcode-scanner',
    'vibration-analysis',
    'shaft-alignment',
    'bearing-life',
    'power-factor',
    'pump-flow-efficiency',
];

export default function SubscriptionPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { t } = useTranslation('subscription');
  
  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isLoading = isUserLoading || isProfileLoading;
  
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user || !userProfile) {
    return (
        <div className="container mx-auto px-4 py-8">
            <PageHeader>
                <PageHeaderTitle><Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" /> {t('title')}</PageHeaderTitle>
                <PageHeaderDescription>{t('description')}</PageHeaderDescription>
            </PageHeader>
             <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('notLoggedIn.title')}</AlertTitle>
                <AlertDescription>
                    {t('notLoggedIn.description')}
                    <Button asChild className="mt-4">
                        <Link href="/login">{t('notLoggedIn.loginButton')}</Link>
                    </Button>
                </AlertDescription>
            </Alert>
        </div>
    )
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

        {isPremiumUser ? (
            <Card>
                <CardHeader>
                    <CardTitle>{t('manage.title')}</CardTitle>
                    <CardDescription>{t('manage.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>You have an active Mate+ subscription. All premium features are unlocked.</p>
                </CardContent>
            </Card>
        ) : (
            <Card className="max-w-md mx-auto">
                <CardHeader className="text-center">
                    <CardTitle className="text-3xl font-bold font-headline">{t('upgrade.planName')}</CardTitle>
                    <CardDescription>{t('upgrade.planDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-3">
                        {premiumFeatures.map(feature => (
                             <li key={feature} className="flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-green-500" />
                                <span>{t(`features.${feature}`)}</span>
                            </li>
                        ))}
                         <li className="flex items-center gap-2 text-muted-foreground">
                            <XCircle className="h-5 w-5 text-muted-foreground/50" />
                            <span>{t('features.adFree')}</span>
                        </li>
                    </ul>
                </CardContent>
                 <CardFooter className="flex-col items-center gap-4 pt-6">
                    <Button disabled={true} className="w-full">
                        {t('upgrade.upgradeButton')}
                    </Button>
                    <p className="text-xs text-muted-foreground">Payment processing is temporarily disabled.</p>
                 </CardFooter>
            </Card>
        )}
    </div>
  );
}
