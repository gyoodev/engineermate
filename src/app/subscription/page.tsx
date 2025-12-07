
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
import { useUserRole } from '@/hooks/useUserRole';
import { Separator } from '@/components/ui/separator';
import { createPayPalOrder } from '@/ai/flows/create-checkout-flow';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";


const premiumFeaturesList = [
    { name: 'predictive-maintenance', icon: BrainCircuit },
    { name: 'part-recognizer', icon: Eye },
    { name: "barcode-scanner", icon: Barcode },
    { name: 'vibration-analysis', icon: Activity },
    { name: 'shaft-alignment', icon: GitCommitHorizontal },
    { name: 'power-factor', icon: Scaling },
];


function PaymentDetails({ paymentId }: { paymentId: string }) {
    const firestore = useFirestore();
    const { t } = useTranslation('subscription');
    
    const paymentRef = useMemoFirebase(() => 
        firestore ? doc(firestore, 'payments', paymentId) : null, 
    [firestore, paymentId]);
    
    const { data: payment, isLoading } = useDoc(paymentRef);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-4">
                <Loader2 className="animate-spin h-5 w-5 text-muted-foreground" />
                <p className="ml-2 text-sm text-muted-foreground">{t('success.loadingDetails')}</p>
            </div>
        );
    }
    
     if (!payment) {
        return (
             <div className="p-4 text-center text-sm text-muted-foreground">
                {t('success.noDetails')}
            </div>
        );
    }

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

function PaymentSuccessCard({ paymentId }: { paymentId: string }) {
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
                    <PaymentDetails paymentId={paymentId} />
                 </Suspense>
            </CardContent>
        </Card>
    );
}

function PaymentCanceledCard() {
  const { t } = useTranslation('subscription');
  return (
    <Card className="bg-yellow-50 dark:bg-yellow-950/50 border-yellow-200 dark:border-yellow-800 mb-8 max-w-xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-8 w-8 text-yellow-500" />
          <CardTitle className="text-2xl text-yellow-600 dark:text-yellow-400">{t('canceled.title')}</CardTitle>
        </div>
        <CardDescription className="text-yellow-700 dark:text-yellow-300">{t('canceled.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-center text-muted-foreground w-full">{t('canceled.prompt')}</p>
      </CardContent>
      <CardFooter>
          <Button asChild className="w-full">
              <Link href="/subscription">{t('canceled.retryButton')}</Link>
          </Button>
      </CardFooter>
    </Card>
  );
}


function SubscriptionPageContent() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const { t } = useTranslation('subscription');
  const { toast } = useToast();
  const router = useSearchParams();

  const [paymentError, setPaymentError] = useState(false);

  const paymentId = router.get('paymentId');
  const paymentCanceled = router.get('canceled');
  
  const settingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
  const { data: appSettings, isLoading: settingsLoading } = useDoc(settingsRef);

  const isLoading = isUserLoading || isRoleLoading || settingsLoading;
  
  const priceToCharge = (appSettings?.matePlusDiscountPrice > 0 ? appSettings.matePlusDiscountPrice : appSettings?.matePlusPrice) || 9.99;

  const createOrder = async () => {
    if (!user || !user.email) {
        toast({ variant: 'destructive', title: 'Error', description: 'User not logged in or email is missing.' });
        setPaymentError(true);
        return '';
    }
    try {
      // Pass all required, validated data to the backend flow.
      const { orderId, error } = await createPayPalOrder({ 
          price: priceToCharge, 
          email: user.email,
          userId: user.uid
      });
      if (error || !orderId) {
        throw new Error(error || 'Failed to create PayPal order ID.');
      }
      return orderId;
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Checkout Error', description: e.message });
      setPaymentError(true);
      return '';
    }
  };

  const onApprove = (data: any, actions: any) => {
    return actions.order.capture().then((details: any) => {
        const captureId = details.purchase_units[0].payments.captures[0].id;
        window.location.href = `/subscription?paymentId=${captureId}`;
    });
  };

  const onError = (err: any) => {
    console.error("PayPal Checkout onError", err);
    toast({ variant: 'destructive', title: 'Payment Error', description: 'An error occurred during the payment process. Please try again.' });
    setPaymentError(true);
  };
  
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

  const originalPrice = (appSettings?.matePlusDiscountPrice > 0 && appSettings?.matePlusPrice > appSettings.matePlusDiscountPrice) ? appSettings.matePlusPrice : null;
  const subscriptionEndDate = userProfile.subscriptionEndDate ? (userProfile.subscriptionEndDate as Timestamp).toDate() : null;

  return (
    <PayPalScriptProvider options={{ "client-id": process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "", currency: "EUR" }}>
        <div className="container mx-auto px-4 py-8">
            <PageHeader>
                <PageHeaderTitle>
                    <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
                    {t('title')}
                </PageHeaderTitle>
                <PageHeaderDescription>{t('description')}</PageHeaderDescription>
            </PageHeader>
            
            {paymentId && <PaymentSuccessCard paymentId={paymentId} />}
            {(paymentCanceled || paymentError) && <PaymentCanceledCard />}


            {isPremium && !paymentId && !paymentCanceled && !paymentError ? (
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
            ) : !isPremium && !paymentId && !paymentCanceled && !paymentError ? (
                <Card className="max-w-md mx-auto">
                    <CardHeader className="text-center">
                        <CardTitle className="text-3xl font-bold font-headline text-primary">{t('upgrade.planName')}</CardTitle>
                        <CardDescription>{t('upgrade.oneMonthAccess')}</CardDescription>
                        <div className="flex items-baseline justify-center gap-2 pt-4">
                            <span className="text-4xl font-bold">€{priceToCharge.toFixed(2)}</span>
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
                       <PayPalButtons
                        style={{ layout: "vertical", label: "pay" }}
                        createOrder={createOrder}
                        onApprove={onApprove}
                        onError={onError}
                        onCancel={() => (window.location.href = "/subscription?canceled=true")}
                    />
                    </CardFooter>
                </Card>
            ) : null}
        </div>
    </PayPalScriptProvider>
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
