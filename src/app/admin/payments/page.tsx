
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CreditCard, PlusCircle, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const newPaymentSchema = z.object({
  userId: z.string().min(1, 'User ID is required.'),
  subscriptionId: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  currency: z.string().min(3, 'Currency must be a 3-letter code.').default('USD'),
  status: z.enum(['succeeded', 'pending', 'failed']),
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
      amount: undefined,
      currency: 'USD',
      status: 'succeeded',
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
            <FormItem><FormLabel>Amount</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 49.99" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="currency" render={({ field }) => (
                <FormItem><FormLabel>Currency</FormLabel><FormControl><Input placeholder="e.g., USD" {...field} /></FormControl><FormMessage /></FormItem>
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
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : 'Add Payment'}
        </Button>
      </form>
    </Form>
  );
}


export default function AdminPaymentsPage() {
  const { t } = useTranslation('admin.payments');
  const [open, setOpen] = useState(false);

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
                    <Button size="sm"><PlusCircle className="mr-2" /> Add Payment</Button>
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
              <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No payments to display.
                  </TableCell>
              </TableRow>
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
