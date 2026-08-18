'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useDoc, useMemoFirebase, useUser } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle, Bell, Settings, Shield, DollarSign, Save } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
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
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettingsPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation('admin');
  const [loading, setLoading] = useState(false);

  const userProfileRef = useMemoFirebase(() => (user && firestore ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isAdmin = userProfile?.roleId === 'admin';
  const isLoadingPermissions = isUserLoading || isProfileLoading;

  const settingsRef = useMemoFirebase(() => (firestore ? doc(firestore, 'app_settings', 'general') : null), [firestore]);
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
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset(settings as SettingsFormValues);
    }
  }, [settings, form]);

  const onSubmit = async (values: SettingsFormValues) => {
    if (!firestore || !isAdmin || !settingsRef) return;
    setLoading(true);

    try {
      await setDoc(settingsRef, values, { merge: true });
      toast({ title: t('settings.toast.successTitle') || 'Settings Saved', description: t('settings.toast.successDescription') || 'Platform configuration updated.' });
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
    <Card className="glass-card card-top-accent">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" /> {t('settings.title') || 'Platform & System Settings'}
        </CardTitle>
        <CardDescription className="text-xs">
          {t('settings.description') || 'Configure site metadata, subscription pricing, maintenance banners, and announcements.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* General Metadata */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                {t('settings.general.title') || 'General Metadata'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

            {/* Pricing & Monetization */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                {t('settings.payments.title') || 'Monetization & Plan Pricing'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="matePlusPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Mate+ Monthly Price ($ USD)</FormLabel>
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
                      <FormLabel className="text-xs">Discounted Promo Price ($ USD)</FormLabel>
                      <FormControl><Input type="number" step="0.01" {...field} className="h-9 text-xs" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <Separator />

            {/* Maintenance & Banners */}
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

            <Button type="submit" disabled={loading} className="w-full sm:w-auto font-semibold text-xs h-9 gap-1.5 shadow-sm">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {t('settings.saveChanges') || 'Save System Configuration'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
