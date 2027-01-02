'use client';
import { authFetch } from '@/lib/auth-fetch';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useDoc, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { megaFolderId } from '@/lib/mega-folder';
import { MegaConnection } from '@/components/admin/mega-connection';
import { ContactChannelsCard } from '@/components/contact-channels-card';
import { StoreButtons } from '@/components/store-buttons';
import { listingUrl, publicStoreLinks, readStoreLinks, stores, type Store } from '@/lib/store-links';
import { contactChannelsSchema, defaultSupportEmail, readContactChannels } from '@/lib/contact-channels';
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
  LifeBuoy,
  Send,
  Check,
  Server,
  Tag,
  UploadCloud,
  HardDrive,
  FolderUp,
  Smartphone,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useUiText, useTranslation } from '@/hooks/use-translation';

function storeSchema(store: Store) {
  return z.object({ url: z.string().trim(), visible: z.boolean() }).refine(
    link => !link.visible || !!listingUrl(store, link.url),
    { path: ['url'], message: 'Enter a valid HTTPS link to this store’s app listing.' }
  );
}

const settingsSchema = z.object({
  // General platform settings
  siteName: z.string().min(1, 'Site name is required'),
  storeLinks: z.object({ googlePlay: storeSchema('googlePlay'), appStore: storeSchema('appStore') }),
  description: z.string(),
  metaTags: z.string(),
  siteAuthor: z.string(),
  adminEmail: z.string().email('Invalid email address'),
  contactChannels: contactChannelsSchema,
  maintenanceMode: z.boolean(),
  showNotification: z.boolean(),
  notificationMessage: z.string(),
  matePlusPrice: z.coerce.number().min(0.01).default(9.99),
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
  smtpSenderName: z.string().default('TechMate Support'),
  smtpSenderEmail: z.string().email('Invalid email address').or(z.literal('')).optional(),
  megaEnabled: z.boolean(),
  megaFolderId: z.string().refine(value => megaFolderId(value) !== null, 'Use an 8-character MEGA folder ID or Cloud Drive URL.'),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;
const channelFields = [
  'directSupport', 'directSupportDesc', 'emailLabel', 'supportEmail',
  'slaLabel', 'slaDesc', 'privacyLabel', 'privacyDesc',
] as const;

export default function AdminSettingsPage() {
  const ui = useUiText();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation('admin');
  const { t: common } = useTranslation('common');

  const [testingPayPal,setTestingPayPal]=useState(false);
  const [paypalResult,setPaypalResult]=useState<{ok:boolean;message:string}>();

  const [loading, setLoading] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('');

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
      siteName: 'TechMate',
      storeLinks: readStoreLinks(),
      description: '',
      metaTags: '',
      siteAuthor: '',
      adminEmail: '',
      contactChannels: readContactChannels(),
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
      smtpSenderName: 'TechMate Support',
      smtpSenderEmail: '',
      megaEnabled: true,
      megaFolderId: '',
    },
  });

  const isInitialResetRef = React.useRef(false);

  useEffect(() => {
    if (settings && !isInitialResetRef.current) {
      isInitialResetRef.current = true;
      form.reset({
        siteName: settings.siteName || 'TechMate',
        storeLinks: readStoreLinks(settings.storeLinks),
        description: settings.description || '',
        metaTags: settings.metaTags || '',
        siteAuthor: settings.siteAuthor || '',
        adminEmail: settings.adminEmail || '',
        contactChannels: readContactChannels(settings.contactChannels),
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
        smtpSenderName: settings.smtpSenderName || 'TechMate Support',
        smtpSenderEmail: settings.smtpSenderEmail || '',
        megaEnabled: settings.megaEnabled !== false,
        megaFolderId: settings.megaFolderId || '',
      });

      if (settings.adminEmail && !testEmailAddress) {
        setTestEmailAddress(settings.adminEmail);
      }
    }
  }, [settings, form, testEmailAddress]);

  async function checkPayPal(){
      const messages:Record<string,string>={
        firebase:ui("Firebase session verification failed. Check project and Admin permissions."),
        project:ui("The browser and server use different Firebase projects."),
        auth:ui("Firebase Auth cannot validate the server token."),
        session:ui("The Firebase session is expired. Sign in again."),
        firestore:ui("Firebase Admin cannot access Firestore or the admin profile."),
      admin:ui("Sign in again as an administrator."),
      missing:ui("Save Client ID, secret and environment first."),
      gateway:ui("PayPal authentication failed. Check the credentials and environment."),
      limit:ui("Try again in a minute."),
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
      if(response.ok && result.success)setPaypalResult({ok:true,message:`PayPal · ${result.environment} — ${ui("connected")}`});
      else setPaypalResult({ok:false,message:messages[result.code] || messages.gateway});
    }catch{
      setPaypalResult({ok:false,message:ui("Connection test unavailable.")});
    }finally{setTestingPayPal(false)}
  }

  const onSubmit = async (values: SettingsFormValues) => {
    if (!firestore || !isAdmin || !settingsRef) return;
    setLoading(true);

    try {
      const sanitizedValues = {
        ...values,
        megaFolderId: megaFolderId(values.megaFolderId) ?? '',
        matePlusPrice: typeof values.matePlusPrice === 'number' && values.matePlusPrice >= 0 ? values.matePlusPrice : 9.99,
        matePlusDiscountEnabled: Boolean(values.matePlusDiscountEnabled),
        matePlusDiscountPrice: values.matePlusDiscountEnabled && typeof values.matePlusDiscountPrice === 'number' && values.matePlusDiscountPrice > 0
          ? values.matePlusDiscountPrice
          : 0,
      };
      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(firestore);
      batch.set(settingsRef, sanitizedValues, { merge: true });
      const fields = ['siteName','contactChannels','maintenanceMode','showNotification','notificationMessage','matePlusPrice','matePlusDiscountEnabled','matePlusDiscountPrice','paypalCurrency'];
      batch.set(doc(firestore,'public_settings','general'), {
        ...Object.fromEntries(Object.entries(sanitizedValues).filter(([key,value]) => fields.includes(key) && value !== undefined)),
        storeLinks: Object.fromEntries(publicStoreLinks(values.storeLinks).map(({ key, url }) => [key, { visible: true, url }])),
      });
      await batch.commit();
      form.reset(sanitizedValues);
      setPaypalResult(undefined);
      toast({
        title: t('settings.toast.successTitle') || 'Settings Saved',
        description: t('settings.toast.successDescription') || 'Platform, PayPal, Mailer, and File Upload configuration updated successfully.',
      });
    } catch (error: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: error.message });
    } finally {
      setLoading(false);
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
        setSmtpTestResult({ success: false, message: data.error || ui("Connection failed.") });
        toast({
          variant: 'destructive',
          title: t('settings.smtp.testFailedTitle') || 'SMTP Test Failed',
          description: data.error || ui("Could not connect to SMTP server."),
        });
      }
    } catch (err: any) {
      setSmtpTestResult({ success: false, message: err.message || ui("Network error.") });
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: err.message || ui("Failed to trigger test email."),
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
          <CardTitle className="pt-4 text-xl">{ui("Access Denied")}</CardTitle>
          <CardDescription>{ui("You need administrator permissions to view system settings.")}</CardDescription>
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
            <Sparkles className="w-3.5 h-3.5 text-primary" /> {form.formState.isDirty ? (ui("Unsaved changes")) : (ui("Configuration"))}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <nav className="adm-jump" aria-label={ui("Settings")}>
          <a href="#general"><Globe/>{ui("General")}</a>
          <a href="#stores"><Smartphone/>{ui("App stores")}</a>
          <a href="#contact"><LifeBuoy/>{t('settings.contact.title') || 'Contact page'}</a>
          <a href="#smtp"><Mail/>SMTP</a>
          <a href="#uploads"><UploadCloud/>{ui("Uploads")}</a>
          <a href="#paypal"><CreditCard/>PayPal</a>
          <a href="#pricing"><Tag/>{ui("Pricing")}</a>
          <a href="#banners"><Bell/>{ui("Banners")}</a>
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
                      <FormLabel className="text-xs">{t('settings.general.adminEmail') || 'Administrator Email'}</FormLabel>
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

            <section id="stores" className="space-y-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Smartphone className="size-4 text-primary"/>{ui("App stores")}
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {stores.map(({ key, name, example }) => (
                  <div key={key} className="min-w-0 space-y-3 rounded-xl border p-4">
                    <FormField control={form.control} name={`storeLinks.${key}.url`} render={({ field }) => (
                      <FormItem>
                        <FormLabel>{name} URL</FormLabel>
                        <FormControl>
                          <Input {...field} type="text" inputMode="url" autoCapitalize="none" spellCheck={false}
                            maxLength={2048} dir="ltr" placeholder={example} className="text-xs"/>
                        </FormControl>
                        <FormMessage/>
                      </FormItem>
                    )}/>
                    <FormField control={form.control} name={`storeLinks.${key}.visible`} render={({ field }) => (
                      <FormItem className="flex items-center justify-between gap-3 space-y-0">
                        <FormLabel className="text-xs">{ui("Show in footer")}<span className="sr-only"> {name}</span></FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange}/>
                        </FormControl>
                      </FormItem>
                    )}/>
                  </div>
                ))}
              </div>
              <StoreButtons links={form.watch('storeLinks')}/>
            </section>

            <Separator />

            <div id="contact" className="space-y-4">
              <div className="space-y-1">
                <h3 className="flex items-center gap-2 font-semibold">
                  <LifeBuoy className="size-4 text-primary" />
                  {t('settings.contact.title')} · {common('contact.directSupport')}
                </h3>
                <p className="text-xs leading-5 text-muted-foreground">{t('settings.contact.help')}</p>
              </div>
              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  {channelFields.map(key => {
                    const multiline = key.endsWith('Desc');
                    const email = key === 'supportEmail';
                    const placeholder = email ? defaultSupportEmail : common(`contact.${key}`);
                    return (
                      <FormField key={key} control={form.control} name={`contactChannels.${key}` as const}
                        render={({ field }) => (
                          <FormItem className="min-w-0">
                            <FormLabel className="text-xs">{t(`settings.contact.${key}`)}</FormLabel>
                            <FormControl>
                              {multiline
                                ? <Textarea {...field} rows={3} maxLength={500} placeholder={placeholder} className="text-xs leading-5" />
                                : <Input {...field} type={email ? 'email' : 'text'} maxLength={email ? 254 : 100}
                                    placeholder={placeholder} className="h-9 text-xs" />}
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    );
                  })}
                </div>
                <div className="min-w-0 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{t('settings.contact.preview')}</p>
                  <ContactChannelsCard channels={form.watch('contactChannels')} />
                </div>
              </div>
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
                            {ui("SMTP Active")}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground text-[10px]">
                            {ui("SMTP Disabled")}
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
                  <span className="text-[11px] font-semibold text-muted-foreground">{ui("Quick Provider Presets:")}</span>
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
                      {ui("Gmail (Port 587)")}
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
                      {ui("Outlook / 365")}
                    </Button>
                  </div>
                </div>

                {/* Google App Password Guidance Tip */}
                {(form.watch('smtpHost')?.toLowerCase().includes('gmail') || form.watch('smtpUser')?.toLowerCase().includes('@gmail')) && (
                  <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/30 text-xs space-y-1 text-sky-800 dark:text-sky-200">
                    <div className="font-semibold flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                      <Shield className="w-3.5 h-3.5" /> {ui("Gmail / Google Workspace Setup Instructions")}
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {ui("Google does not accept regular Google account passwords for SMTP. You must generate a")} <strong>{ui("16-character App Password")}</strong>:
                    </p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-muted-foreground">
                      <li>{ui("Enable")} <strong>{ui("2-Step Verification")}</strong> {ui("on your Google Account.")}</li>
                      <li>
                        {ui("Visit")}{' '}
                        <a
                          href="https://myaccount.google.com/apppasswords"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
                        >
                          {ui("myaccount.google.com/apppasswords ↗")}
                        </a>
                      </li>
                      <li>{ui("Create an app named")} <strong>TechMate</strong> {ui("and copy the 16-character code.")}</li>
                      <li>{ui("Paste the 16-character code directly into the")} <strong>{ui("SMTP Password")}</strong> {ui("field below.")}</li>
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
                            placeholder={ui("e.g., smtp.gmail.com, mail.engineermate.com")}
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
                            {showSmtpPass ? ui("Hide") : ui("Show")}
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
                            placeholder="TechMate Support"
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
                        <p className="font-semibold">{smtpTestResult.success ? ui("SMTP Connection Succeeded") : ui("SMTP Error")}</p>
                        <p className="text-[11px] leading-tight font-mono">{smtpTestResult.message}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* 3. Community file uploads */}
            <div id="uploads" className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-primary" /> {t('settings.mega.title') || 'MEGA file uploads'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {ui("Community attachments only. Reference documents use application storage.")}
                  </p>
                </div>
                <Badge variant="outline" className="text-[11px] font-mono gap-1 border-primary/30 text-primary">
                  <Globe className="w-3 h-3" /> MEGA
                </Badge>
              </div>

              <div className="p-4 rounded-xl border glass-panel space-y-4">
                {/* Enable Service Toggle */}
                <FormField
                  control={form.control}
                  name="megaEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 bg-card/60">
                      <div className="space-y-0.5 pr-2">
                        <FormLabel className="text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer">
                          <HardDrive className="h-4 w-4 text-primary" />
                          {t('settings.mega.enable') || 'Enable MEGA uploads'}
                        </FormLabel>
                        <FormDescription className="text-[11px]">
                          {t('settings.mega.description')}
                        </FormDescription>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />

                  <FormField
                    control={form.control}
                    name="megaFolderId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs flex items-center gap-1">
                          <FolderUp className="w-3 h-3 text-muted-foreground" />
                          {t('settings.mega.folder')}
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://mega.nz/fm/Ab12Cd34"
                            className="h-9 text-xs font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-[10px]">
                          {t('settings.mega.folderHelp')}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                <MegaConnection folder={form.watch('megaFolderId')} />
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
                    {ui("Test the saved credentials without creating a payment. Mate+ checkout uses EUR.")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <Button type="button" onClick={checkPayPal} disabled={loading || testingPayPal || form.formState.isDirty} className="gap-2">
                  {testingPayPal?<Loader2 className="animate-spin"/>:<Server/>}{ui("Test connection")}
                </Button>
                {form.formState.isDirty ? <span className="text-xs text-amber-300">{ui("Save changes first.")}</span>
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
                            {showSecret ? ui("Hide") : ui("Show")}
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
                              <SelectValue placeholder={ui("Select mode")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="live" className="text-xs text-emerald-600 font-semibold">
                              {ui("Live Production")}
                            </SelectItem>
                            <SelectItem value="sandbox" className="text-xs text-amber-600 font-semibold">
                              {ui("Sandbox Test")}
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
                              <SelectValue placeholder={ui("Select currency")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="EUR" className="text-xs">{ui("EUR (€) - Euro")}</SelectItem>
                            <SelectItem value="USD" className="text-xs">{ui("USD ($) - US Dollar")}</SelectItem>
                            <SelectItem value="BGN" className="text-xs">{ui("BGN (лв) - Bulgarian Lev")}</SelectItem>
                            <SelectItem value="GBP" className="text-xs">{ui("GBP (£) - British Pound")}</SelectItem>
                            <SelectItem value="CAD" className="text-xs">{ui("CAD ($) - Canadian Dollar")}</SelectItem>
                            <SelectItem value="AUD" className="text-xs">{ui("AUD ($) - Australian Dollar")}</SelectItem>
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
                            placeholder={ui("e.g., 4LH837190V...")}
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
                      <FormDescription className="text-[11px]">{ui("Standard full subscription price charged monthly.")}</FormDescription>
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
                          {ui("Subscribers will pay this discounted amount while seeing the regular price crossed out.")}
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
                    <FormControl><Textarea placeholder={ui("e.g. New Hydraulic Simulator Pro tool is now live!")} rows={2} {...field} className="text-xs" /></FormControl>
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
