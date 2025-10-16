
'use client';

import { useState, useMemo } from 'react';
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

const newPaymentSchema = z.object({
  userId: z.string().min(1, 'User ID is required.'),
  subscriptionId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  currency: z.enum(['USD', 'EUR', 'GBP']),
  status: z.enum(['succeeded', 'pending', 'failed']),
  gateway: z.string().min(2, 'Gateway is required.'),
});

function NewPaymentForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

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
      
      toast({ title: 'Success!', description: 'The new payment has been recorded.' });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not record the payment.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="userId" render={({ field }) => (
          <FormItem><FormLabel>User ID</FormLabel><FormControl><Input placeholder="Enter the user's ID" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="subscriptionId" render={({ field }) => (
            <FormItem><FormLabel>Subscription ID (Optional)</FormLabel><FormControl><Input placeholder="Enter the subscription ID" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="amount" render={({ field }) => (
            <FormItem><FormLabel>Amount (in cents)</FormLabel><FormControl><Input type="number" placeholder="e.g., 4999 for $49.99" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="currency" render={({ field }) => (
                <FormItem><FormLabel>Currency</FormLabel>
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
                <FormItem><FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="succeeded">Succeeded</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="failed">Failed</SelectItem>
                        </SelectContent>
                    </Select>
                <FormMessage /></FormItem>
            )} />
        </div>
         <FormField control={form.control} name="gateway" render={({ field }) => (
            <FormItem><FormLabel>Gateway</FormLabel><FormControl><Input placeholder="e.g., Stripe, Manual" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : 'Add Payment'}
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

function PaymentsTable({ isAdmin }: { isAdmin: boolean }) {
    const { t } = useTranslation('admin.payments');
    const firestore = useFirestore();

    const paymentsQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return query(collection(firestore, 'payments'), orderBy('createdDate', 'desc'));
    }, [firestore, isAdmin]);

    const { data: payments, isLoading, error } = useCollection(paymentsQuery);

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
                <AlertTitle>Error Loading Payments</AlertTitle>
                <AlertDescription>
                    Could not load payments. You may not have the required permissions.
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
                        <TableCell className="font-medium truncate max-w-xs">{payment.userId}</TableCell>
                        <TableCell>{payment.amount ? new Intl.NumberFormat('en-US', { style: 'currency', currency: payment.currency }).format(payment.amount / 100) : '-'}</TableCell>
                        <TableCell><Badge variant={statusVariantMap[payment.status] || 'default'}>{t(`statuses.${payment.status}`)}</Badge></TableCell>
                        <TableCell>{payment.createdDate?.toDate().toLocaleDateString()}</TableCell>
                        <TableCell className="font-code truncate max-w-[100px]">{payment.id}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                              <DropdownMenuContent>
                                  <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                                  <DropdownMenuItem>{t('viewDetails')}</DropdownMenuItem>
                                  <DropdownMenuItem className="text-destructive">{t('issueRefund')}</DropdownMenuItem>
                              </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                    </TableRow>
                ))
              ) : (
                <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No payments to display.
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
                    <Button size="sm" disabled={!isAdmin}><PlusCircle className="mr-2" /> Add Payment</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Manual Payment</DialogTitle>
                        <DialogDescription>
                            Manually record a new payment transaction in the system.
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
                <AlertTitle>Permission Denied</AlertTitle>
                <AlertDescription>
                    You do not have the required permissions to view this page.
                </AlertDescription>
            </Alert>
        )}
      </CardContent>
    </Card>
  );
}
