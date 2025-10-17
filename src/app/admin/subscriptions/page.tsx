
'use client';

import { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useCollection, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { addDoc, collection, serverTimestamp, Timestamp, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Star, PlusCircle, Loader2, AlertCircle, MoreHorizontal, User as UserIcon, Mail, Building, Crown } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';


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
  expired: 'secondary'
};

const UserDetails = memo(({ userId }: { userId: string }) => {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const { data: user, isLoading } = useDoc(userRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="animate-spin h-4 w-4" /> <span>Loading...</span></div>;
    }
    if (!user) {
        return <span>User not found</span>;
    }
    return (
        <div className="flex items-center gap-4">
            <Avatar>
                <AvatarImage src={user.photoURL || `https://picsum.photos/seed/${userId}/100/100`} />
                <AvatarFallback>{user.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
                <div className="font-semibold">{user.name}</div>
                <div className="text-sm text-muted-foreground">{user.email}</div>
            </div>
        </div>
    );
});
UserDetails.displayName = 'UserDetails';


function SubscriptionsTable({ subscriptions, onCancel }: { subscriptions: any[] | null, onCancel: (id: string) => Promise<void> }) {
    const { t } = useTranslation('admin.subscriptions');
    const [isCanceling, setIsCanceling] = useState<string | null>(null);

    const handleCancel = async (subscriptionId: string) => {
        setIsCanceling(subscriptionId);
        await onCancel(subscriptionId);
        setIsCanceling(null);
    }
    
    if (!subscriptions) {
        return <div className="flex justify-center items-center h-24"><p>No subscriptions in this category.</p></div>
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
                      <TableCell className="font-medium">
                        <UserDetails userId={sub.userId} />
                      </TableCell>
                      <TableCell><Badge variant="secondary">{t(`plans.${sub.planId}`)}</Badge></TableCell>
                      <TableCell>
                        <Badge variant={statusVariantMap[sub.status] || 'default'}>
                            {sub.endDate?.toDate() < new Date() && sub.status !== 'canceled' ? 'Expired' : t(`statuses.${sub.status}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {sub.startDate?.toDate().toLocaleDateString()} - {sub.endDate?.toDate().toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                          <Dialog>
                            <AlertDialog>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>{t('viewDetails')}</DropdownMenuItem>
                                        </DialogTrigger>
                                        <DropdownMenuSeparator />
                                         <AlertDialogTrigger asChild>
                                            <DropdownMenuItem className="text-destructive" disabled={isCanceling === sub.id || sub.status === 'canceled'} onSelect={(e) => e.preventDefault()}>
                                                {isCanceling === sub.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                {t('cancelSubscription')}
                                            </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{t('cancelDialog.title')}</AlertDialogTitle>
                                        <AlertDialogDescription>{t('cancelDialog.description')}</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{t('cancelDialog.cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleCancel(sub.id)}>{t('cancelDialog.confirm')}</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                             <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{t('details.title')}</DialogTitle>
                                    <DialogDescription>{t('details.description')}</DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                   <UserDetails userId={sub.userId} />
                                   <div className="space-y-2 text-sm">
                                     <div><strong>{t('details.subscriptionId')}:</strong> <span className="font-code">{sub.id}</span></div>
                                     <div><strong>{t('details.plan')}:</strong> <Badge variant="secondary">{t(`plans.${sub.planId}`)}</Badge></div>
                                     <div><strong>{t('details.status')}:</strong> <Badge variant={statusVariantMap[sub.status] || 'default'}>{t(`statuses.${sub.status}`)}</Badge></div>
                                     <div><strong>{t('details.startDate')}:</strong> {sub.startDate?.toDate().toLocaleString()}</div>
                                     <div><strong>{t('details.endDate')}:</strong> {sub.endDate?.toDate().toLocaleString()}</div>
                                   </div>
                                </div>
                            </DialogContent>
                          </Dialog>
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
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isAdmin = userProfile?.roleId === 'admin';
  const isLoadingPermissions = isUserLoading || isProfileLoading;

  const subscriptionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'subscriptions'), orderBy('startDate', 'desc'));
  }, [firestore]);

  const { data: subscriptions, isLoading, error } = useCollection(subscriptionsQuery);

  const { active, canceled, expired } = useMemo(() => {
    if (!subscriptions) return { active: [], canceled: [], expired: [] };
    const now = new Date();
    return subscriptions.reduce((acc, sub) => {
        if (sub.status === 'canceled') {
            acc.canceled.push(sub);
        } else if (sub.endDate?.toDate() < now) {
            acc.expired.push(sub);
        } else {
            acc.active.push(sub);
        }
        return acc;
    }, { active: [] as any[], canceled: [] as any[], expired: [] as any[] });
  }, [subscriptions]);
  
  const handleCancelSubscription = async (subscriptionId: string) => {
    if (!firestore) return;
    try {
        const subRef = doc(firestore, 'subscriptions', subscriptionId);
        await updateDoc(subRef, { status: 'canceled' });
        toast({
            title: t('toast.cancelSuccessTitle'),
            description: t('toast.cancelSuccessDescription'),
        });
    } catch (e: any) {
        toast({
            variant: 'destructive',
            title: t('toast.cancelErrorTitle'),
            description: e.message || 'Could not cancel the subscription.',
        });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center">
              <Crown className="mr-2" />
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
            <Tabs defaultValue="active">
                <TabsList>
                    <TabsTrigger value="active">Active</TabsTrigger>
                    <TabsTrigger value="canceled">Canceled</TabsTrigger>
                    <TabsTrigger value="expired">Expired</TabsTrigger>
                </TabsList>
                <TabsContent value="active" className="mt-4">
                     {isLoading ? (
                        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                    ) : (
                        <SubscriptionsTable subscriptions={active} onCancel={handleCancelSubscription} />
                    )}
                </TabsContent>
                <TabsContent value="canceled" className="mt-4">
                     {isLoading ? (
                        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                    ) : (
                        <SubscriptionsTable subscriptions={canceled} onCancel={handleCancelSubscription} />
                    )}
                </TabsContent>
                <TabsContent value="expired" className="mt-4">
                     {isLoading ? (
                        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                    ) : (
                        <SubscriptionsTable subscriptions={expired} onCancel={handleCancelSubscription} />
                    )}
                </TabsContent>
            </Tabs>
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
