
'use client';

import { useState, useEffect } from 'react';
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
import { Loader2, AlertTriangle, Bell, AlertCircle, CreditCard } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


const settingsSchema = z.object({
    siteName: z.string().min(1, "Site name is required"),
    description: z.string(),
    metaTags: z.string(),
    siteAuthor: z.string(),
    adminEmail: z.string().email("Invalid email address"),
    maintenanceMode: z.boolean(),
    showNotification: z.boolean(),
    notificationMessage: z.string(),
    matePlusMonthlyPrice: z.coerce.number().optional(),
    matePlusYearlyPrice: z.coerce.number().optional(),
    stripeProductId: z.string().optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function AdminSettingsPage() {
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const { toast } = useToast();
    const { t } = useTranslation('admin.settings');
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
            matePlusMonthlyPrice: 0,
            matePlusYearlyPrice: 0,
            stripeProductId: '',
        },
    });

    useEffect(() => {
        if (settings) {
            form.reset(settings as SettingsFormValues);
        }
    }, [settings, form]);
    
    const onSubmit = async (values: SettingsFormValues) => {
        if (!firestore || !isAdmin) return;
        setLoading(true);

        try {
            await setDoc(settingsRef, values, { merge: true });
            toast({ title: t('successToastTitle'), description: t('successToastDesc') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not save settings.' });
        } finally {
            setLoading(false);
        }
    };

    if (isLoadingPermissions || isLoadingSettings) {
        return <div className="flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>
    }

    if (!isAdmin) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Permission Denied</AlertTitle>
                <AlertDescription>
                    You do not have the required permissions to view this page.
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('title')}</CardTitle>
                <CardDescription>{t('description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('generalTitle')}</h3>
                            <div className="space-y-4">
                                <FormField control={form.control} name="siteName" render={({ field }) => (
                                    <FormItem><FormLabel>{t('siteName')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="description" render={({ field }) => (
                                    <FormItem><FormLabel>{t('siteDescription')}</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="metaTags" render={({ field }) => (
                                    <FormItem><FormLabel>{t('metaTags')}</FormLabel><FormControl><Input placeholder={t('metaTagsPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="siteAuthor" render={({ field }) => (
                                    <FormItem><FormLabel>{t('siteAuthor')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="adminEmail" render={({ field }) => (
                                    <FormItem><FormLabel>{t('adminEmail')}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </div>

                        <Separator />
                        
                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('subscription.title')}</h3>
                            <div className="space-y-4">
                                <FormField control={form.control} name="matePlusMonthlyPrice" render={({ field }) => (
                                    <FormItem><FormLabel>{t('subscription.monthlyPrice')}</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 5.99" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="matePlusYearlyPrice" render={({ field }) => (
                                    <FormItem><FormLabel>{t('subscription.yearlyPrice')}</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 59.99" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="stripeProductId" render={({ field }) => (
                                    <FormItem><FormLabel>{t('subscription.productId')}</FormLabel><FormControl><Input placeholder="prod_..." {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </div>

                        <Separator />

                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('maintenanceTitle')}</h3>
                             <FormField control={form.control} name="maintenanceMode" render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base flex items-center"><AlertTriangle className="mr-2"/>{t('maintenanceMode')}</FormLabel>
                                        <p className="text-sm text-muted-foreground">{t('maintenanceModeDesc')}</p>
                                    </div>
                                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                </FormItem>
                             )} />
                        </div>
                        
                        <Separator />

                        <div>
                            <h3 className="text-lg font-medium mb-4">{t('notificationTitle')}</h3>
                            <div className="space-y-4">
                                <FormField control={form.control} name="showNotification" render={({ field }) => (
                                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-base flex items-center"><Bell className="mr-2"/>{t('showNotification')}</FormLabel>
                                            <p className="text-sm text-muted-foreground">{t('showNotificationDesc')}</p>
                                        </div>
                                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="notificationMessage" render={({ field }) => (
                                    <FormItem><FormLabel>{t('notificationMessage')}</FormLabel><FormControl><Textarea placeholder={t('notificationMessagePlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </div>

                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {t('saveChanges')}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
