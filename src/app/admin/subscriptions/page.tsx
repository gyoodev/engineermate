
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirestore } from '@/firebase';
import { addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Star, PlusCircle, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const newSubscriptionSchema = z.object({
  userId: z.string().min(1, 'User ID is required.'),
  planId: z.string().default('mateplus'),
  durationMonths: z.coerce.number().int().min(1).max(24),
  status: z.enum(['active', 'canceled', 'past_due']),
});

function NewSubscriptionForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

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
      
      toast({ title: 'Success!', description: 'The new subscription has been created.' });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not create the subscription.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="userId" render={({ field }) => (
          <FormItem><FormLabel>User ID</FormLabel><FormControl><Input placeholder="Enter the user's ID to grant subscription" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="planId" render={({ field }) => (
            <FormItem><FormLabel>Plan</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent><SelectItem value="mateplus">Mate+</SelectItem></SelectContent>
                </Select>
            <FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="durationMonths" render={({ field }) => (
            <FormItem><FormLabel>Duration (Months)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem><FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="canceled">Canceled</SelectItem>
                        <SelectItem value="past_due">Past Due</SelectItem>
                    </SelectContent>
                </Select>
            <FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : 'Add Subscription'}
        </Button>
      </form>
    </Form>
  );
}


export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin.subscriptions');
  const [open, setOpen] = useState(false);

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
                <Button size="sm"><PlusCircle className="mr-2" /> Add Subscription</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add Manual Subscription</DialogTitle>
                    <DialogDescription>
                        Manually create a new subscription for a user.
                    </DialogDescription>
                </DialogHeader>
                <NewSubscriptionForm onFormSubmit={() => setOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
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
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                        No subscriptions to display.
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
