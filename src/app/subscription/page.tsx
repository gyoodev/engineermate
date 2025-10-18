
'use client';

import React from 'react';

import { useState, useMemo, useEffect } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUser, useFirestore, useMemoFirebase, useCollection, useDoc } from '@/firebase';
import { doc, collection, query, where, updateDoc } from 'firebase/firestore';
import { Loader2, Crown, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { loadStripe } from '@stripe/stripe-js';
import { useSearchParams } from 'next/navigation';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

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

function CheckoutButton({ interval }: { interval: 'month' | 'year' }) {
    const { user } = useUser();
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const { t } = useTranslation('subscription');

    const handleCheckout = async () => {
        setLoading(true);
        if (!user) {
            toast({ variant: "destructive", title: t('notLoggedIn.title') });
            setLoading(false);
            return;
        }

        try {
            const res = await fetch('/api/stripe/checkout-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ interval, userId: user.uid }),
            });

            if (!res.ok) {
                const errorBody = await res.text();
                let errorData;
                try {
                   errorData = JSON.parse(errorBody);
                } catch (e) {
                   // Not a JSON response, use the raw text.
                   throw new Error(errorBody || `Server responded with ${res.status}`);
                }
                throw new Error(errorData.error || `Server responded with ${res.status}`);
            }
            
            const session = await res.json();
            if (!session.sessionId) {
                throw new Error('Could not retrieve a session ID from the server.');
            }

            const stripe = await stripePromise;
            if (!stripe) throw new Error('Stripe.js has not loaded yet.');

            const { error } = await stripe.redirectToCheckout({ sessionId: session.sessionId });

            if (error) {
                throw new Error(error.message);
            }
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'Could not initiate checkout.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button onClick={handleCheckout} disabled={loading} className="w-full">
            {loading ? <Loader2 className="animate-spin" /> : t('upgrade.upgradeButton')}
        </Button>
    );
}

function SuccessDisplay() {
    const { t } = useTranslation('subscription');
    return (
        <Alert variant="default" className="border-green-500">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle>{t('success.title')}</AlertTitle>
            <AlertDescription>
                {t('success.description')} <Link href="/profile" className="underline font-bold">{t('success.profileLink')}</Link>.
            </AlertDescription>
        </Alert>
    )
}

function SubscriptionPageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { t, lang } = useTranslation('subscription');
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [isCanceling, setIsCanceling] = useState(false);
  
  const appSettingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
  const { data: appSettings, isLoading: isSettingsLoading } = useDoc(appSettingsRef);

  const userSubscriptionQuery = useMemoFirebase(() => (user && firestore) ? query(collection(firestore, 'subscriptions'), where('userId', '==', user.uid), where('status', '==', 'active')) : null, [user, firestore]);
  const { data: subscriptions, isLoading: isSubscriptionLoading } = useCollection(userSubscriptionQuery);
  const activeSubscription = subscriptions?.[0];

  const isLoading = isUserLoading || isSubscriptionLoading || isSettingsLoading;
  
  const currencyFormatter = useMemo(() => {
    return new Intl.NumberFormat(lang === 'bg' ? 'bg-BG' : 'en-US', { style: 'currency', currency: 'EUR' });
  },[lang]);

  const yearlyPrice = appSettings?.matePlusYearlyPrice;
  const discountedYearlyPrice = yearlyPrice ? yearlyPrice : 0;

  const handleCancelSubscription = async () => {
    if (!firestore || !activeSubscription) return;

    setIsCanceling(true);
    try {
        const subRef = doc(firestore, 'subscriptions', activeSubscription.id);
        await updateDoc(subRef, { status: 'canceled' });
        toast({
            title: t('manage.cancelToast.successTitle'),
            description: t('manage.cancelToast.successDescription'),
        });
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: t('manage.cancelToast.errorTitle'),
            description: error.message || t('manage.cancelToast.errorDescription'),
        });
    } finally {
        setIsCanceling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user) {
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

  if (searchParams.get('session_id')) {
    return (
        <div className="container mx-auto px-4 py-8">
             <PageHeader>
                <PageHeaderTitle>
                    <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                    {t('title')}
                </PageHeaderTitle>
            </PageHeader>
            <SuccessDisplay />
        </div>
    )
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
        <PageHeader>
            <PageHeaderTitle>
                <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                {t('title')}
            </PageHeaderTitle>
            <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>

        {activeSubscription ? (
            <Card>
                <CardHeader>
                    <CardTitle>{t('manage.title')}</CardTitle>
                    <CardDescription>{t('manage.description')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>{t('manage.currentPlan')}: <Badge variant="secondary" className="bg-role-mateplus text-white">{t('manage.planName')}</Badge></div>
                        {activeSubscription && <div>{t('manage.status')}: <Badge variant={activeSubscription.status === 'canceled' ? 'secondary' : 'default'}>{activeSubscription.status}</Badge></div>}
                    </div>
                     {activeSubscription && (
                        <div className="p-4 border rounded-lg">
                           <h3 className="font-semibold mb-2">{t('manage.period')}</h3>
                           <p className="text-sm text-muted-foreground">
                            {activeSubscription.startDate?.toDate().toLocaleDateString()} - {activeSubscription.endDate?.toDate().toLocaleDateString()}
                           </p>
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={activeSubscription?.status === 'canceled'}>{t('manage.cancelButton')}</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{t('manage.cancelDialog.title')}</AlertDialogTitle>
                                <AlertDialogDescription>
                                    {t('manage.cancelDialog.description')}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>{t('manage.cancelDialog.cancel')}</AlertDialogCancel>
                                <AlertDialogAction onClick={handleCancelSubscription} disabled={isCanceling}>
                                    {isCanceling ? <Loader2 className="animate-spin" /> : t('manage.cancelDialog.confirm')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardFooter>
            </Card>
        ) : (
            <Tabs defaultValue="yearly" className="max-w-md mx-auto">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="monthly">{t('upgrade.monthlyTab')}</TabsTrigger>
                    <TabsTrigger value="yearly">{t('upgrade.yearlyTab')}</TabsTrigger>
                </TabsList>
                <TabsContent value="monthly">
                    <Card>
                        <CardHeader className="text-center">
                            <CardTitle className="text-3xl font-bold font-headline">{t('upgrade.planName')}</CardTitle>
                            <CardDescription>{t('upgrade.planDescription')}</CardDescription>
                             <p className="text-4xl font-bold py-4">
                                {isSettingsLoading ? <Loader2 className="mx-auto animate-spin" /> : appSettings?.matePlusMonthlyPrice ? currencyFormatter.format(appSettings.matePlusMonthlyPrice) : t('upgrade.priceNotSet')}
                                <span className="text-base font-normal text-muted-foreground">/month</span>
                            </p>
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
                            <CheckoutButton interval="month" />
                        </CardFooter>
                    </Card>
                </TabsContent>
                <TabsContent value="yearly">
                    <Card>
                        <CardHeader className="text-center">
                            <CardTitle className="text-3xl font-bold font-headline">{t('upgrade.planName')}</CardTitle>
                            <CardDescription>{t('upgrade.yearlyPlanDescription')}</CardDescription>
                             <div className="flex items-baseline justify-center gap-2 py-4">
                                {isSettingsLoading ? <Loader2 className="mx-auto animate-spin" /> : yearlyPrice ? (
                                    <>
                                        <span className="text-4xl font-bold">
                                            {currencyFormatter.format(discountedYearlyPrice)}
                                        </span>
                                    </>
                                ) : (
                                    <span className="text-4xl font-bold">{t('upgrade.priceNotSet')}</span>
                                )}
                                <span className="text-base font-normal text-muted-foreground">/year</span>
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
                                 <li className="flex items-center gap-2 text-muted-foreground">
                                    <XCircle className="h-5 w-5 text-muted-foreground/fifty" />
                                    <span>{t('features.adFree')}</span>
                                </li>
                            </ul>
                        </CardContent>
                         <CardFooter className="flex-col items-center gap-4 pt-6">
                            <CheckoutButton interval="year" />
                         </CardFooter>
                    </Card>
                </TabsContent>
            </Tabs>
        )}
    </div>
  );
}


export default function SubscriptionPage() {
    return (
        <React.Suspense fallback={<div className="container mx-auto px-4 py-8 flex justify-center items-center h-96"><Loader2 className="animate-spin h-10 w-10" /></div>}>
            <SubscriptionPageContent />
        </React.Suspense>
    )
}
