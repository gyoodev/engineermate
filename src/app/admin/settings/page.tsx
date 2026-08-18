
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useDoc, useMemoFirebase, useUser } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle, Bell, AlertCircle, CreditCard, Shield } from 'lucide-react';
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
    
    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

    const isAdmin = userProfile?.roleId === 'admin';
    const isLoadingPermissions = isUserLoading || isProfileLoading;

    const settingsRef = useMemoFirebase(() => firestore ? doc(firestore, 'app_settings', 'general') : null, [firestore]);
    const { data: settings, isLoading: isLoadingSettings } = useDoc(settingsRef);

    const form = useForm<SettingsFormValues>({
        resolver: zodResolver(settingsSchema),
        defaultValues: {
            siteName: '',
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
            toast({ title: t('settings.toast.successTitle'), description: t('settings.toast.successDescription') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('settings.toast.errorTitle'), description: error.message || t('settings.toast.errorDescription') });
        } finally {
            setLoading(false);
        }
    };

    if (isLoadingPermissions || isLoadingSettings) {
        return <div className="flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>
    }

    if (!isAdmin) {
         return (
            <Card className="w-full max-w-lg text-center mx-auto">
                <CardHeader>
                    <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
                        <Shield className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="pt-4">{t('settings.permissionDenied.title')}</CardTitle>
                    <CardDescription>{t('settings.permissionDenied.description')}</CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('settings.title')}</CardTitle>
                <CardDescription>{t('settings.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('settings.general.title')}</h3>
                            <div className="space-y-4">
                                <FormField control={form.control} name="siteName" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.general.siteName')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="description" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.general.siteDescription')}</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="metaTags" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.general.metaTags')}</FormLabel><FormControl><Input placeholder={t('settings.general.metaTagsPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="siteAuthor" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.general.siteAuthor')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="adminEmail" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.general.adminEmail')}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </div>
                        
                        <Separator />
                        
                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('settings.payments.title')}</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="matePlusPrice" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.payments.matePlusPrice')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="matePlusDiscountPrice" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.payments.matePlusDiscountPrice')}</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </div>
                        
                        <Separator />

                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('settings.banners.title')}</h3>
                             <FormField control={form.control} name="maintenanceMode" render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base flex items-center"><AlertTriangle className="mr-2"/>{t('settings.banners.maintenanceMode')}</FormLabel>
                                        <p className="text-sm text-muted-foreground">{t('settings.banners.maintenanceModeDesc')}</p>
                                    </div>
                                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                </FormItem>
                             )} />
                        </div>
                        
                        <Separator />

                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('settings.notification.title')}</h3>
                            <div className="space-y-4">
                                <FormField control={form.control} name="showNotification" render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-base flex items-center"><Bell className="mr-2"/>{t('settings.notification.showNotification')}</FormLabel>
                                            <p className="text-sm text-muted-foreground">{t('settings.notification.showNotificationDesc')}</p>
                                        </div>
                                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="notificationMessage" render={({ field }) => (
                                    <FormItem><FormLabel>{t('settings.notification.notificationMessage')}</FormLabel><FormControl><Textarea placeholder={t('settings.notification.notificationMessagePlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </div>

                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {t('settings.saveChanges')}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
