
'use client';

import { useState, useEffect } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { useUser, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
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
import { PayPalScriptProvider, PayPalButtons, usePayPalScriptReducer } from '@paypal/react-paypal-js';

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

const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "AUv1jsLuw7oWJ8n8LYvU8qZ6m4-p_mSJEsDsnfDDX3TFVA3UusKZIkE-2QTPyZ0x1hpTCR3w7AaMXGOb";
const YEARLY_BUTTON_ID = "RACE4HLMMN522";


const PayPalYearlyButton = () => {
    const [{ isPending }] = usePayPalScriptReducer();

    return (
        <>
            {isPending ? <div className="flex justify-center"><Loader2 className="animate-spin" /></div> :
                <PayPalButtons
                    hostedButtonId={YEARLY_BUTTON_ID}
                    style={{ layout: "vertical", color: "blue", shape: "rect", label: "paypal" }}
                    createOrder={(data, actions) => {
                        return actions.order.create({
                            purchase_units: [{
                                amount: {
                                    value: '59.99',
                                    currency_code: 'EUR'
                                }
                            }]
                        });
                    }}
                    onApprove={(data, actions) => {
                        return actions.order!.capture().then((details) => {
                            console.log('Payment successful', details);
                        });
                    }}
                />
            }
        </>
    );
};

const MonthlyPayPalButton = () => {
  return (
    <div>
      <style>{`.pp-9H96S3J98U2RC{text-align:center;border:none;border-radius:0.25rem;min-width:11.625rem;padding:0 2rem;height:2.625rem;font-weight:bold;background-color:#FFD140;color:#000000;font-family:"Helvetica Neue",Arial,sans-serif;font-size:1rem;line-height:1.25rem;cursor:pointer;}`}</style>
      <form action="https://www.paypal.com/ncp/payment/9H96S3J98U2RC" method="post" target="_blank" style={{display: 'inline-grid', justifyItems: 'center', alignContent: 'start', gap: '0.5rem'}}>
        <input className="pp-9H96S3J98U2RC" type="submit" value="Pay Now" />
        <img src="https://www.paypalobjects.com/images/Debit_Credit_APM.svg" alt="cards" />
        <section style={{fontSize: '0.75rem'}}> Powered by <img src="https://www.paypalobjects.com/paypal-ui/logos/svg/paypal-wordmark-color.svg" alt="paypal" style={{height: '0.875rem', verticalAlign: 'middle'}} /></section>
      </form>
    </div>
  )
}

export default function SubscriptionPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { t } = useTranslation('subscription');
  const { toast } = useToast();
  const [isCanceling, setIsCanceling] = useState(false);
  const [currentTab, setCurrentTab] = useState('yearly');
  
  const userSubscriptionQuery = useMemoFirebase(() => (user && firestore) ? query(collection(firestore, 'subscriptions'), where('userId', '==', user.uid)) : null, [user, firestore]);
  const { data: subscriptions, isLoading: isSubscriptionLoading } = useCollection(userSubscriptionQuery);
  const activeSubscription = subscriptions?.find(sub => sub.status === 'active');

  const isLoading = isUserLoading || isSubscriptionLoading;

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
            <Tabs defaultValue="yearly" value={currentTab} onValueChange={setCurrentTab} className="max-w-md mx-auto">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="monthly">{t('upgrade.monthlyTab')}</TabsTrigger>
                    <TabsTrigger value="yearly">{t('upgrade.yearlyTab')}</TabsTrigger>
                </TabsList>
                <TabsContent value="monthly">
                    <Card>
                        <CardHeader className="text-center">
                            <CardTitle className="text-3xl font-bold font-headline">{t('upgrade.planName')}</CardTitle>
                            <CardDescription>{t('upgrade.planDescription')}</CardDescription>
                            <p className="text-4xl font-bold py-4">€5.99<span className="text-base font-normal text-muted-foreground">/month</span></p>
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
                            <MonthlyPayPalButton />
                        </CardFooter>
                    </Card>
                </TabsContent>
                <TabsContent value="yearly">
                    <Card>
                        <CardHeader className="text-center">
                            <CardTitle className="text-3xl font-bold font-headline">{t('upgrade.planName')}</CardTitle>
                            <CardDescription>{t('upgrade.yearlyPlanDescription')}</CardDescription>
                             <div className="flex items-center justify-center gap-4 py-4">
                                <p className="text-4xl font-bold">€59.99<span className="text-base font-normal text-muted-foreground">/year</span></p>
                                <p className="text-xl font-medium text-muted-foreground line-through">€71.88</p>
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
                                    <XCircle className="h-5 w-5 text-muted-foreground/50" />
                                    <span>{t('features.adFree')}</span>
                                </li>
                            </ul>
                        </CardContent>
                        <CardFooter className="flex-col items-center gap-4 pt-6">
                            <PayPalScriptProvider options={{ clientId: PAYPAL_CLIENT_ID, components: "buttons", currency: "EUR" }}>
                                <PayPalYearlyButton />
                           </PayPalScriptProvider>
                        </CardFooter>
                    </Card>
                </TabsContent>
            </Tabs>
        )}
    </div>
  );
}
