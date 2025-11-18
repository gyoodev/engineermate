
'use client';

import React from 'react';

import { useState, useMemo, useEffect } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUser, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Loader2, Crown, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { useToast } from '@/hooks/use-toast';
import { createCheckoutSession } from '@/app/actions/stripe';
import { loadStripe } from '@stripe/stripe-js';
import { useUserRole } from '@/hooks/useUserRole';


const premiumFeatures = [
    'predictive-maintenance',
    'part-recognizer',
    'barcode-scanner',
    'vibration-analysis',
    'shaft-alignment',
    'power-factor',
    'all-calculators',
    'ad-free',
];

// Ensure you have this in your environment variables
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

export default function SubscriptionPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const { t } = useTranslation('subscription');
  const { toast } = useToast();
  const [isUpgrading, setIsUpgrading] = useState(false);
  
  const settingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
  const { data: appSettings, isLoading: settingsLoading } = useDoc(settingsRef);


  const isLoading = isUserLoading || isRoleLoading || settingsLoading;
  
  const handleUpgrade = async () => {
      if (!user || !user.email) {
          toast({ variant: 'destructive', title: 'User not found', description: 'Please log in to upgrade.' });
          return;
      }
      setIsUpgrading(true);

      const price = appSettings?.matePlusDiscountPrice > 0 ? appSettings.matePlusDiscountPrice : appSettings?.matePlusPrice || 9.99;
      const priceInCents = Math.round(price * 100);

      const { sessionId, error } = await createCheckoutSession(user.uid, user.email, priceInCents);

      if (error) {
          toast({ variant: 'destructive', title: 'Error', description: error });
          setIsUpgrading(false);
          return;
      }

      if (sessionId) {
          const stripe = await stripePromise;
          if (stripe) {
              const { error: stripeError } = await stripe.redirectToCheckout({ sessionId });
              if (stripeError) {
                  toast({ variant: 'destructive', title: 'Redirect Error', description: stripeError.message });
              }
          }
      }
      setIsUpgrading(false);
  }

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

  const displayPrice = (appSettings?.matePlusDiscountPrice > 0 ? appSettings.matePlusDiscountPrice : appSettings?.matePlusPrice) || 9.99;
  const originalPrice = (appSettings?.matePlusDiscountPrice > 0 && appSettings?.matePlusPrice > appSettings.matePlusDiscountPrice) ? appSettings.matePlusPrice : null;
  const subscriptionEndDate = userProfile.subscriptionEndDate ? userProfile.subscriptionEndDate.toDate() : null;

  return (
    <div className="container mx-auto px-4 py-8">
        <PageHeader>
            <PageHeaderTitle>
                <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                {t('title')}
            </PageHeaderTitle>
            <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>

        {isPremium ? (
            <Card className="max-w-xl mx-auto">
                <CardHeader>
                    <CardTitle>{t('manage.title')}</CardTitle>
                    <CardDescription>{t('manage.oneTimePurchaseDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('manage.currentPlan')}</span>
                        <span className="font-semibold text-primary">{t('manage.planName')}</span>
                    </div>
                     <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('manage.status')}</span>
                        <span className="font-semibold text-green-500">Active</span>
                    </div>
                     {subscriptionEndDate && (
                         <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">{t('manage.accessExpires')}</span>
                            <span className="font-semibold">{subscriptionEndDate.toLocaleDateString()}</span>
                        </div>
                     )}
                </CardContent>
                <CardFooter>
                   <p className="text-sm text-muted-foreground">{t('manage.enjoyAccess')}</p>
                </CardFooter>
            </Card>
        ) : (
            <Card className="max-w-md mx-auto">
                <CardHeader className="text-center">
                    <CardTitle className="text-3xl font-bold font-headline text-primary">{t('upgrade.planName')}</CardTitle>
                    <CardDescription>{t('upgrade.oneMonthAccess')}</CardDescription>
                     <div className="flex items-baseline justify-center gap-2 pt-4">
                        <span className="text-4xl font-bold">€{displayPrice.toFixed(2)}</span>
                        {originalPrice && (
                            <span className="text-lg font-medium text-muted-foreground line-through">€{originalPrice.toFixed(2)}</span>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-3">
                        {premiumFeatures.map(feature => (
                             <li key={feature} className="flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-green-500" />
                                <span>{t(`features.${feature}`)}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>
                 <CardFooter className="flex-col items-center gap-4 pt-6">
                    <div className="animated-pill w-full">
                        <div className="animated-pill-content w-full rounded-md">
                            <Button onClick={handleUpgrade} disabled={isUpgrading} className="w-full">
                                {isUpgrading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Crown className="mr-2"/>}
                                {t('upgrade.purchaseButton')}
                            </Button>
                        </div>
                    </div>
                 </CardFooter>
            </Card>
        )}
    </div>
  );
}
