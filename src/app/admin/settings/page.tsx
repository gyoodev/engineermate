'use client';
import { authFetch } from '@/lib/auth-fetch';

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
  DollarSign,
  Mail,
  Send,
  Check,
  Server,
  Lock,
  Tag,
  UploadCloud,
  HardDrive,
  ExternalLink,
  FolderUp,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';

const settingsSchema = z.object({
  // General platform settings
  siteName: z.string().min(1, 'Site name is required'),
  description: z.string(),
  metaTags: z.string(),
  siteAuthor: z.string(),
  adminEmail: z.string().email('Invalid email address'),
  maintenanceMode: z.boolean(),
  showNotification: z.boolean(),
  notificationMessage: z.string(),
  matePlusPrice: z.coerce.number().min(0).default(9.99),
  matePlusDiscountEnabled: z.boolean().default(false),
  matePlusDiscountPrice: z.coerce.number().min(0).optional(),
  // PayPal Gateway Details
  paypalEmail: z.string().email('Invalid email address').or(z.literal('')).optional(),
  paypalClientId: z.string().optional(),
  paypalClientSecret: z.string().optional(),
  paypalEnvironment: z.enum(['live', 'sandbox']).default('live'),
  paypalCurrency: z.string().default('EUR'),
  paypalWebhookId: z.string().optional(),
  // Mailer / SMTP Configuration
  smtpEnabled: z.boolean().default(false),
  smtpHost: z.string().optional(),
  smtpPort: z.coerce.number().min(1).max(65535).default(587),
  smtpSecure: z.boolean().default(false),
  smtpUser: z.string().optional(),
  smtpPass: z.string().optional(),
  smtpSenderName: z.string().default('EngineerMate Support'),
  smtpSenderEmail: z.string().email('Invalid email address').or(z.literal('')).optional(),
  // Gofile.io File Upload Service
  gofileEnabled: z.boolean().default(false),
  gofileApiToken: z.string().optional(),
  gofileFolderId: z.string().optional(),
  gofileServer: z.string().default('auto'),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettingsPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { t, lang } = useTranslation('admin');
  const bg=lang==='bg';
  const [testingPayPal,setTestingPayPal]=useState(false);
  const [paypalResult,setPaypalResult]=useState<{ok:boolean;message:string}>();

  const [loading, setLoading] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [showGofileToken, setShowGofileToken] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [isTestingGofile, setIsTestingGofile] = useState(false);
  const [gofileTestResult, setGofileTestResult] = useState<{ success: boolean; message: string; data?: any; latency?: string } | null>(null);

  const settingsRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'app_settings', 'general') : null),
    [firestore]
  );
  const { data: settings, isLoading: isLoadingSettings } = useDoc(settingsRef);

  const currentUserRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: currentUserProfile, isLoading: isProfileLoading } = useDoc(currentUserRef);
  const isLoadingPermissions = isUserLoading || isProfileLoading;
  const isAdmin = currentUserProfile?.roleId === 'admin' || currentUserProfile?.role === 'admin';
  useEffect(()=>{
    if(isAdmin && !isLoadingSettings && location.hash){
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  },[isAdmin,isLoadingSettings]);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema) as any,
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
      matePlusDiscountEnabled: false,
      matePlusDiscountPrice: 0,
      paypalEmail: '',
      paypalClientId: '',
      paypalClientSecret: '',
      paypalEnvironment: 'live',
      paypalCurrency: 'EUR',
      paypalWebhookId: '',
      smtpEnabled: false,
      smtpHost: '',
      smtpPort: 587,
      smtpSecure: false,
      smtpUser: '',
      smtpPass: '',
      smtpSenderName: 'EngineerMate Support',
      smtpSenderEmail: '',
      gofileEnabled: false,
      gofileApiToken: '',
      gofileFolderId: '807ac514-9af1-4118-8909-19af5759115c',
      gofileServer: 'auto',
    },
  });

  const isInitialResetRef = React.useRef(false);

  useEffect(() => {
    if (settings && !isInitialResetRef.current) {
      isInitialResetRef.current = true;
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
        matePlusDiscountEnabled: Boolean(settings.matePlusDiscountEnabled),
        matePlusDiscountPrice: typeof settings.matePlusDiscountPrice === 'number' ? settings.matePlusDiscountPrice : 0,
        paypalEmail: settings.paypalEmail || '',
        paypalClientId: settings.paypalClientId || '',
        paypalClientSecret: settings.paypalClientSecret || '',
        paypalEnvironment: settings.paypalEnvironment || 'live',
        paypalCurrency: settings.paypalCurrency || 'EUR',
        paypalWebhookId: settings.paypalWebhookId || '',
        smtpEnabled: !!settings.smtpEnabled,
        smtpHost: settings.smtpHost || '',
        smtpPort: typeof settings.smtpPort === 'number' ? settings.smtpPort : 587,
        smtpSecure: !!settings.smtpSecure,
        smtpUser: settings.smtpUser || '',
        smtpPass: settings.smtpPass || '',
        smtpSenderName: settings.smtpSenderName || 'EngineerMate Support',
        smtpSenderEmail: settings.smtpSenderEmail || '',
        gofileEnabled: !!settings.gofileEnabled,
        gofileApiToken: settings.gofileApiToken || '',
        gofileFolderId: settings.gofileFolderId || '807ac514-9af1-4118-8909-19af5759115c',
        gofileServer: settings.gofileServer || 'auto',
      });

      if (settings.adminEmail && !testEmailAddress) {
        setTestEmailAddress(settings.adminEmail);
      }
    }
  }, [settings, form, testEmailAddress]);

  async function checkPayPal(){
      const messages:Record<string,string>={
        firebase:bg?'Firebase не успя да провери сесията. Проверете проекта и правата на Firebase Admin.':'Firebase session verification failed. Check project and Admin permissions.',
        project:bg?'Browser и server използват различни Firebase проекти.':'The browser and server use different Firebase projects.',
        auth:bg?'Firebase Auth не може да валидира server token-а.':'Firebase Auth cannot validate the server token.',
        session:bg?'Сесията е изтекла. Излезте и влезте отново.':'The Firebase session is expired. Sign in again.',
        firestore:bg?'Firebase Admin няма достъп до Firestore или admin профила.':'Firebase Admin cannot access Firestore or the admin profile.',
      admin:bg?'Влезте отново с администраторски права.':'Sign in again as an administrator.',
      missing:bg?'Запазете Client ID, Secret и среда.':'Save Client ID, secret and environment first.',
      gateway:bg?'Неуспешна връзка с PayPal. Проверете ключовете и избраната среда.':'PayPal authentication failed. Check the credentials and environment.',
      limit:bg?'Опитайте отново след минута.':'Try again in a minute.',
    };
    setTestingPayPal(true);
    setPaypalResult(undefined);
    try{
      const currentValues = form.getValues();
      const response=await authFetch('/api/admin/test-paypal',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({configOverride:{
          clientId: currentValues.paypalClientId?.trim(),
          clientSecret: currentValues.paypalClientSecret?.trim(),
          environment: currentValues.paypalEnvironment,
          currency: currentValues.paypalCurrency,
        }}),
      });
      const result=await response.json();
      if(response.ok && result.success)setPaypalResult({ok:true,message:`PayPal · ${result.environment} — ${bg?'успешна връзка':'connected'}`});
      else setPaypalResult({ok:false,message:messages[result.code] || messages.gateway});
    }catch{
      setPaypalResult({ok:false,message:bg?'Проверката е недостъпна.':'Connection test unavailable.'});
    }finally{setTestingPayPal(false)}
  }

  const onSubmit = async (values: SettingsFormValues) => {
    if (!firestore || !isAdmin || !settingsRef) return;
    setLoading(true);

    try {
      const sanitizedValues = {
        ...values,
        matePlusPrice: typeof values.matePlusPrice === 'number' && values.matePlusPrice >= 0 ? values.matePlusPrice : 9.99,
        matePlusDiscountEnabled: Boolean(values.matePlusDiscountEnabled),
        matePlusDiscountPrice: values.matePlusDiscountEnabled && typeof values.matePlusDiscountPrice === 'number' && values.matePlusDiscountPrice > 0
          ? values.matePlusDiscountPrice
          : 0,
      };
      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(firestore);
      batch.set(settingsRef, sanitizedValues, { merge: true });
      const fields = ['siteName','maintenanceMode','showNotification','notificationMessage','matePlusPrice','matePlusDiscountEnabled','matePlusDiscountPrice'];
      batch.set(doc(firestore,'public_settings','general'),Object.fromEntries(
        Object.entries(sanitizedValues).filter(([key,value]) => fields.includes(key) && value !== undefined)));
      await batch.commit();
      form.reset(sanitizedValues);
      setPaypalResult(undefined);
      toast({
        title: t('settings.toast.successTitle') || 'Settings Saved',
        description: t('settings.toast.successDescription') || 'Platform, PayPal, Mailer, and File Upload configuration updated successfully.',
      });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleTestGofile = async () => {
    const currentValues = form.getValues();
    setIsTestingGofile(true);
    setGofileTestResult(null);

    try {
      const res = await authFetch('/api/admin/test-gofile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          configOverride: {
            gofileEnabled: Boolean(currentValues.gofileEnabled),
            gofileApiToken: (currentValues.gofileApiToken || '').trim(),
            gofileFolderId: (currentValues.gofileFolderId || '').trim(),
            gofileServer: (currentValues.gofileServer || 'auto').trim(),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setGofileTestResult({
          success: false,
          message: data.error || 'Failed to connect or upload test file to Gofile.io',
        });
      } else {
        setGofileTestResult({
          success: true,
          message: data.message || `Connected to server ${data.server} (${data.latency})`,
          data: data.data,
          latency: data.latency,
        });
      }
    } catch (err: any) {
      setGofileTestResult({
        success: false,
        message: err.message || 'Network error communicating with Gofile test endpoint.',
      });
    } finally {
      setIsTestingGofile(false);
    }
  };

  const handleTestSmtp = async () => {
    const currentValues = form.getValues();
    if (!currentValues.smtpHost || !currentValues.smtpUser || !currentValues.smtpPass) {
      toast({
        variant: 'destructive',
        title: t('settings.smtp.missingCredsTitle') || 'Missing SMTP Credentials',
        description: t('settings.smtp.missingCredsDesc') || 'Please fill in Host, Username, and Password before testing.',
      });
      return;
    }

    setIsTestingSmtp(true);
    setSmtpTestResult(null);

    try {
      const res = await authFetch('/api/admin/test-smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testEmail: (testEmailAddress || currentValues.adminEmail || currentValues.smtpUser || '').trim(),
          configOverride: {
            smtpHost: (currentValues.smtpHost || '').trim(),
            smtpPort: Number(currentValues.smtpPort) || 587,
            smtpSecure: Boolean(currentValues.smtpSecure),
            smtpUser: (currentValues.smtpUser || '').trim(),
            smtpPass: (currentValues.smtpPass || '').trim(),
            smtpSenderName: (currentValues.smtpSenderName || '').trim(),
            smtpSenderEmail: (currentValues.smtpSenderEmail || '').trim(),
          },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSmtpTestResult({ success: true, message: data.message });
        toast({
          title: t('settings.smtp.testSuccessTitle') || 'SMTP Connection Verified',
          description: data.message,
        });
      } else {
        setSmtpTestResult({ success: false, message: data.error || 'Connection failed.' });
        toast({
          variant: 'destructive',
          title: t('settings.smtp.testFailedTitle') || 'SMTP Test Failed',
          description: data.error || 'Could not connect to SMTP server.',
        });
      }
    } catch (err: any) {
      setSmtpTestResult({ success: false, message: err.message || 'Network error.' });
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err.message || 'Failed to trigger test email.',
      });
    } finally {
      setIsTestingSmtp(false);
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
    <Card className="adm-settings glass-card w-full min-w-0 max-w-full">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" /> {t('settings.title') || 'Platform & Gateway Settings'}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('settings.description') || 'Configure site metadata, subscription monetization, SMTP mailer, PayPal gateway, and banners.'}
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit text-xs gap-1 py-1">
            <Sparkles className="w-3.5 h-3.5 text-primary" /> {form.formState.isDirty ? (bg?'Незапазени промени':'Unsaved changes') : (bg?'Настройки':'Configuration')}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <nav className="adm-jump" aria-label={bg?'Настройки':'Settings'}>
          <a href="#general"><Globe/>{bg?'Общи':'General'}</a>
          <a href="#smtp"><Mail/>SMTP</a>
          <a href="#uploads"><UploadCloud/>{bg?'Файлове':'Uploads'}</a>
          <a href="#paypal"><CreditCard/>PayPal</a>
          <a href="#pricing"><Tag/>{bg?'Цени':'Pricing'}</a>
          <a href="#banners"><Bell/>{bg?'Известия':'Banners'}</a>
        </nav>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* 1. General Metadata */}
            <div id="general" className="space-y-3">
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

            {/* 2. Mailer & Outgoing SMTP Configuration (NEW) */}
            <div id="smtp" className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-primary" /> {t('settings.smtp.title') || 'Mailer & SMTP Settings'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t('settings.smtp.description') || 'Configure outgoing SMTP mail server to automatically email responses to contact inquiries.'}
                  </p>
                </div>
                <FormField
                  control={form.control}
                  name="smtpEnabled"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormLabel className="text-xs font-semibold">
                        {field.value ? (
                          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                            SMTP Active
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground text-[10px]">
                            SMTP Disabled
                          </Badge>
                        )}
                      </FormLabel>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="p-4 rounded-xl border glass-panel space-y-4">
                {/* Presets Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <span className="text-[11px] font-semibold text-muted-foreground">Quick Provider Presets:</span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        form.setValue('smtpHost', 'smtp.gmail.com');
                        form.setValue('smtpPort', 587);
                        form.setValue('smtpSecure', false);
                      }}
                      className="h-6 text-[10px] px-2.5"
                    >
                      Gmail (Port 587)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        form.setValue('smtpHost', 'smtp.office365.com');
                        form.setValue('smtpPort', 587);
                        form.setValue('smtpSecure', false);
                      }}
                      className="h-6 text-[10px] px-2.5"
                    >
                      Outlook / 365
                    </Button>
                  </div>
                </div>

                {/* Google App Password Guidance Tip */}
                {(form.watch('smtpHost')?.toLowerCase().includes('gmail') || form.watch('smtpUser')?.toLowerCase().includes('@gmail')) && (
                  <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/30 text-xs space-y-1 text-sky-800 dark:text-sky-200">
                    <div className="font-semibold flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                      <Shield className="w-3.5 h-3.5" /> Gmail / Google Workspace Setup Instructions
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      Google does not accept regular Google account passwords for SMTP. You must generate a <strong>16-character App Password</strong>:
                    </p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-muted-foreground">
                      <li>Enable <strong>2-Step Verification</strong> on your Google Account.</li>
                      <li>
                        Visit{' '}
                        <a
                          href="https://myaccount.google.com/apppasswords"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
                        >
                          myaccount.google.com/apppasswords ↗
                        </a>
                      </li>
                      <li>Create an app named <strong>EngineerMate</strong> and copy the 16-character code.</li>
                      <li>Paste the 16-character code directly into the <strong>SMTP Password</strong> field below.</li>
                    </ol>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* SMTP Host */}
                  <FormField
                    control={form.control}
                    name="smtpHost"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel className="text-xs">{t('settings.smtp.host') || 'SMTP Host'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., smtp.gmail.com, mail.engineermate.com"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* SMTP Port */}
                  <FormField
                    control={form.control}
                    name="smtpPort"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.smtp.port') || 'Port'}</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="587"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* SMTP Username */}
                  <FormField
                    control={form.control}
                    name="smtpUser"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.smtp.username') || 'SMTP Username / Email'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="support@engineermate.com"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* SMTP Password */}
                  <FormField
                    control={form.control}
                    name="smtpPass"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs">{t('settings.smtp.password') || 'SMTP Password / App Password'}</FormLabel>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-5 px-1 text-[10px] text-muted-foreground"
                            onClick={() => setShowSmtpPass(!showSmtpPass)}
                          >
                            {showSmtpPass ? <EyeOff className="w-3 h-3 mr-1" /> : <Eye className="w-3 h-3 mr-1" />}
                            {showSmtpPass ? 'Hide' : 'Show'}
                          </Button>
                        </div>
                        <FormControl>
                          <Input
                            type={showSmtpPass ? 'text' : 'password'}
                            placeholder="••••••••••••••••"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Sender Display Name */}
                  <FormField
                    control={form.control}
                    name="smtpSenderName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.smtp.senderName') || 'From Name'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="EngineerMate Support"
                            className="h-9 text-xs"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Sender Email */}
                  <FormField
                    control={form.control}
                    name="smtpSenderEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.smtp.senderEmail') || 'From Email (Reply-To)'}</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="support@engineermate.com"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* SSL / Secure Toggle */}
                  <FormField
                    control={form.control}
                    name="smtpSecure"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-2.5 bg-card/60 mt-auto h-9">
                        <div className="space-y-0.5">
                          <FormLabel className="text-xs font-semibold cursor-pointer">
                            {t('settings.smtp.secureSsl') || 'SSL (Port 465)'}
                          </FormLabel>
                        </div>
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                {/* Test Connection Card */}
                <div className="pt-3 border-t border-border/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Server className="w-3.5 h-3.5 text-primary" /> {t('settings.smtp.testSectionTitle') || 'Test SMTP Server Handshake'}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {t('settings.smtp.testSectionDesc') || 'Send a verification email to test credentials and network delivery.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Input
                        type="email"
                        placeholder="test-recipient@example.com"
                        value={testEmailAddress}
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                        className="h-8 text-xs w-48 font-mono bg-card"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleTestSmtp}
                        disabled={isTestingSmtp}
                        className="h-8 text-xs font-semibold gap-1.5 flex-shrink-0"
                      >
                        {isTestingSmtp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 text-primary" />}
                        {isTestingSmtp ? (t('settings.smtp.testing') || 'Verifying...') : (t('settings.smtp.sendTest') || 'Send Test Email')}
                      </Button>
                    </div>
                  </div>

                  {smtpTestResult && (
                    <div
                      className={`mt-2.5 p-2.5 rounded-lg text-xs flex items-start gap-2 border ${
                        smtpTestResult.success
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                          : 'bg-destructive/10 border-destructive/30 text-destructive'
                      }`}
                    >
                      {smtpTestResult.success ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-0.5">
                        <p className="font-semibold">{smtpTestResult.success ? 'SMTP Connection Succeeded' : 'SMTP Error'}</p>
                        <p className="text-[11px] leading-tight font-mono">{smtpTestResult.message}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* 3. File Upload Service (Gofile.io API) */}
            <div id="uploads" className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-primary" /> {t('settings.gofile.title') || 'File Upload Service (Gofile.io API)'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {bg?'Само за прикачени файлове в общността. Библиотеката използва хостинга на приложението.':'Community attachments only. Reference documents use application storage.'}
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] font-mono gap-1 border-primary/30 text-primary">
                  <Globe className="w-3 h-3" /> Gofile.io API
                </Badge>
              </div>

              <div className="p-4 rounded-xl border glass-panel space-y-4">
                {/* Enable Service Toggle */}
                <FormField
                  control={form.control}
                  name="gofileEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 bg-card/60">
                      <div className="space-y-0.5 pr-2">
                        <FormLabel className="text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer">
                          <HardDrive className="h-4 w-4 text-primary" />
                          {t('settings.gofile.enableService') || 'Enable Gofile.io Uploads'}
                        </FormLabel>
                        <FormDescription className="text-[11px]">
                          {t('settings.gofile.enableServiceDesc') || 'Allow users and administrators to upload technical files and attachments via Gofile API.'}
                        </FormDescription>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Gofile API Token */}
                  <FormField
                    control={form.control}
                    name="gofileApiToken"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs flex items-center gap-1">
                            <Lock className="w-3 h-3 text-muted-foreground" />
                            {t('settings.gofile.apiToken') || 'Gofile Account API Token'}
                          </FormLabel>
                          <div className="flex items-center gap-2">
                            <a
                              href="https://gofile.io/myProfile"
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
                            >
                              Get Token <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-5 px-1 text-[10px] text-muted-foreground"
                              onClick={() => setShowGofileToken(!showGofileToken)}
                            >
                              {showGofileToken ? <EyeOff className="w-3 h-3 mr-1" /> : <Eye className="w-3 h-3 mr-1" />}
                              {showGofileToken ? 'Hide' : 'Show'}
                            </Button>
                          </div>
                        </div>
                        <FormControl>
                          <Input
                            type={showGofileToken ? 'text' : 'password'}
                            placeholder="Paste your Gofile account API token"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-[10px]">
                          {t('settings.gofile.apiTokenHelp') || 'Optional for guest uploads. Adding your token keeps files in your account.'}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Destination Folder ID */}
                  <FormField
                    control={form.control}
                    name="gofileFolderId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs flex items-center gap-1">
                          <FolderUp className="w-3 h-3 text-muted-foreground" />
                          {t('settings.gofile.folderId') || 'Destination Folder ID / Link'}
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="807ac514-9af1-4118-8909-19af5759115c"
                            className="h-9 text-xs font-mono"
                            {...field}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              const cleaned = val
                                .replace(/^https?:\/\/(www\.)?gofile\.io\/(d|contents|f)\//i, '')
                                .replace(/^(\/d\/|\/contents\/|\/f\/)/i, '')
                                .replace(/\/+$/, '')
                                .trim();
                              if (cleaned !== val) {
                                form.setValue('gofileFolderId', cleaned);
                              }
                              field.onBlur();
                            }}
                          />
                        </FormControl>
                        <FormDescription className="text-[10px]">
                          {t('settings.gofile.folderIdHelp') || 'Folder UUID or link. Note: Gofile requires your Account API Token to target specific folders.'}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Upload Server Preference */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <FormField
                    control={form.control}
                    name="gofileServer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.gofile.server') || 'Preferred Upload Server / Region'}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || 'auto'}>
                          <FormControl>
                            <SelectTrigger className="h-9 text-xs font-mono">
                              <SelectValue placeholder="Select region" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="text-xs font-mono">
                            <SelectItem value="auto">{t('settings.gofile.serverAuto') || 'Auto (Fastest available upload fleet)'}</SelectItem>
                            <SelectItem value="upload-eu-par.gofile.io">{t('settings.gofile.serverEu') || 'Europe (Paris - upload-eu-par.gofile.io)'}</SelectItem>
                            <SelectItem value="upload-na-nyc.gofile.io">{t('settings.gofile.serverNa') || 'North America (NYC - upload-na-nyc.gofile.io)'}</SelectItem>
                            <SelectItem value="upload-ap-sgp.gofile.io">{t('settings.gofile.serverAp') || 'Asia Pacific (Singapore - upload-ap-sgp.gofile.io)'}</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Test Connection Card */}
                <div className="pt-3 border-t border-border/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Server className="w-3.5 h-3.5 text-primary" /> {t('settings.gofile.testTitle') || 'Test Gofile API Connectivity'}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {t('settings.gofile.testDesc') || 'Upload a diagnostic sample to verify server endpoint handshake and token authentication.'}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleTestGofile}
                      disabled={isTestingGofile}
                      className="h-8 text-xs font-semibold gap-1.5 flex-shrink-0"
                    >
                      {isTestingGofile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5 text-primary" />}
                      {isTestingGofile ? (t('settings.gofile.testing') || 'Testing...') : (t('settings.gofile.testButton') || 'Test Gofile Upload')}
                    </Button>
                  </div>

                  {gofileTestResult && (
                    <div
                      className={`mt-2.5 p-3 rounded-lg text-xs flex items-start gap-2.5 border ${
                        gofileTestResult.success
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                          : 'bg-destructive/10 border-destructive/30 text-destructive'
                      }`}
                    >
                      {gofileTestResult.success ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1 w-full">
                        <p className="font-semibold">{gofileTestResult.success ? 'Gofile API Test Passed' : 'Gofile Test Failed'}</p>
                        <p className="text-[11px] leading-tight font-mono">{gofileTestResult.message}</p>
                        {gofileTestResult.data?.downloadPage && (
                          <div className="pt-1 flex items-center gap-2">
                            <span className="text-[10px] text-muted-foreground">Test File Link:</span>
                            <a
                              href={gofileTestResult.data.downloadPage}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-primary hover:underline font-mono inline-flex items-center gap-1"
                            >
                              {gofileTestResult.data.downloadPage} <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* 4. PayPal Gateway Configuration */}
            <div id="paypal" className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-primary" /> {t('settings.paypal.title') || 'PayPal Payment Gateway'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {bg?'Проверката използва запазените настройки и не създава плащане. Mate+ се таксува в EUR.':'Test the saved credentials without creating a payment. Mate+ checkout uses EUR.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <Button type="button" onClick={checkPayPal} disabled={loading || testingPayPal || form.formState.isDirty} className="gap-2">
                  {testingPayPal?<Loader2 className="animate-spin"/>:<Server/>}{bg?'Провери връзката':'Test connection'}
                </Button>
                {form.formState.isDirty ? <span className="text-xs text-amber-300">{bg?'Първо запазете настройките.':'Save changes first.'}</span>
                  : paypalResult && <span role="status" className={paypalResult.ok?'text-sm text-emerald-300':'text-sm text-red-300'}>{paypalResult.message}</span>}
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
                            placeholder="billing@engineermate.com"
                            {...field}
                            className="h-9 text-xs font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* PayPal Client ID */}
                  <FormField
                    control={form.control}
                    name="paypalClientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalClientId') || 'PayPal REST Client ID'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Axxxxxx..."
                            {...field}
                            className="h-9 text-xs font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* PayPal Secret */}
                  <FormField
                    control={form.control}
                    name="paypalClientSecret"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs">{t('settings.paypal.paypalClientSecret') || 'PayPal Secret Key'}</FormLabel>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-5 px-1 text-[10px] text-muted-foreground"
                            onClick={() => setShowSecret(!showSecret)}
                          >
                            {showSecret ? <EyeOff className="w-3 h-3 mr-1" /> : <Eye className="w-3 h-3 mr-1" />}
                            {showSecret ? 'Hide' : 'Show'}
                          </Button>
                        </div>
                        <FormControl>
                          <Input
                            type={showSecret ? 'text' : 'password'}
                            placeholder="Exxxxxx..."
                            {...field}
                            className="h-9 text-xs font-mono"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Environment */}
                  <FormField
                    control={form.control}
                    name="paypalEnvironment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalEnvironment') || 'Gateway Environment'}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-9 text-xs font-semibold">
                              <SelectValue placeholder="Select mode" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="live" className="text-xs text-emerald-600 font-semibold">
                              Live Production
                            </SelectItem>
                            <SelectItem value="sandbox" className="text-xs text-amber-600 font-semibold">
                              Sandbox Test
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Currency */}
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

                  {/* Webhook ID */}
                  <FormField
                    control={form.control}
                    name="paypalWebhookId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t('settings.paypal.paypalWebhookId') || 'PayPal Webhook ID (Optional)'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., 4LH837190V..."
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

            {/* 4. Pricing & Monetization */}
            <div id="pricing" className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                {t('settings.payments.title') || 'Payment & Plan Pricing'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField
                  control={form.control}
                  name="matePlusPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold">{t('settings.payments.matePlusPrice') || 'Mate+ Monthly Regular Price (€)'}</FormLabel>
                      <FormControl><Input type="number" step="0.01" min="0" placeholder="e.g. 15.00" {...field} className="h-9 text-xs font-mono" /></FormControl>
                      <FormDescription className="text-[11px]">Standard full subscription price charged monthly.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="matePlusDiscountEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-xl border p-3.5 glass-panel self-start">
                      <div className="space-y-0.5 pr-2">
                        <FormLabel className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          {t('settings.payments.enableDiscount') || 'Enable Promotional Discount'}
                        </FormLabel>
                        <FormDescription className="text-[11px]">
                          {t('settings.payments.enableDiscountDesc') || 'Activate a promotional sale price to show on the subscription page.'}
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Conditional Promotional Sale Price Input */}
              {form.watch('matePlusDiscountEnabled') && (
                <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2">
                  <FormField
                    control={form.control}
                    name="matePlusDiscountPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-amber-500" />
                          {t('settings.payments.matePlusDiscountPrice') || 'Promotional Discounted Price (€)'}
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder="e.g. 9.99"
                            {...field}
                            className="h-9 text-xs font-mono max-w-sm bg-card"
                          />
                        </FormControl>
                        <FormDescription className="text-[11px] text-muted-foreground">
                          Subscribers will pay this discounted amount while seeing the regular price crossed out.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>

            <Separator />

            {/* 5. Maintenance & Banners */}
            <div id="banners" className="space-y-3">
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
