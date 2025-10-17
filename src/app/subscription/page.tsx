
'use client';

import { useState, useEffect, useRef } from 'react';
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

const PAYPAL_CLIENT_ID = "BAAS_0VWHm4WLTs3PoHtuCDAfHCWrowMXnGsc2P0u0QO8m1KUhpw78ViY1I-yRhnKCLVzh1fBT9Do088_U";

const MONTHLY_BUTTON_ID = "9H96S3J98U2RC";
const YEARLY_BUTTON_ID = "RACE4HLMMN522";

function PayPalMonthlyButton() {
    useEffect(() => {
        const script = document.createElement('script');
        script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&components=hosted-buttons&disable-funding=venmo&currency=EUR`;
        script.crossOrigin = "anonymous";
        script.async = true;

        script.onload = () => {
            if (window.paypal) {
                const container = document.getElementById(`paypal-container-${MONTHLY_BUTTON_ID}`);
                if (container) {
                    container.innerHTML = '';
                }
                window.paypal.HostedButtons({
                    hostedButtonId: MONTHLY_BUTTON_ID,
                }).render(`#paypal-container-${MONTHLY_BUTTON_ID}`);
            }
        };

        document.body.appendChild(script);

        return () => {
            // Clean up the script and the container if the component unmounts
            const container = document.getElementById(`paypal-container-${MONTHLY_BUTTON_ID}`);
            if (container) {
                container.innerHTML = "";
            }
        };
    }, []);

    return <div id={`paypal-container-${MONTHLY_BUTTON_ID}`}></div>;
}

function PayPalYearlyButton() {
    useEffect(() => {
        const existingScript = document.querySelector(`script[src*="client-id=${PAYPAL_CLIENT_ID}"]`);

        const renderButton = () => {
            if (window.paypal && typeof window.paypal.HostedButtons === 'function') {
                const container = document.getElementById(`paypal-container-${YEARLY_BUTTON_ID}`);
                if (container) {
                    container.innerHTML = '';
                }
                window.paypal.HostedButtons({
                    hostedButtonId: YEARLY_BUTTON_ID,
                }).render(`#paypal-container-${YEARLY_BUTTON_ID}`);
            }
        };

        if (existingScript) {
            if (window.paypal) {
                renderButton();
            } else {
                existingScript.addEventListener('load', renderButton);
            }
        } else {
            const script = document.createElement('script');
            script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&components=hosted-buttons&disable-funding=venmo&currency=EUR`;
            script.crossOrigin = 'anonymous';
            script.async = true;
            script.onload = renderButton;
            document.body.appendChild(script);

            return () => {
                document.body.removeChild(script);
            };
        }

        return () => {
            const container = document.getElementById(`paypal-container-${YEARLY_BUTTON_ID}`);
            if (container) {
                container.innerHTML = "";
            }
        };
    }, []);

    return <div id={`paypal-container-${YEARLY_BUTTON_ID}`}></div>;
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
                            <PayPalMonthlyButton />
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
                           <PayPalYearlyButton />
                        </CardFooter>
                    </Card>
                </TabsContent>
            </Tabs>
        )}
    </div>
  );
}

    