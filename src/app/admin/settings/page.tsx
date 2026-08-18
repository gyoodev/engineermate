'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useDoc, useMemoFirebase, useUser } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  AlertTriangle,
  Bell,
  Settings,
  Shield,
  CreditCard,
  Save,
  Eye,
  EyeOff,
  Globe,
  Sparkles,
  CheckCircle2,
  DollarSign
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';

const settingsSchema = z.object({
  siteName: z.string().min(1, "Site name is required"),
  description: z.string(),
  metaTags: z.string(),
  siteAuthor: z.string(),
  adminEmail: z.string().email("Invalid email address"),
  maintenanceMode: z.boolean(),
  showNotification: z.boolean(),
  notificationMessage: z.string(),
  matePlusPrice: z.coerce.number().min(0).optional(),
  matePlusDiscountPrice: z.coerce.number().min(0).optional(),
  // PayPal Gateway Details
  paypalEmail: z.string().email("Invalid email address").or(z.literal('')).optional(),
  paypalClientId: z.string().optional(),
  paypalClientSecret: z.string().optional(),
  paypalEnvironment: z.enum(['live', 'sandbox']).default('live'),
  paypalCurrency: z.string().default('EUR'),
  paypalWebhookId: z.string().optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettingsPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation('admin');
  const [loading, setLoading] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isAdmin = userProfile?.roleId === 'admin';
  const isLoadingPermissions = isUserLoading || isProfileLoading;

  const settingsRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'app_settings', 'general') : null),
    [firestore]
  );
  const { data: settings, isLoading: isLoadingSettings } = useDoc(settingsRef);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      siteName: 'EngineerMate',
      description: '',
      metaTags: '',
      siteAuthor: '',
      adminEmail: '',
      maintenanceMode: false,
      showNotification: false,
      notificationMessage: '',
      matePlusPrice: 9.99,
      matePlusDiscountPrice: 0,
      paypalEmail: '',
      paypalClientId: '',
      paypalClientSecret: '',
      paypalEnvironment: 'live',
      paypalCurrency: 'EUR',
      paypalWebhookId: '',
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        siteName: settings.siteName || 'EngineerMate',
        description: settings.description || '',
        metaTags: settings.metaTags || '',
        siteAuthor: settings.siteAuthor || '',
        adminEmail: settings.adminEmail || '',
        maintenanceMode: !!settings.maintenanceMode,
        showNotification: !!settings.showNotification,
        notificationMessage: settings.notificationMessage || '',
        matePlusPrice: typeof settings.matePlusPrice === 'number' ? settings.matePlusPrice : 9.99,
        matePlusDiscountPrice: typeof settings.matePlusDiscountPrice === 'number' ? settings.matePlusDiscountPrice : 0,
        paypalEmail: settings.paypalEmail || '',
        paypalClientId: settings.paypalClientId || '',
        paypalClientSecret: settings.paypalClientSecret || '',
        paypalEnvironment: settings.paypalEnvironment || 'live',
        paypalCurrency: settings.paypalCurrency || 'EUR',
        paypalWebhookId: settings.paypalWebhookId || '',
      });
    }
  }, [settings, form]);

  const onSubmit = async (values: SettingsFormValues) => {
    if (!firestore || !isAdmin || !settingsRef) return;
    setLoading(true);

    try {
      await setDoc(settingsRef, values, { merge: true });
      toast({
        title: t('settings.toast.successTitle') || 'Settings Saved',
        description: t('settings.toast.successDescription') || 'Platform and PayPal configuration updated successfully.',
      });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (isLoadingPermissions || isLoadingSettings) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Card className="w-full max-w-lg text-center mx-auto glass-card">
        <CardHeader>
          <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
            <Shield className="h-12 w-12 text-destructive" />
          </div>
          <CardTitle className="pt-4 text-xl">Access Denied</CardTitle>
          <CardDescription>You need administrator permissions to view system settings.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="glass-card card-top-accent w-full min-w-0 max-w-full">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" /> {t('settings.title') || 'Platform & Gateway Settings'}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('settings.description') || 'Configure site metadata, subscription monetization, PayPal payment gateway, and banners.'}
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit text-xs gap-1 py-1">
            <Sparkles className="w-3.5 h-3.5 text-primary" /> Auto-Synchronized
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* 1. General Metadata */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                {t('settings.general.title') || 'General Metadata'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField
                  control={form.control}
                  name="siteName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">{t('settings.general.siteName') || 'Site Title'}</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-xs" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="adminEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">{t('settings.general.adminEmail') || 'Admin Support Email'}</FormLabel>
                      <FormControl><Input type="email" {...field} className="h-9 text-xs" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">{t('settings.general.siteDescription') || 'Meta Description'}</FormLabel>
                    <FormControl><Textarea rows={2} {...field} className="text-xs" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            {/* 2. PayPal Gateway Configuration (NEW) */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-primary" /> {t('settings.paypal.title') || 'PayPal Payment Gateway'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t('settings.paypal.description') || 'Configure PayPal business account credentials and live gateway settings.'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border glass-panel space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* PayPal Business Email */}
                  <FormField
                    control={form.control}
                    name="paypalEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalEmail') || 'PayPal Business Email'}</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder={t('settings.paypal.paypalEmailPlaceholder') || 'e.g., payments@yourbusiness.com'}
                            {...field}
                            className="h-9 text-xs"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Gateway Environment */}
                  <FormField
                    control={form.control}
                    name="paypalEnvironment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalEnvironment') || 'Gateway Environment'}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder="Select environment" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="live" className="text-xs">
                              🟢 {t('settings.paypal.paypalEnvironmentLive') || 'Live (Production)'}
                            </SelectItem>
                            <SelectItem value="sandbox" className="text-xs">
                              🟡 {t('settings.paypal.paypalEnvironmentSandbox') || 'Sandbox (Testing)'}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* PayPal Client ID */}
                  <FormField
                    control={form.control}
                    name="paypalClientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalClientId') || 'PayPal Client ID'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('settings.paypal.paypalClientIdPlaceholder') || 'Paste PayPal REST App Client ID'}
                            {...field}
                            className="h-9 text-xs font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* PayPal Client Secret */}
                  <FormField
                    control={form.control}
                    name="paypalClientSecret"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs flex items-center justify-between">
                          <span>{t('settings.paypal.paypalClientSecret') || 'PayPal Secret Key'}</span>
                          <button
                            type="button"
                            onClick={() => setShowSecret(!showSecret)}
                            className="text-[11px] text-primary hover:underline flex items-center gap-1 font-normal"
                          >
                            {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            {showSecret ? 'Hide' : 'Show'}
                          </button>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type={showSecret ? 'text' : 'password'}
                            placeholder={t('settings.paypal.paypalClientSecretPlaceholder') || 'Paste PayPal REST App Secret Key'}
                            {...field}
                            className="h-9 text-xs font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Transaction Currency */}
                  <FormField
                    control={form.control}
                    name="paypalCurrency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalCurrency') || 'Transaction Currency'}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder="Select currency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="EUR" className="text-xs">EUR (€) - Euro</SelectItem>
                            <SelectItem value="USD" className="text-xs">USD ($) - US Dollar</SelectItem>
                            <SelectItem value="BGN" className="text-xs">BGN (лв) - Bulgarian Lev</SelectItem>
                            <SelectItem value="GBP" className="text-xs">GBP (£) - British Pound</SelectItem>
                            <SelectItem value="CAD" className="text-xs">CAD ($) - Canadian Dollar</SelectItem>
                            <SelectItem value="AUD" className="text-xs">AUD ($) - Australian Dollar</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Webhook ID (Optional) */}
                  <FormField
                    control={form.control}
                    name="paypalWebhookId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalWebhookId') || 'PayPal Webhook ID (Optional)'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('settings.paypal.paypalWebhookIdPlaceholder') || 'e.g., 4LH837190V...'}
                            {...field}
                            className="h-9 text-xs font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* 3. Pricing & Monetization */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                {t('settings.payments.title') || 'Plan Pricing'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField
                  control={form.control}
                  name="matePlusPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">{t('settings.payments.matePlusPrice') || 'Mate+ Monthly Price'}</FormLabel>
                      <FormControl><Input type="number" step="0.01" {...field} className="h-9 text-xs" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="matePlusDiscountPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">{t('settings.payments.matePlusDiscountPrice') || 'Discounted Promo Price (0 to disable)'}</FormLabel>
                      <FormControl><Input type="number" step="0.01" {...field} className="h-9 text-xs" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <Separator />

            {/* 4. Maintenance & Banners */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                {t('settings.banners.title') || 'System Banners & Notifications'}
              </h3>
              <FormField
                control={form.control}
                name="maintenanceMode"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-xl border p-3.5 glass-panel">
                    <div className="space-y-0.5 pr-2">
                      <FormLabel className="text-xs sm:text-sm font-semibold flex items-center">
                        <AlertTriangle className="mr-2 h-4 w-4 text-amber-500" />
                        {t('settings.banners.maintenanceMode') || 'Maintenance Mode'}
                      </FormLabel>
                      <p className="text-[11px] text-muted-foreground">
                        {t('settings.banners.maintenanceModeDesc') || 'Display maintenance warning banner across all pages.'}
                      </p>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="showNotification"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-xl border p-3.5 glass-panel">
                    <div className="space-y-0.5 pr-2">
                      <FormLabel className="text-xs sm:text-sm font-semibold flex items-center">
                        <Bell className="mr-2 h-4 w-4 text-primary" />
                        {t('settings.notification.showNotification') || 'Site Announcement'}
                      </FormLabel>
                      <p className="text-[11px] text-muted-foreground">
                        {t('settings.notification.showNotificationDesc') || 'Broadcast sticky announcement banner at top of site.'}
                      </p>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notificationMessage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">{t('settings.notification.notificationMessage') || 'Announcement Text'}</FormLabel>
                    <FormControl><Textarea placeholder="e.g. New Hydraulic Simulator Pro tool is now live!" rows={2} {...field} className="text-xs" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full sm:w-auto font-semibold text-xs h-10 px-6 gap-2 shadow-md">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {t('settings.saveChanges') || 'Save System Configuration'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
