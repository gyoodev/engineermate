'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Check, Loader2, Sparkles, ShieldCheck, Zap, ArrowRight, CheckCircle2, Crown, X } from "lucide-react";
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';
import { useUserRole } from '@/hooks/useUserRole';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface PayPalConfig {
  clientId: string;
  currency: string;
}

function SubscriptionPageContent() {
  const { user } = useUser();
  const { toast } = useToast();
  const firestore = useFirestore();
  const router = useRouter();
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const { t, isLoading: isTranslationsLoading } = useTranslation('subscription');
  const [isClient, setIsClient] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [paypalConfig, setPaypalConfig] = useState<PayPalConfig | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const settingsRef = useMemoFirebase(() => (firestore ? doc(firestore, 'app_settings', 'general') : null), [firestore]);
  const { data: settings, isLoading: isLoadingSettings } = useDoc(settingsRef);

  useEffect(() => {
    async function loadPayPalConfig() {
      try {
        const res = await fetch('/api/paypal/config');
        if (res.ok) {
          const data = await res.json();
          if (data.clientId) {
            setPaypalConfig({
              clientId: data.clientId,
              currency: data.currency || 'EUR',
            });
          }
        }
      } catch (err) {
        console.error("Error loading paypal client id:", err);
      }
    }
    loadPayPalConfig();
  }, []);

  const regularPrice = typeof settings?.matePlusPrice === 'number' && settings.matePlusPrice > 0
    ? settings.matePlusPrice
    : 9.99;

  const isDiscountActive = Boolean(
    settings?.matePlusDiscountEnabled &&
    typeof settings?.matePlusDiscountPrice === 'number' &&
    settings.matePlusDiscountPrice > 0 &&
    settings.matePlusDiscountPrice < regularPrice
  );

  const price = isDiscountActive ? settings.matePlusDiscountPrice! : regularPrice;

  const createOrder = async () => {
    try {
      if (!user) {
        toast({
          title: t('notLoggedIn.title') || "Please Sign In",
          description: t('notLoggedIn.description') || "You must be signed in to purchase a subscription.",
          variant: "destructive",
        });
        router.push('/login');
        throw new Error("User not logged in");
      }

      const res = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, price }),
      });

      const data = await res.json();
      const orderId = data.orderId || data.id;
      if (!res.ok || !orderId) {
        throw new Error(data.error || 'Failed to initialize PayPal order.');
      }
      return orderId;
    } catch (err: any) {
      toast({
        title: "PayPal Gateway Notice",
        description: err.message || "Failed to start checkout. Please verify gateway settings in Admin Panel.",
        variant: "destructive",
      });
      throw err;
    }
  };

  const onApprove = async (data: any) => {
    setIsCapturing(true);
    try {
      const res = await fetch('/api/paypal/capture-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: data.orderID,
          userId: user?.uid,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to capture payment with PayPal.');
      }

      // Execute immediate client-side Firestore synchronization
      if (user && firestore) {
        try {
          const { setDoc, updateDoc, serverTimestamp, Timestamp } = await import('firebase/firestore');
          const userDocRef = doc(firestore, 'users', user.uid);
          const paymentId = data.orderID || `paypal_${Date.now()}`;
          const paymentDocRef = doc(firestore, 'payments', paymentId);
          const now = new Date();
          const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

          await updateDoc(userDocRef, {
            roleId: 'mate+',
            isMatePlus: true,
            subscriptionStatus: 'active',
            subscriptionStartDate: Timestamp.fromDate(now),
            subscriptionEndDate: Timestamp.fromDate(thirtyDaysLater),
            updatedAt: serverTimestamp(),
          }).catch(async () => {
            await setDoc(userDocRef, {
              roleId: 'mate+',
              isMatePlus: true,
              subscriptionStatus: 'active',
              subscriptionStartDate: Timestamp.fromDate(now),
              subscriptionEndDate: Timestamp.fromDate(thirtyDaysLater),
              updatedAt: serverTimestamp(),
            }, { merge: true });
          });

          await setDoc(paymentDocRef, {
            userId: user.uid,
            amount: Number(price) * 100,
            currency: 'EUR',
            status: 'succeeded',
            plan: 'mate+',
            createdDate: Timestamp.fromDate(now),
            paymentMethod: 'paypal',
            orderId: data.orderID,
          }, { merge: true });
        } catch (dbSyncErr) {
          console.warn("Client Firestore direct sync notice:", dbSyncErr);
        }
      }

      toast({
        title: t('success.title') || "Subscription Activated!",
        description: t('success.description') || "Welcome to Mate+! You now have full access to all 12 premium solvers and tools.",
      });

      setTimeout(() => {
        router.push('/mateplus');
        router.refresh();
      }, 800);
    } catch (error: any) {
      console.error("PayPal capture error:", error);
      toast({
        title: "Activation Notice",
        description: error.message || "Payment completed. Please refresh the page to view your active Mate+ status.",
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

  const formattedExpiry = userProfile?.subscriptionEndDate
    ? new Date(
        userProfile.subscriptionEndDate.seconds
          ? userProfile.subscriptionEndDate.seconds * 1000
          : userProfile.subscriptionEndDate
      ).toLocaleDateString()
    : null;

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-8 sm:space-y-12">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4 pt-2">
        <Badge className="bg-role-mateplus text-white font-semibold text-xs px-3 py-1 shadow-md gap-1.5 mb-1">
          <Crown className="w-3.5 h-3.5 fill-current" /> {t('headerBadge') || 'Simple, Transparent Pricing'}
        </Badge>
        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold font-headline tracking-tight text-foreground">
          {t('headerTitle') || 'Elevate Your Engineering Workflow'}
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          {t('headerDesc') || 'Gain unrestricted access to all 12 AI-powered diagnostics, physical simulation solvers, priority peer reviews, and audit-ready report generation.'}
        </p>
      </div>

      {/* Active Subscription Status Callout */}
      {isPremium && (
        <div className="max-w-2xl mx-auto">
          <Card className="glass-card border-emerald-500/50 bg-emerald-500/5 shadow-md">
            <CardHeader className="pb-3 flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                    {t('planActiveTitle') || 'Mate+ Plan Active'}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {formattedExpiry
                      ? (t('planActiveValid', { date: formattedExpiry }) || `Your subscription access is valid until ${formattedExpiry}.`)
                      : (t('planActiveLifetime') || 'You have full lifetime administrative/premium access.')}
                  </CardDescription>
                </div>
              </div>
              <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs">
                <Link href="/mateplus">{t('openMatePlusBtn') || 'Open Mate+ Hub'} <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
              </Button>
            </CardHeader>
          </Card>
        </div>
      )}

      {/* Pricing Comparison Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch">
        {/* Free Plan Card */}
        <Card className="glass-card flex flex-col justify-between border-border/80">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-center mb-1">
              <Badge variant="secondary" className="text-xs font-semibold">
                {t('freeTierBadge') || 'Free Community Tier'}
              </Badge>
            </div>
            <CardTitle className="text-2xl font-bold font-headline">{t('freeTierTitle') || 'Standard Workbench'}</CardTitle>
            <CardDescription className="text-xs">
              {t('freeTierDesc') || 'Essential baseline calculators for electrical technicians and students.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 flex-grow">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold font-headline">€0</span>
              <span className="text-xs text-muted-foreground font-medium">{t('freeForever') || '/ forever'}</span>
            </div>

            <ul className="space-y-3 text-xs">
              {[
                { text: t('freeFeatures.f1') || 'Standard Ohm\'s Law & DC Power Calculators', ok: true },
                { text: t('freeFeatures.f2') || 'Basic 3-Phase AC Power & FLA Estimator', ok: true },
                { text: t('freeFeatures.f3') || 'Community Forum Read & Post Access', ok: true },
                { text: t('freeFeatures.f4') || 'Reference Library Standard Charts', ok: true },
                { text: t('freeFeatures.f5') || 'AI Engineering Diagnostics Co-Pilot', ok: false },
                { text: t('freeFeatures.f6') || 'Hydraulic Flow & Pressure Drop Simulator', ok: false },
                { text: t('freeFeatures.f7') || 'Predictive Machinery Failure Telemetry', ok: false },
                { text: t('freeFeatures.f8') || 'CAD & Visual Part Recognition (AI Vision)', ok: false },
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  {item.ok ? (
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  ) : (
                    <X className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
                  )}
                  <span className={item.ok ? 'text-foreground/90' : 'text-muted-foreground/60'}>
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="outline" className="w-full text-xs font-medium" disabled>
              {t('includedByDefault') || 'Included by Default'}
            </Button>
          </CardFooter>
        </Card>

        {/* Mate+ Pro Card */}
        <Card className="glass-card card-top-accent border-role-mateplus shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 bg-role-mateplus text-white px-3 py-1 rounded-bl-xl text-[11px] font-bold uppercase tracking-wider shadow-sm">
            {isDiscountActive ? (t('specialPromotion') || 'Special Promotion') : (t('professionalChoice') || 'Professional Choice')}
          </div>

          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-role-mateplus text-white text-xs font-semibold gap-1">
                <Crown className="w-3 h-3 fill-current" /> {t('proTierBadge') || 'Mate+ Pro'}
              </Badge>
            </div>
            <CardTitle className="text-2xl font-bold font-headline flex items-center gap-2">
              {t('fullEngineeringSuite') || 'Full Engineering Suite'}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('fullSuiteDesc') || 'Complete access to all 12 AI tools, dynamic solvers, and priority support.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 flex-grow">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-headline text-role-mateplus">€{price}</span>
              {isDiscountActive && (
                <span className="text-lg text-muted-foreground line-through decoration-destructive/50">
                  €{regularPrice}
                </span>
              )}
              <span className="text-xs text-muted-foreground font-medium">{t('perMonth') || '/ month'}</span>
              {isDiscountActive && (
                <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold ml-1">
                  PROMO
                </Badge>
              )}
            </div>

            <ul className="space-y-3 text-xs">
              {[
                t('proFeatures.p1') || 'AI Engineering Diagnostics Co-Pilot (Motors, Pumps, Gearboxes)',
                t('proFeatures.p2') || 'Hydraulic & Pipe Flow Dynamics Darcy-Weisbach Simulator',
                t('proFeatures.p3') || 'ISO 10816 Vibration Severity & FFT Alarm Analyzer',
                t('proFeatures.p4') || 'AI Visual Component & Part Recognition',
                t('proFeatures.p5') || 'Precision Shaft Alignment & Shimming Matrix Solver',
                t('proFeatures.p6') || 'ISO 281 L10h Bearing Rating Lifespan Modeling',
                t('proFeatures.p7') || 'Priority Community Q&A with Verified Engineer Badge',
                t('proFeatures.p8') || 'Audit-Ready Printable / PDF SOP Engineering Reports',
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-role-mateplus flex-shrink-0" />
                  <span className="font-medium text-foreground">{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>

          <CardFooter className="pt-0">
            <div className="w-full">
              {isCapturing ? (
                <div className="flex flex-col items-center justify-center py-4 gap-2 text-muted-foreground">
                  <Loader2 className="h-7 w-7 animate-spin text-role-mateplus" />
                  <p className="text-xs font-semibold">{t('capturingPayment') || 'Capturing payment & activating plan...'}</p>
                </div>
              ) : !user ? (
                <Button asChild size="lg" className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-lg">
                  <Link href="/login">{t('loginToSubscribe') || 'Log In to Subscribe'}</Link>
                </Button>
              ) : !paypalConfig ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="animate-spin h-6 w-6 text-role-mateplus" />
                </div>
              ) : (
                <PayPalScriptProvider options={{ clientId: paypalConfig.clientId, currency: paypalConfig.currency || "EUR", intent: "capture" }}>
                  <PayPalButtons
                    createOrder={createOrder}
                    onApprove={onApprove}
                    onError={(err: any) => {
                      console.error("PayPal checkout error:", err);
                      const rawMsg = err?.message || String(err || '');
                      if (!rawMsg.includes('PayPal Gateway Notice') && !rawMsg.includes('User not logged in')) {
                        toast({
                          title: "Payment Error",
                          description: rawMsg || "PayPal could not process this payment. Please ensure your Client ID and Secret in Admin Settings are valid.",
                          variant: "destructive",
                        });
                      }
                    }}
                    onCancel={() => {
                      toast({
                        title: t('canceled.title') || "Payment Cancelled",
                        description: t('canceled.description') || "You cancelled the PayPal checkout.",
                      });
                    }}
                    style={{ layout: "vertical", shape: "rect", color: "gold", height: 44 }}
                  />
                </PayPalScriptProvider>
              )}
            </div>
          </CardFooter>
        </Card>
      </div>

      {/* Frequently Asked Questions */}
      <div className="max-w-3xl mx-auto pt-8 space-y-4">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold font-headline">{t('faqTitle') || 'Frequently Asked Questions'}</h2>
          <p className="text-xs text-muted-foreground">{t('faqSubtitle') || 'Everything you need to know about the Mate+ subscription.'}</p>
        </div>

        <Accordion type="single" collapsible className="w-full space-y-2">
          <AccordionItem value="item-1" className="glass-card px-4 rounded-xl border">
            <AccordionTrigger className="text-sm font-semibold hover:no-underline">
              {t('faq.q1') || 'How does the automatic Mate+ plan activation work?'}
            </AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {t('faq.a1') || 'Upon successful payment through PayPal, our server captures the transaction atomically and upgrades your account with the Mate+ role immediately. You can access all 12 premium solvers without delay.'}
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-2" className="glass-card px-4 rounded-xl border">
            <AccordionTrigger className="text-sm font-semibold hover:no-underline">
              {t('faq.q2') || 'Can I cancel my subscription at any time?'}
            </AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {t('faq.a2') || 'Yes, you can manage or cancel your subscription at any time directly through your PayPal dashboard or user account settings. You will retain full access until the end of your billing cycle.'}
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-3" className="glass-card px-4 rounded-xl border">
            <AccordionTrigger className="text-sm font-semibold hover:no-underline">
              {t('faq.q3') || 'Are the physical simulation formulas compliant with engineering standards?'}
            </AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              {t('faq.a3') || 'Yes, all Mate+ engineering tools adhere strictly to ISO 10816 (Vibration Severity), ISO 281 (Bearing Life), IEC 60364 & NEC (Cable Sizing), and standard Darcy-Weisbach / Swamee-Jain fluid flow formulations.'}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
          <Loader2 className="animate-spin h-10 w-10 text-primary" />
        </div>
      }
    >
      <SubscriptionPageContent />
    </Suspense>
  );
}
