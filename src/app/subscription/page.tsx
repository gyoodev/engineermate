'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import {
  Loader2,
  Crown,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Zap,
  Check,
  X,
  Lock,
  Shield,
  HelpCircle,
  Clock,
  Star
} from 'lucide-react';
import { useTranslation } from "@/hooks/use-translation";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { useUserRole } from '@/hooks/useUserRole';
import { doc, updateDoc, setDoc, Timestamp } from 'firebase/firestore';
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
  const [paypalConfig, setPaypalConfig] = useState<{ clientId: string; currency: string } | null>(null);

  const settingsRef = useMemoFirebase(() => (firestore ? doc(firestore, 'app_settings', 'general') : null), [firestore]);
  const { data: settings, isLoading: isLoadingSettings } = useDoc(settingsRef);

  useEffect(() => {
    setIsClient(true);
    fetch('/api/paypal/config')
      .then((res) => res.json())
      .then((data) => {
        setPaypalConfig({
          clientId: data.clientId || process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || 'sb',
          currency: data.currency || 'EUR',
        });
      })
      .catch(() => {
        setPaypalConfig({
          clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || 'sb',
          currency: 'EUR',
        });
      });
  }, []);

  const price = (settings?.matePlusDiscountPrice && settings.matePlusDiscountPrice > 0)
    ? settings.matePlusDiscountPrice
    : (settings?.matePlusPrice || 9.99);

  const isDiscounted = (settings?.matePlusDiscountPrice && settings.matePlusDiscountPrice > 0 && settings.matePlusDiscountPrice < (settings?.matePlusPrice || 9.99)) ? true : false;

  const createOrder = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in or create an account to activate your subscription.",
        variant: "destructive",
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

      if (response.ok && order.id) {
        return order.id;
      } else {
        const errMsg = order.error || "Failed to initialize PayPal order.";
        toast({
          title: "PayPal Gateway Notice",
          description: errMsg,
          variant: "destructive",
        });
        throw new Error(errMsg);
      }
    } catch (error: any) {
      console.error("PayPal createOrder error:", error);
      throw error;
    }
  };

  const onApprove = async (data: any, actions: any) => {
    setIsCapturing(true);
    toast({
      title: "Processing Payment...",
      description: "Capturing PayPal order and activating your Mate+ subscription.",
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

      // Instant client-side state activation & payment recording
      if (user?.uid && firestore) {
        const nextMonthDate = new Date();
        nextMonthDate.setMonth(nextMonthDate.getMonth() + 1);

        try {
          // 1. Activate Mate+ on user profile document
          await updateDoc(doc(firestore, 'users', user.uid), {
            roleId: 'mate+',
            isMatePlus: true,
            subscriptionStatus: 'active',
            subscriptionEndDate: Timestamp.fromDate(nextMonthDate),
          });

          // 2. Record payment in client payments collection
          const captureId = result.captureId || data.orderID;
          await setDoc(
            doc(firestore, 'payments', captureId),
            {
              id: captureId,
              orderId: data.orderID,
              userId: user.uid,
              email: user.email || '',
              amount: Math.round(Number(price || 9.99) * 100),
              currency: 'eur',
              status: 'succeeded',
              gateway: 'paypal',
              createdDate: Timestamp.fromDate(new Date()),
            },
            { merge: true }
          );
        } catch (clientSyncErr) {
          console.log('[Client Sync Note]:', clientSyncErr);
        }
      }

      toast({
        title: "Subscription Activated!",
        description: "Welcome to Mate+! You now have full access to all professional tools.",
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
          <Crown className="w-3.5 h-3.5 fill-current" /> Simple, Transparent Pricing
        </Badge>
        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold font-headline tracking-tight text-foreground">
          Elevate Your Engineering Workflow
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          Gain unrestricted access to all 12 AI-powered diagnostics, physical simulation solvers, priority peer reviews, and audit-ready report generation.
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
                    Mate+ Plan Active
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {formattedExpiry
                      ? `Your subscription access is valid until ${formattedExpiry}.`
                      : 'You have full lifetime administrative/premium access.'}
                  </CardDescription>
                </div>
              </div>
              <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs">
                <Link href="/mateplus">Open Mate+ Hub <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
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
                Free Community Tier
              </Badge>
            </div>
            <CardTitle className="text-2xl font-bold font-headline">Standard Workbench</CardTitle>
            <CardDescription className="text-xs">
              Essential baseline calculators for electrical technicians and students.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 flex-grow">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold font-headline">€0</span>
              <span className="text-xs text-muted-foreground font-medium">/ forever</span>
            </div>

            <ul className="space-y-3 text-xs">
              {[
                { text: 'Standard Ohm\'s Law & DC Power Calculators', ok: true },
                { text: 'Basic 3-Phase AC Power & FLA Estimator', ok: true },
                { text: 'Community Forum Read & Post Access', ok: true },
                { text: 'Reference Library Standard Charts', ok: true },
                { text: 'AI Engineering Diagnostics Co-Pilot', ok: false },
                { text: 'Hydraulic Flow & Pressure Drop Simulator', ok: false },
                { text: 'Predictive Machinery Failure Telemetry', ok: false },
                { text: 'CAD & Visual Part Recognition (AI Vision)', ok: false },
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
              Included by Default
            </Button>
          </CardFooter>
        </Card>

        {/* Mate+ Pro Card */}
        <Card className="glass-card card-top-accent border-role-mateplus shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 bg-role-mateplus text-white px-3 py-1 rounded-bl-xl text-[11px] font-bold uppercase tracking-wider shadow-sm">
            {isDiscounted ? 'Special Promotion' : 'Professional Choice'}
          </div>

          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-role-mateplus text-white text-xs font-semibold gap-1">
                <Crown className="w-3 h-3 fill-current" /> Mate+ Pro
              </Badge>
            </div>
            <CardTitle className="text-2xl font-bold font-headline flex items-center gap-2">
              Full Engineering Suite
            </CardTitle>
            <CardDescription className="text-xs">
              Complete access to all 12 AI tools, dynamic solvers, and priority support.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 flex-grow">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-headline text-role-mateplus">€{price}</span>
              {isDiscounted && (
                <span className="text-lg text-muted-foreground line-through decoration-destructive/50">
                  €{settings?.matePlusPrice}
                </span>
              )}
              <span className="text-xs text-muted-foreground font-medium">/ month</span>
            </div>

            <ul className="space-y-3 text-xs">
              {[
                'AI Engineering Diagnostics Co-Pilot (Motors, Pumps, Gearboxes)',
                'Hydraulic & Pipe Flow Dynamics Darcy-Weisbach Simulator',
                'ISO 10816 Vibration Severity & FFT Alarm Analyzer',
                'AI Visual Component & Part Recognition',
                'Precision Shaft Alignment & Shimming Matrix Solver',
                'ISO 281 L10h Bearing Rating Lifespan Modeling',
                'Priority Community Q&A with Verified Engineer Badge',
                'Audit-Ready Printable / PDF SOP Engineering Reports',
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
                  <p className="text-xs font-semibold">Capturing payment & activating plan...</p>
                </div>
              ) : !user ? (
                <Button asChild size="lg" className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-lg">
                  <Link href="/login">Log In to Subscribe</Link>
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
                        title: "Payment Cancelled",
                        description: "You cancelled the PayPal checkout.",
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
          <h2 className="text-2xl font-bold font-headline">Frequently Asked Questions</h2>
          <p className="text-xs text-muted-foreground">Everything you need to know about the Mate+ subscription.</p>
        </div>

        <Accordion type="single" collapsible className="w-full space-y-2">
          <AccordionItem value="item-1" className="glass-card px-4 rounded-xl border">
            <AccordionTrigger className="text-sm font-semibold hover:no-underline">
              How does the automatic Mate+ plan activation work?
            </AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              Upon successful payment through PayPal, our server captures the transaction atomically and upgrades your account with the Mate+ role immediately. You can access all 12 premium solvers without delay.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-2" className="glass-card px-4 rounded-xl border">
            <AccordionTrigger className="text-sm font-semibold hover:no-underline">
              Can I cancel my subscription at any time?
            </AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              Yes, you can manage or cancel your subscription at any time directly through your PayPal dashboard or user account settings. You will retain full access until the end of your billing cycle.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-3" className="glass-card px-4 rounded-xl border">
            <AccordionTrigger className="text-sm font-semibold hover:no-underline">
              Are the physical simulation formulas compliant with engineering standards?
            </AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground leading-relaxed">
              Yes, all Mate+ engineering tools adhere strictly to ISO 10816 (Vibration Severity), ISO 281 (Bearing Life), IEC 60364 & NEC (Cable Sizing), and standard Darcy-Weisbach / Swamee-Jain fluid flow formulations.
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
