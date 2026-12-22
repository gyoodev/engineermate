'use client';
import { checkoutPost } from '@/lib/auth-fetch';
import { managedTools } from '@/lib/calculator-settings';
import { ToolStatus, useToolAvailability } from '@/components/tool-availability';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Check, Loader2, Sparkles, ShieldCheck, Zap, ArrowRight, CheckCircle2, Crown } from "lucide-react";
import { useAuth, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { useUserRole } from '@/hooks/useUserRole';
import { useMobileApp, usePlayApp } from '@/hooks/use-mobile-app';
import { PlayPassButton } from '@/components/play-pass';
import type { PlayPlan } from '@/components/play-pass';
import { annualMatePlusPrice } from '@/lib/mate-plus-plans';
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
  environment: 'sandbox' | 'live';
}

function SubscriptionPageContent() {
  const ui = useUiText();
  const { enabled, disabled, planFor } = useToolAvailability();
  const activeTools = managedTools.filter(tool => enabled(tool.href));
  const matePlusTools = activeTools.filter(tool => planFor(tool.href) === 'mate+');
  const freeTools = activeTools.filter(tool => planFor(tool.href) === 'free');
  const { user } = useUser();
  const auth = useAuth();
  const { toast } = useToast();
  const firestore = useFirestore();
  const router = useRouter();
  const { isPremium, userProfile, isLoading: isRoleLoading } = useUserRole();
  const { t, isLoading: isTranslationsLoading } = useTranslation('subscription');
  const [isClient, setIsClient] = useState(false);
  const native = useMobileApp();
  const play = usePlayApp();
  const [isCapturing, setIsCapturing] = useState(false);
  const [paypalConfig, setPaypalConfig] = useState<PayPalConfig | null>(null);
  const [paymentError,setPaymentError] = useState('');
  const [configFailed,setConfigFailed] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlayPlan>('monthly');

  useEffect(() => {
    setIsClient(true);
    if (new URLSearchParams(window.location.search).get('plan') === 'yearly')
      setSelectedPlan('yearly');
  }, []);

  const settingsRef = useMemoFirebase(() => (firestore ? doc(firestore, 'public_settings', 'general') : null), [firestore]);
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
              environment: data.environment === 'sandbox' ? 'sandbox' : 'live',
            });
            return;
          }
        }
      } catch (err) {
        console.error("Error loading paypal client id:", err);
      }
      setConfigFailed(true);
    }
    if (!navigator.userAgent.includes('TechMatePlay/')) loadPayPalConfig();
  }, []);

  const regularPrice = typeof settings?.matePlusPrice === 'number' && settings.matePlusPrice > 0
    ? settings.matePlusPrice
    : 9.99;

  const isDiscountActive = !play && Boolean(
    settings?.matePlusDiscountEnabled &&
    typeof settings?.matePlusDiscountPrice === 'number' &&
    settings.matePlusDiscountPrice > 0 &&
    settings.matePlusDiscountPrice < regularPrice
  );

  const price = isDiscountActive ? settings.matePlusDiscountPrice! : regularPrice;
  const annualPrice = annualMatePlusPrice(price);
  const selectedPrice = selectedPlan === 'yearly' ? annualPrice : price;
  const currencySymbol =
    { EUR: "€", USD: "$", BGN: "лв", GBP: "£", CAD: "CA$", AUD: "A$" }[
      paypalConfig?.currency || "EUR"
    ] || paypalConfig?.currency || "€";

  const createOrder = async (uid: string) => {
    setPaymentError('');
    try {
      const res = await checkoutPost(auth, uid, '/api/paypal/create-order', {
        price: selectedPrice,
        plan: selectedPlan,
      });
      const data = await res.json().catch(()=>({}));
      const orderId = data.orderId || data.id;
      if (!res.ok || !orderId) {
        throw new Error(data.error || ui("Failed to initialize PayPal order."));
      }
      return orderId;
    } catch (err: any) {
      setPaymentError(err.message || ui("Unable to start checkout. Please try again."));
      throw err;
    }
  };

  const onApprove = async (uid: string, orderId: string) => {
    setPaymentError('');
    setIsCapturing(true);
    try {
      const res = await checkoutPost(auth, uid, '/api/paypal/capture-order', {orderId});
      const result = await res.json().catch(()=>({}));
      if (!res.ok || !result.success) {
        throw new Error(result.error || ui("Failed to capture payment with PayPal."));
      }

      toast({
        title: t('success.title') || "Subscription Activated!",
        description: t('success.description') || "Welcome to Mate+! You can now use the available premium tools.",
      });

      setTimeout(() => {
        router.push('/mateplus');
        router.refresh();
      }, 800);
    } catch (error: any) {
      console.error("PayPal capture error:", error);
      setPaymentError(error.message || ui("Check your payment status before retrying."));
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
           {ui("Access the engineering calculators, simulations and reporting tools in Mate+.")}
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
              <span className="text-4xl font-bold font-headline">{currencySymbol}0</span>
              <span className="text-xs text-muted-foreground font-medium">{t('freeForever') || '/ forever'}</span>
            </div>

            <ul className="space-y-3 text-xs">
              {[
                t('freeFeatures.f3') || 'Community Forum Read & Post Access',
                t('freeFeatures.f4') || 'Reference Library Standard Charts',
              ].map((text, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            {disabled && <details className="rounded-xl border p-3 text-sm">
              <summary className="cursor-pointer font-medium">{ui("Free tools")} ({freeTools.length})</summary>
              <div className="mt-3 grid max-h-60 gap-2 overflow-auto text-xs">
                {freeTools.map(tool => <Link key={tool.id} prefetch={false} href={tool.href} className="hover:text-primary">{ui(tool.title)}</Link>)}
              </div>
            </details>}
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
                 <Crown className="w-3 h-3 fill-current" /> Mate+ {disabled && `· ${activeTools.length} ${ui("tools")}`}
              </Badge>
            </div>
            <CardTitle className="text-2xl font-bold font-headline flex items-center gap-2">
              {t('fullEngineeringSuite') || 'Full Engineering Suite'}
            </CardTitle>
             <CardDescription className="text-xs">
               {ui("Complete access to AI diagnostics, engineering calculators, simulations and reports.")}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 flex-grow">
            {play ? (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-role-mateplus/40 bg-role-mateplus/10 p-3">
                  <p className="font-semibold">{ui("Monthly pass")}</p>
                  <p className="mt-1 text-muted-foreground">{ui("One month · No automatic renewal")}</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="font-semibold">{ui("Yearly pass")}</p>
                  <p className="mt-1 text-muted-foreground">{ui("12 months · No automatic renewal")}</p>
                </div>
              </div>
            ) : <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-headline text-role-mateplus">{currencySymbol}{selectedPrice}</span>
              {selectedPlan === 'monthly' && isDiscountActive && (
                <span className="text-lg text-muted-foreground line-through decoration-destructive/50">
                  {currencySymbol}{regularPrice}
                </span>
              )}
              <span className="text-xs text-muted-foreground font-medium">
                {selectedPlan === 'yearly' ? ui("for 12 months") : t('perMonth') || '/ month'}
              </span>
              {selectedPlan === 'monthly' && isDiscountActive && (
                <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold ml-1">
                  {ui("PROMO")}
                </Badge>
              )}
            </div>}

             <div className="rounded-2xl border border-role-mateplus/20 bg-role-mateplus/5 p-4">
               <div className="flex items-center gap-2 text-sm font-semibold text-role-mateplus">
                 <CheckCircle2 className="h-4 w-4" /> {ui("Included engineering tools")}
               </div>
               <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  {disabled && `${ui("Free tools")}: ${freeTools.length} · ${ui("Mate+ exclusive tools")}: ${matePlusTools.length}`}
               </p>
             </div>
          </CardContent>

          <CardFooter className="pt-0">
            <div className="w-full min-w-0">
              {!play && <div className="grid grid-cols-2 gap-2 mb-3">
                <Button
                  type="button"
                  size="sm"
                  variant={selectedPlan === 'monthly' ? 'default' : 'outline'}
                  onClick={() => setSelectedPlan('monthly')}
                  className="text-xs"
                >
                  {ui("Monthly pass")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={selectedPlan === 'yearly' ? 'default' : 'outline'}
                  onClick={() => setSelectedPlan('yearly')}
                  className="text-xs"
                >
                  {ui("Yearly pass")}
                </Button>
              </div>}
              {user && !play && <div className="flex items-center justify-between border-t pt-4 mb-3 text-sm font-semibold">
                <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-400"/>{ui("Secure checkout")}</span>
                <span>{currencySymbol}{selectedPrice.toFixed(2)}</span>
              </div>}
              {isCapturing ? (
                <div className="flex flex-col items-center justify-center py-4 gap-2 text-muted-foreground">
                  <Loader2 className="h-7 w-7 animate-spin text-role-mateplus" />
                  <p className="text-xs font-semibold">{t('capturingPayment') || 'Capturing payment & activating plan...'}</p>
                </div>
              ) : !user ? (
                <Button asChild size="lg" className="w-full bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold shadow-lg">
                  <Link href="/login?next=subscription">{t('loginToSubscribe') || 'Log In to Subscribe'}</Link>
                </Button>
               ) : play ? (
                 <div className="grid gap-2">
                   <PlayPassButton plan="monthly" />
                   <PlayPassButton plan="yearly" />
                 </div>
               ) : configFailed ? (
                <p role="alert" className="text-sm text-amber-200">{ui("PayPal is currently unavailable. Please try again later.")}</p>
              ) : native ? (
                <div className="space-y-3">
                  <Button asChild size="lg" className="w-full">
                    <a href={`/subscription?browser=checkout&plan=${selectedPlan}`} target="_blank" rel="noopener noreferrer">
                      PayPal ↗
                    </a>
                  </Button>
                  <p className="text-sm text-muted-foreground">{ui("Continue in your browser with the same TechMate account.")}</p>
                </div>
              ) : !paypalConfig ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="animate-spin h-6 w-6 text-role-mateplus" />
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-lg [color-scheme:light]">
                <PayPalScriptProvider
                  key={`${paypalConfig.environment}:${paypalConfig.clientId}:${paypalConfig.currency}`}
                  options={{ clientId: paypalConfig.clientId, currency: paypalConfig.currency, intent: "capture" }}
                >
                  <PayPalButtons
                    key={`${user.uid}:${selectedPlan}:${selectedPrice}`}
                    createOrder={()=>createOrder(user.uid)}
                    onApprove={data=>onApprove(user.uid,data.orderID)}
                    onError={(err: any) => {
                      console.error("PayPal checkout error:", err);
                      setPaymentError(previous=>previous || ui("PayPal could not complete checkout. Check payment status before retrying."));
                    }}
                    onCancel={() => {
                      toast({
                        title: t('canceled.title') || "Payment Cancelled",
                        description: t('canceled.description') || "You cancelled the PayPal checkout.",
                      });
                    }}
                    style={{ layout: "vertical", borderRadius: 12, color: "gold", label: "pay", height: 48 }}
                  />
                </PayPalScriptProvider>
                </div>
              )}
              {paymentError && <p role="alert" className="mt-3 rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-200">{ui(paymentError)}</p>}
            </div>
          </CardFooter>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="text-center">
          <Badge variant="outline" className="border-role-mateplus/30 text-role-mateplus">{ui("Mate+ Professional Toolkit")}</Badge>
          <h2 className="mt-3 text-2xl font-bold font-headline">{ui("Mate+ exclusive tools")}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
            {ui("Your subscription also includes all free tools.")}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {!disabled && <ToolStatus />}
          {matePlusTools.map(({ id, title, detail, href }, index) => (
            <Card key={id} className="glass-card border-border/70">
              <CardContent className="flex gap-3 p-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-role-mateplus/10 text-xs font-bold text-role-mateplus">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-sm font-semibold"><Link href={href} prefetch={false} className="hover:text-primary">{ui(title)}</Link></h3>
                  {detail && <p className="mt-1 text-xs leading-5 text-muted-foreground">{ui(detail)}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      {!play && <div className="max-w-3xl mx-auto pt-8 space-y-4">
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
              {t('faq.a1') || 'After PayPal confirms payment, you can access the available Mate+ tools immediately.'}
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
      </div>}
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
