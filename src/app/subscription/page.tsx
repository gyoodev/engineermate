'use client';

import React, { Suspense } from 'react';
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUser, useFirestore, useMemoFirebase, useDoc, useCollection } from '@/firebase';
import { doc, Timestamp, query, collection, where, limit } from 'firebase/firestore';
import { Loader2, Crown, CheckCircle, BrainCircuit, Eye, Barcode, Activity, GitCommitHorizontal, Scaling, AlertCircle, AlertTriangle, XCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { useToast } from '@/hooks/use-toast';
import { loadStripe } from '@stripe/stripe-js';
import { useUserRole } from '@/hooks/useUserRole';
import { Separator } from '@/components/ui/separator';
import { createCheckoutSession } from '@/ai/flows/create-checkout-flow';


const premiumFeaturesList = [
    { name: 'predictive-maintenance', icon: BrainCircuit },
    { name: 'part-recognizer', icon: Eye },
    { name: 'barcode-scanner', icon: Barcode },
    { name: 'vibration-analysis', icon: Activity },
    { name: 'shaft-alignment', icon: GitCommitHorizontal },
    { name: 'power-factor', icon: Scaling },
];


function PaymentDetails({ sessionId }: { sessionId: string }) {
    const firestore = useFirestore();
    const { t } = useTranslation('subscription');
    
    const paymentQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'payments'), where('checkoutSessionId', '==', sessionId), limit(1)) : null, 
    [firestore, sessionId]);
    
    const { data: payments, isLoading } = useCollection(paymentQuery);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-4">
                <Loader2 className="animate-spin h-5 w-5 text-muted-foreground" />
                <p className="ml-2 text-sm text-muted-foreground">{t('success.loadingDetails')}</p>
            </div>
        );
    }
    
     if (!payments || payments.length === 0) {
        return (
             <div className="p-4 text-center text-sm text-muted-foreground">
                {t('success.noDetails')}
            </div>
        );
    }

    const payment = payments[0];
    const createdDate = payment.createdDate && (payment.createdDate as Timestamp).seconds ? (payment.createdDate as Timestamp).toDate() : null;

    return (
        <div className="space-y-4">
            <Separator />
            <div>
                <h4 className="font-semibold mb-2">{t('success.detailsTitle')}</h4>
                <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex justify-between"><span>{t('success.paymentTitle')}</span><span className="font-medium text-foreground">{t('manage.planName')} Access</span></div>
                    <div className="flex justify-between"><span>{t('success.paymentId')}</span><span className="font-medium text-foreground font-code truncate max-w-[150px]">{payment.id}</span></div>
                    {createdDate && (
                       <>
                        <div className="flex justify-between"><span>{t('success.paymentDate')}</span><span className="font-medium text-foreground">{createdDate.toLocaleDateString()}</span></div>
                        <div className="flex justify-between"><span>{t('success.paymentTime')}</span><span className="font-medium text-foreground">{createdDate.toLocaleTimeString()}</span></div>
                       </>
                    )}
                    <div className="flex justify-between"><span>{t('success.amount')}</span><span className="font-medium text-foreground">€{(payment.amount / 100).toFixed(2)} {payment.currency?.toUpperCase()}</span></div>
                </div>
            </div>
             <Separator />
            <div>
                <h4 className="font-semibold mb-2">{t('success.featuresTitle')}</h4>
                <ul className="grid grid-cols-2 gap-2 text-sm">
                    {premiumFeaturesList.map(feature => (
                        <li key={feature.name} className="flex items-center gap-2">
                            <feature.icon className="h-4 w-4 text-primary" />
                            <span>{t(`features.${feature.name}`)}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

function PaymentSuccessCard({ sessionId }: { sessionId: string }) {
    const { t } = useTranslation('subscription');
    const { userProfile } = useUserRole();

    const subscriptionEndDate = userProfile?.subscriptionEndDate 
        ? (userProfile.subscriptionEndDate as Timestamp).toDate() 
        : null;

    return (
        <Card className="bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800 mb-8 max-w-xl mx-auto">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <CheckCircle className="h-8 w-8 text-green-500" />
                    <CardTitle className="text-2xl text-green-600 dark:text-green-400">{t('success.title')}</CardTitle>
                </div>
                <CardDescription className="text-green-700 dark:text-green-300">{t('success.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">{t('manage.currentPlan')}</span>
                    <span className="font-semibold text-primary">{t('manage.planName')}</span>
                </div>
                 {subscriptionEndDate && (
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">{t('manage.accessExpires')}</span>
                        <span className="font-semibold">{subscriptionEndDate.toLocaleDateString()}</span>
                    </div>
                 )}
                 <Suspense fallback={<Loader2 className="animate-spin" />}>
                    <PaymentDetails sessionId={sessionId} />
                 </Suspense>
            </CardContent>
        </Card>
    );
}

function PaymentCanceledCard({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('subscription');
  return (
    <Card className="bg-destructive/10 border-destructive/20 mb-8 max-w-xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <XCircle className="h-8 w-8 text-destructive" />
          <CardTitle className="text-2xl text-destructive">{t('canceled.title')}</CardTitle>
        </div>
        <CardDescription className="text-destructive/90">{t('canceled.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-center text-muted-foreground">{t('canceled.prompt')}</p>
      </CardContent>
      <CardFooter>
        <Button onClick={onRetry} className="w-full">
          {t('canceled.retryButton')}
        </Button>
      </CardFooter>
    </Card>
  );
}


// Ensure you have this in your environment variables
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

function SubscriptionPageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const { t } = useTranslation('subscription');
  const { toast } = useToast();
  const [isUpgrading, setIsUpgrading] = useState(false);
  const searchParams = useSearchParams();
  const checkoutSessionId = searchParams.get('session_id');
  const checkoutCanceled = searchParams.get('canceled');
  
  const settingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
  const { data: appSettings, isLoading: settingsLoading } = useDoc(settingsRef);

  const isLoading = isUserLoading || isRoleLoading || settingsLoading;
  
  const handleUpgrade = async () => {
      if (!user || !user.email) {
          toast({ variant: 'destructive', title: 'User not found', description: 'Please log in to upgrade.' });
          return;
      }
      setIsUpgrading(true);

      const priceToCharge = (appSettings?.matePlusDiscountPrice > 0 ? appSettings.matePlusDiscountPrice : appSettings?.matePlusPrice) || 9.99;

      try {
          const { sessionId, error } = await createCheckoutSession({ userId: user.uid, userEmail: user.email, price: priceToCharge });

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
      } catch (e: any) {
          toast({ variant: 'destructive', title: 'Flow Error', description: e.message || 'An unexpected error occurred.' });
      } finally {
          setIsUpgrading(false);
      }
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
  const subscriptionEndDate = userProfile.subscriptionEndDate ? (userProfile.subscriptionEndDate as Timestamp).toDate() : null;

  return (
    <div className="container mx-auto px-4 py-8">
        <PageHeader>
            <PageHeaderTitle>
                <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                {t('title')}
            </PageHeaderTitle>
            <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>
        
        {checkoutSessionId && <PaymentSuccessCard sessionId={checkoutSessionId} />}
        {checkoutCanceled && <PaymentCanceledCard onRetry={handleUpgrade} />}


        {isPremium && !checkoutSessionId && !checkoutCanceled ? (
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
        ) : !isPremium && !checkoutSessionId && !checkoutCanceled ? (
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
                        {premiumFeaturesList.map(feature => (
                             <li key={feature.name} className="flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-green-500" />
                                <span>{t(`features.${feature.name}`)}</span>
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
        ) : null}
    </div>
  );
}


export default function SubscriptionPage() {
    return (
        <Suspense fallback={
            <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
                <Loader2 className="animate-spin h-10 w-10" />
            </div>
        }>
            <SubscriptionPageContent />
        </Suspense>
    )
}
