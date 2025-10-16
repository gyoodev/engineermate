
'use client';

import { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore, useCollection, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CreditCard, PlusCircle, Loader2, AlertCircle, MoreHorizontal } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

function NewPaymentForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin.payments');

  const newPaymentSchema = z.object({
    userId: z.string().min(1, t('formErrors.userIdRequired')),
    subscriptionId: z.string().optional(),
    amount: z.coerce.number().positive(t('formErrors.amountPositive')),
    currency: z.enum(['USD', 'EUR', 'GBP']),
    status: z.enum(['succeeded', 'pending', 'failed']),
    gateway: z.string().min(2, t('formErrors.gatewayRequired')),
  });

  const form = useForm<z.infer<typeof newPaymentSchema>>({
    resolver: zodResolver(newPaymentSchema),
    defaultValues: {
      userId: '',
      subscriptionId: '',
      amount: '' as any,
      currency: 'USD',
      status: 'succeeded',
      gateway: 'manual',
    },
  });

  async function onSubmit(values: z.infer<typeof newPaymentSchema>) {
    setLoading(true);
    try {
      if (!firestore) throw new Error("Firestore is not initialized");
      
      await addDoc(collection(firestore, 'payments'), {
        ...values,
        createdDate: serverTimestamp(),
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
        <FormField control={form.control} name="subscriptionId" render={({ field }) => (
            <FormItem><FormLabel>{t('form.subscriptionId')}</FormLabel><FormControl><Input placeholder={t('form.subscriptionIdPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="amount" render={({ field }) => (
            <FormItem><FormLabel>{t('form.amount')}</FormLabel><FormControl><Input type="number" placeholder={t('form.amountPlaceholder')} {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="currency" render={({ field }) => (
                <FormItem><FormLabel>{t('form.currency')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="USD">USD</SelectItem>
                            <SelectItem value="EUR">EUR</SelectItem>
                            <SelectItem value="GBP">GBP</SelectItem>
                        </SelectContent>
                    </Select>
                <FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem><FormLabel>{t('form.status')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="succeeded">{t('statuses.succeeded')}</SelectItem>
                            <SelectItem value="pending">{t('statuses.pending')}</SelectItem>
                            <SelectItem value="failed">{t('statuses.failed')}</SelectItem>
                        </SelectContent>
                    </Select>
                <FormMessage /></FormItem>
            )} />
        </div>
         <FormField control={form.control} name="gateway" render={({ field }) => (
            <FormItem><FormLabel>{t('form.gateway')}</FormLabel><FormControl><Input placeholder={t('form.gatewayPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : t('form.addButton')}
        </Button>
      </form>
    </Form>
  );
}

const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  succeeded: 'default',
  pending: 'secondary',
  failed: 'destructive',
};

const UserDetailsCell = memo(({ userId }: { userId: string }) => {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const { data: user, isLoading } = useDoc(userRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="animate-spin h-4 w-4" /> <span>Loading...</span></div>;
    }
    if (!user) {
        return <span className="text-muted-foreground">User not found</span>;
    }
    return (
        <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
                <AvatarImage src={user.photoURL || `https://picsum.photos/seed/${userId}/40/40`} />
                <AvatarFallback>{user.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
                <div className="font-medium">{user.name}</div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
            </div>
        </div>
    );
});
UserDetailsCell.displayName = 'UserDetailsCell';

function PaymentsTable({ isAdmin }: { isAdmin: boolean }) {
    const { t } = useTranslation('admin.payments');
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isRefunding, setIsRefunding] = useState<string | null>(null);

    const paymentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'payments'), orderBy('createdDate', 'desc'));
    }, [firestore]);

    const { data: payments, isLoading, error } = useCollection(paymentsQuery);

    const handleRefund = async (paymentId: string) => {
        setIsRefunding(paymentId);
        // In a real app, this would call a backend function to process the refund
        // For this demo, we'll just simulate it with a delay and a toast.
        await new Promise(resolve => setTimeout(resolve, 2000));

        toast({
            title: "Refund Processed (Simulated)",
            description: `A refund for payment ${paymentId} has been initiated.`,
        });
        setIsRefunding(null);
    }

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
                    <TableHead>{t('table.amount')}</TableHead>
                    <TableHead>{t('table.status')}</TableHead>
                    <TableHead>{t('table.date')}</TableHead>
                    <TableHead>{t('table.transactionId')}</TableHead>
                    <TableHead><span className="sr-only">{t('actions')}</span></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
              {payments && payments.length > 0 ? (
                payments.map((payment) => (
                    <TableRow key={payment.id}>
                        <TableCell>
                            <UserDetailsCell userId={payment.userId} />
                        </TableCell>
                        <TableCell>{payment.amount ? new Intl.NumberFormat('en-US', { style: 'currency', currency: payment.currency }).format(payment.amount / 100) : '-'}</TableCell>
                        <TableCell><Badge variant={statusVariantMap[payment.status] || 'default'}>{t(`statuses.${payment.status}`)}</Badge></TableCell>
                        <TableCell>{payment.createdDate?.toDate().toLocaleDateString()}</TableCell>
                        <TableCell className="font-code truncate max-w-[100px]">{payment.id}</TableCell>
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
                                        <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()} disabled={isRefunding === payment.id}>
                                            {isRefunding === payment.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            {t('issueRefund')}
                                        </DropdownMenuItem>
                                      </AlertDialogTrigger>
                                  </DropdownMenuContent>
                              </DropdownMenu>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will initiate a refund for this payment. This action cannot be undone. (This is a simulation).
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleRefund(payment.id)}>
                                        {isRefunding === payment.id ? <Loader2 className="animate-spin" /> : 'Yes, issue refund'}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                              <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Payment Details</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                   <UserDetailsCell userId={payment.userId} />
                                   <div className="space-y-2 text-sm">
                                     <p><strong>Amount:</strong> {payment.amount ? new Intl.NumberFormat('en-US', { style: 'currency', currency: payment.currency }).format(payment.amount / 100) : '-'}</p>
                                     <p><strong>Status:</strong> <Badge variant={statusVariantMap[payment.status] || 'default'}>{t(`statuses.${payment.status}`)}</Badge></p>
                                     <p><strong>Date:</strong> {payment.createdDate?.toDate().toLocaleString()}</p>
                                     <p><strong>Gateway:</strong> {payment.gateway || 'N/A'}</p>
                                     <p><strong>Transaction ID:</strong> <span className="font-code">{payment.id}</span></p>
                                     <p><strong>Subscription ID:</strong> <span className="font-code">{payment.subscriptionId || 'N/A'}</span></p>
                                   </div>
                                </div>
                            </DialogContent>
                            </AlertDialog>
                         </Dialog>
                        </TableCell>
                    </TableRow>
                ))
              ) : (
                <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      {t('noPayments')}
                    </TableCell>
                </TableRow>
              )}
            </TableBody>
        </Table>
    );
}

export default function AdminPaymentsPage() {
  const { t } = useTranslation('admin.payments');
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
                <CreditCard className="mr-2" />
                {t('title')}
                </CardTitle>
                <CardDescription>{t('description')}</CardDescription>
            </div>
             <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                    <Button size="sm" disabled={!isAdmin}><PlusCircle className="mr-2" /> {t('addPaymentButton')}</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('dialog.title')}</DialogTitle>
                        <DialogDescription>
                            {t('dialog.description')}
                        </DialogDescription>
                    </DialogHeader>
                    <NewPaymentForm onFormSubmit={() => setOpen(false)} />
                </DialogContent>
            </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoadingPermissions ? (
            <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
        ) : isAdmin ? (
            <PaymentsTable isAdmin={isAdmin} />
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
