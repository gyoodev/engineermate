
'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useCollection, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { addDoc, collection, serverTimestamp, Timestamp, query, orderBy, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Star, PlusCircle, Loader2, AlertCircle, MoreHorizontal } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';


function NewSubscriptionForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin.subscriptions');

  const newSubscriptionSchema = z.object({
    userId: z.string().min(1, t('formErrors.userIdRequired')),
    planId: z.string().default('mateplus'),
    durationMonths: z.coerce.number().int().min(1, t('formErrors.durationMin')).max(24, t('formErrors.durationMax')),
    status: z.enum(['active', 'canceled', 'past_due']),
  });

  const form = useForm<z.infer<typeof newSubscriptionSchema>>({
    resolver: zodResolver(newSubscriptionSchema),
    defaultValues: {
      userId: '',
      planId: 'mateplus',
      durationMonths: 12,
      status: 'active',
    },
  });

  async function onSubmit(values: z.infer<typeof newSubscriptionSchema>) {
    setLoading(true);
    try {
      if (!firestore) throw new Error("Firestore is not initialized");

      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + values.durationMonths);

      await addDoc(collection(firestore, 'subscriptions'), {
        userId: values.userId,
        planId: values.planId,
        status: values.status,
        startDate: Timestamp.fromDate(startDate),
        endDate: Timestamp.fromDate(endDate),
      });
      
      toast({ title: t('toast.successTitle'), description: t('toast.successDescription') });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('toast.errorTitle'), description: error.message || t('toast.errorDescription') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="userId" render={({ field }) => (
          <FormItem><FormLabel>{t('form.userId')}</FormLabel><FormControl><Input placeholder={t('form.userIdPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="planId" render={({ field }) => (
            <FormItem><FormLabel>{t('form.plan')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent><SelectItem value="mateplus">{t('plans.mateplus')}</SelectItem></SelectContent>
                </Select>
            <FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="durationMonths" render={({ field }) => (
            <FormItem><FormLabel>{t('form.duration')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem><FormLabel>{t('form.status')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                        <SelectItem value="active">{t('statuses.active')}</SelectItem>
                        <SelectItem value="canceled">{t('statuses.canceled')}</SelectItem>
                        <SelectItem value="past_due">{t('statuses.past_due')}</SelectItem>
                    </SelectContent>
                </Select>
            <FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : t('form.addButton')}
        </Button>
      </form>
    </Form>
  );
}

const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  active: 'default',
  canceled: 'secondary',
  past_due: 'destructive',
};

function SubscriptionsTable({ isAdmin }: { isAdmin: boolean }) {
    const { t } = useTranslation('admin.subscriptions');
    const firestore = useFirestore();

    const subscriptionsQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return query(collection(firestore, 'subscriptions'), orderBy('startDate', 'desc'));
    }, [firestore, isAdmin]);

    const { data: subscriptions, isLoading, error } = useCollection(subscriptionsQuery);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="mx-auto h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    if (error) {
        return (
            <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('errorLoadingTitle')}</AlertTitle>
                <AlertDescription>
                    {t('errorLoadingDescription')}
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t('table.user')}</TableHead>
                    <TableHead>{t('table.plan')}</TableHead>
                    <TableHead>{t('table.status')}</TableHead>
                    <TableHead>{t('table.currentPeriod')}</TableHead>
                    <TableHead><span className="sr-only">{t('actions')}</span></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {subscriptions && subscriptions.length > 0 ? (
                  subscriptions.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium truncate max-w-xs">{sub.userId}</TableCell>
                      <TableCell><Badge variant="secondary">{t(`plans.${sub.planId}`)}</Badge></TableCell>
                      <TableCell><Badge variant={statusVariantMap[sub.status] || 'default'}>{t(`statuses.${sub.status}`)}</Badge></TableCell>
                      <TableCell>
                        {sub.startDate?.toDate().toLocaleDateString()} - {sub.endDate?.toDate().toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                              <DropdownMenuContent>
                                  <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                                  <DropdownMenuItem>{t('viewDetails')}</DropdownMenuItem>
                                  <DropdownMenuItem className="text-destructive">{t('cancelSubscription')}</DropdownMenuItem>
                              </DropdownMenuContent>
                          </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                          {t('noSubscriptions')}
                      </TableCell>
                  </TableRow>
                )}
            </TableBody>
        </Table>
    );
}

export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin.subscriptions');
  const [open, setOpen] = useState(false);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isAdmin = userProfile?.roleId === 'admin';
  const isLoadingPermissions = isUserLoading || isProfileLoading;
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center">
              <Star className="mr-2" />
              {t('title')}
            </CardTitle>
            <CardDescription>{t('description')}</CardDescription>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" disabled={!isAdmin}><PlusCircle className="mr-2" /> {t('addSubscriptionButton')}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('dialog.title')}</DialogTitle>
                    <DialogDescription>
                        {t('dialog.description')}
                    </DialogDescription>
                </DialogHeader>
                <NewSubscriptionForm onFormSubmit={() => setOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoadingPermissions ? (
            <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
        ) : isAdmin ? (
            <SubscriptionsTable isAdmin={isAdmin} />
        ) : (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('permissionDenied.title')}</AlertTitle>
                <AlertDescription>
                    {t('permissionDenied.description')}
                </AlertDescription>
            </Alert>
        )}
      </CardContent>
    </Card>
  );
}
