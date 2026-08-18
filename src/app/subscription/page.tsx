'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Loader2, Crown, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useUserRole } from '@/hooks/useUserRole';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function SubscriptionPageContent() {
  const { t, isLoading: isTranslationsLoading } = useTranslation('subscription');
  const { user } = useUser();
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const [isClient, setIsClient] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const settingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
  const { data: settings, isLoading: isLoadingSettings } = useDoc(settingsRef);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const price = settings?.matePlusDiscountPrice > 0 
    ? settings.matePlusDiscountPrice 
    : (settings?.matePlusPrice || 10.00);

  const createOrder = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to subscribe.",
        variant: "destructive"
      });
      throw new Error("User not logged in");
    }

    try {
      const response = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          price: price,
          email: user.email,
          userId: user.uid,
        }),
      });

      const order = await response.json();

      if (order.id) {
        return order.id;
      } else {
        toast({
          title: "Error",
          description: order.error || "Failed to create order.",
          variant: "destructive"
        });
        throw new Error(order.error || "Failed to create order.");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to initialize PayPal order.",
        variant: "destructive"
      });
      throw error;
    }
  };

  const onApprove = async (data: any, actions: any) => {
    setIsCapturing(true);
    toast({
      title: "Processing Payment...",
      description: "Capturing payment and activating your Mate+ subscription.",
    });
    
    try {
      const response = await fetch('/api/paypal/capture-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: data.orderID,
          userId: user?.uid,
        }),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || "Failed to capture payment with PayPal.");
      }

      toast({
        title: "Subscription Active!",
        description: "Welcome to Mate+! Your subscription is now active.",
      });

      setTimeout(() => {
        router.push('/mateplus');
        router.refresh();
      }, 1000);
    } catch (error: any) {
      console.error("PayPal capture error:", error);
      toast({
        title: "Activation Issue",
        description: error.message || "Payment completed but activation encountered a problem. Please contact support.",
        variant: "destructive",
      });
    } finally {
      setIsCapturing(false);
    }
  };

  if (!isClient || isLoadingSettings || isTranslationsLoading || isRoleLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  const defaultFeatures = [
    'Access to Predictive Maintenance',
    'Unlimited Barcode & Part Recognition',
    'Advanced Vibration Analysis',
    'Shaft Alignment Tools',
    'Priority Support',
  ];

  const isDiscounted = settings?.matePlusDiscountPrice > 0;
  const features = t('features');
  const featuresList = Array.isArray(features) ? (features as string[]) : defaultFeatures;

  const formattedExpiry = userProfile?.subscriptionEndDate
    ? new Date(
        userProfile.subscriptionEndDate.seconds
          ? userProfile.subscriptionEndDate.seconds * 1000
          : userProfile.subscriptionEndDate
      ).toLocaleDateString()
    : null;

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Crown className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
          {t('title') || 'Mate+ Subscription'}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description') || 'Upgrade to unlock premium engineering tools and features.'}</PageHeaderDescription>
      </PageHeader>
      
      {isPremium && (
        <div className="max-w-md mx-auto mt-6 mb-2">
          <Card className="border-emerald-500/40 bg-emerald-500/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
                Active Mate+ Subscription
              </CardTitle>
              <CardDescription>
                {formattedExpiry ? `Your subscription is active until ${formattedExpiry}.` : 'Your subscription is currently active.'}
              </CardDescription>
            </CardHeader>
            <CardFooter className="pt-0">
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/mateplus" className="flex items-center justify-center gap-2">
                  Access Mate+ Hub <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

      <div className="max-w-md mx-auto mt-6">
        <Card className="border-primary shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-4 py-1 rounded-bl-lg text-sm font-medium">
            {isDiscounted ? t('discountBadge') || 'Special Offer' : t('mostPopularBadge') || 'Most Popular'}
          </div>
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Crown className="w-6 h-6 text-role-mateplus" />
              Mate+ Plan
            </CardTitle>
            <CardDescription>{t('planDescription') || 'Get full access to all advanced tools'}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">€{price}</span>
              {isDiscounted && (
                <span className="text-xl text-muted-foreground line-through decoration-destructive/50">
                  €{settings?.matePlusPrice}
                </span>
              )}
              <span className="text-muted-foreground font-medium">/ month</span>
            </div>

            <ul className="space-y-3 text-sm">
              {featuresList.map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <div className="w-full">
              {isCapturing ? (
                <div className="flex flex-col items-center justify-center py-6 gap-2 text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm font-medium">Activating your Mate+ plan...</p>
                </div>
              ) : (
                <PayPalScriptProvider options={{ clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "test", currency: "EUR" }}>
                  <PayPalButtons
                    createOrder={createOrder}
                    onApprove={onApprove}
                    onError={(err) => {
                      console.error("PayPal checkout error:", err);
                      toast({
                        title: "Payment Error",
                        description: "An error occurred with PayPal. Please try again.",
                        variant: "destructive",
                      });
                    }}
                    onCancel={() => {
                      toast({
                        title: "Payment Cancelled",
                        description: "You cancelled the PayPal checkout.",
                      });
                    }}
                    style={{ layout: "vertical", shape: "rect", color: "blue" }}
                  />
                </PayPalScriptProvider>
              )}
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    }>
      <SubscriptionPageContent />
    </Suspense>
  );
}
