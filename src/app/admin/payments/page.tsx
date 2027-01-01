'use client';

import React, { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  PlusCircle,
  AlertCircle,
  Info,
  MoreHorizontal,
  Shield,
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Download,
  Filter,
  DollarSign,
  TrendingUp
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatPaymentAmount, paymentAmountCents } from '@/lib/payment-format';
import { PaymentSecurityDialog } from './security-dialog';

const paymentSchema = z.object({
  userId: z.string().min(1, 'User ID is required.'),
  subscriptionId: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  currency: z.string().default('eur'),
  status: z.enum(['succeeded', 'pending', 'failed']),
  gateway: z.string().min(1, 'Gateway is required.'),
});

function NewPaymentForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const ui = useUiText();
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      userId: '',
      subscriptionId: '',
      email: '',
      amount: 9.99,
      currency: 'eur',
      status: 'succeeded',
      gateway: 'manual',
    },
  });

  async function onSubmit(values: z.infer<typeof paymentSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const amountInCents = Math.round(values.amount * 100);
      await addDoc(collection(firestore, 'payments'), {
        ...values,
        platform: 'manual',
        verificationMethod: 'manual',
        amount: Number(values.amount.toFixed(2)),
        amountCents: amountInCents,
        amountValue: values.amount.toFixed(2),
        createdDate: serverTimestamp(),
      });
      toast({
        title: ui("Payment Recorded"),
        description: ui("Successfully added new payment entry to the database."),
      });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: error.message || ui("Failed to record manual payment."),
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="userId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{ui("User ID (UID)")}</FormLabel>
              <FormControl>
                <Input placeholder={ui("User UID in Firestore")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{ui("Customer Email (Optional)")}</FormLabel>
              <FormControl>
                <Input placeholder="customer@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{ui("Amount (€/USD)")}</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" placeholder="9.99" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{ui("Currency")}</FormLabel>
                <FormControl>
                  <Input placeholder="eur" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{ui("Status")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="succeeded">{ui("Succeeded")}</SelectItem>
                    <SelectItem value="pending">{ui("Pending")}</SelectItem>
                    <SelectItem value="failed">{ui("Failed")}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="gateway"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{ui("Gateway")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="paypal">PayPal</SelectItem>
                    <SelectItem value="manual">{ui("Manual Admin Entry")}</SelectItem>
                    <SelectItem value="bank_transfer">{ui("Bank Transfer")}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full font-semibold">
          {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : ui("Record Payment")}
        </Button>
      </form>
    </Form>
  );
}

const getInitials = (name: string) => {
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase();
};

const UserCell = memo(({ userId, fallbackEmail }: { userId: string; fallbackEmail?: string }) => {
  const firestore = useFirestore();
  const userRef = useMemoFirebase(() => (firestore ? doc(firestore, 'users', userId) : null), [firestore, userId]);
  const { data: user, isLoading } = useDoc(userRef);

  if (isLoading) {
    return <div className="flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /></div>;
  }

  const displayName = user?.name || fallbackEmail || userId;

  return (
    <div className="flex items-center gap-2">
      <Avatar className="h-6 w-6">
        {user?.photoURL && <AvatarImage src={user.photoURL} />}
        <AvatarFallback className="text-[10px]">
          {user?.name ? getInitials(user.name) : 'U'}
        </AvatarFallback>
      </Avatar>
      <div className="leading-none truncate max-w-[140px]">
        <span className="font-semibold text-foreground">{displayName}</span>
        {user?.email && user.name && (
          <span className="text-[10px] text-muted-foreground block truncate">{user.email}</span>
        )}
      </div>
    </div>
  );
});
UserCell.displayName = 'UserCell';

export default function AdminPaymentsPage() {
  const ui = useUiText();
  const { t } = useTranslation('admin');
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [openNewPayment, setOpenNewPayment] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [platform, setPlatform] = useState('all');
  const { t: securityText } = useTranslation('paymentSecurity');

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  const isAdmin = userProfile?.roleId === 'admin';

  const paymentsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'payments'), orderBy('createdDate', 'desc'));
  }, [firestore, isAdmin]);
  const { data: payments, isLoading: paymentsLoading, error } = useCollection(paymentsQuery);

  const filteredPayments = useMemo(() => {
    if (!payments) return [];
    return payments.filter((p: any) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesPlatform = platform === 'all' || p.platform === platform;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        p.id?.toLowerCase().includes(q) ||
        p.orderId?.toLowerCase().includes(q) ||
        p.userId?.toLowerCase().includes(q) ||
        [p.appVersion, p.productId, p.gateway, p.platform].some(v => v?.toLowerCase().includes(q)) ||
        p.email?.toLowerCase().includes(q);
      return matchesStatus && matchesPlatform && matchesSearch;
    });
  }, [payments, statusFilter, platform, searchQuery]);

  const summaryStats = useMemo(() => {
    if (!payments) return { totalVolume: 0, succeededCount: 0, paypalCount: 0 };
    let totalCents = 0;
    let succeeded = 0;
    let paypal = 0;

    payments.forEach((p: any) => {
      if (p.status === 'succeeded') {
        succeeded += 1;
        totalCents += paymentAmountCents(p);
      }
      if (p.gateway === 'paypal') paypal += 1;
    });

    return {
      totalVolume: totalCents / 100,
      succeededCount: succeeded,
      paypalCount: paypal,
    };
  }, [payments]);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex justify-center items-center h-64">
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
          <CardTitle className="pt-4 text-xl">{ui("Permission Denied")}</CardTitle>
          <CardDescription>{ui("You need administrator permissions to view payment ledger.")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Payments Metric Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass-card card-top-accent">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {ui("Total Volume Processed")}
            </CardTitle>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <DollarSign className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-headline text-primary">
              €{summaryStats.totalVolume.toFixed(2)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {ui("Across all succeeded transactions")}
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card card-top-accent">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {ui("Succeeded Transactions")}
            </CardTitle>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-headline text-emerald-600 dark:text-emerald-400">
              {summaryStats.succeededCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {ui("100% atomic ledger capture")}
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card card-top-accent">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {ui("PayPal Integrations")}
            </CardTitle>
            <div className="p-2 rounded-lg bg-role-mateplus/10 text-role-mateplus">
              <CreditCard className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-headline text-role-mateplus">
              {summaryStats.paypalCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {ui("Automated webhook & capture calls")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Payments Ledger Card */}
      <Card className="glass-card">
        <CardHeader className="pb-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" /> {ui("Payments Ledger")}
              </CardTitle>
              <CardDescription className="text-xs">
                PayPal · Google Play · {ui('Manual Admin Entry')}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <PaymentSecurityDialog />
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger aria-label={securityText('source')} className="h-9 w-32 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{securityText('source')}</SelectItem>
                  <SelectItem value="android">Android</SelectItem>
                  <SelectItem value="ios">iOS</SelectItem>
                  <SelectItem value="web">Web</SelectItem>
                  <SelectItem value="manual">{ui('Manual Admin Entry')}</SelectItem>
                </SelectContent>
              </Select>
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={ui("Search ID, email, UID...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs rounded-full bg-card/60 w-full"
                />
              </div>

              <div className="flex items-center gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 text-xs flex-1 sm:w-28 rounded-full">
                    <SelectValue placeholder={ui("Status")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{ui("All Status")}</SelectItem>
                    <SelectItem value="succeeded">{ui("Succeeded")}</SelectItem>
                    <SelectItem value="pending">{ui("Pending")}</SelectItem>
                    <SelectItem value="failed">{ui("Failed")}</SelectItem>
                  </SelectContent>
                </Select>

                <Dialog open={openNewPayment} onOpenChange={setOpenNewPayment}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="h-9 text-xs font-medium gap-1.5 shadow-sm whitespace-nowrap">
                      <PlusCircle className="w-3.5 h-3.5" /> {ui("Record Payment")}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{ui("Record Manual Payment")}</DialogTitle>
                      <DialogDescription>
                        {ui("Manually record a payment entry into the Firestore payments collection.")}
                      </DialogDescription>
                    </DialogHeader>
                    <NewPaymentForm onFormSubmit={() => setOpenNewPayment(false)} />
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{ui("Error Loading Payments")}</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          {/* Mobile Payment Cards View (block sm:hidden) */}
          <div className="block sm:hidden space-y-3">
            {paymentsLoading ? (
              <div className="flex justify-center items-center py-10">
                <Loader2 className="animate-spin h-6 w-6 text-primary" />
              </div>
            ) : filteredPayments && filteredPayments.length > 0 ? (
              filteredPayments.map((p: any) => (
                <div key={p.id} className="glass-panel p-3.5 rounded-xl border space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <UserCell userId={p.userId} fallbackEmail={p.email} />
                    <span className="font-bold text-sm text-foreground font-headline">
                       {formatPaymentAmount(p)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant="outline"
                        className={
                          p.status === 'succeeded'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[9px] uppercase font-bold'
                            : p.status === 'pending'
                            ? 'bg-amber-500/15 text-amber-600 border-amber-500/30 text-[9px] uppercase'
                            : 'bg-destructive/15 text-destructive border-destructive/30 text-[9px] uppercase'
                        }
                      >
                        {p.status}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground capitalize">{p.gateway || 'paypal'}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {p.createdDate ? new Date(p.createdDate.seconds * 1000).toLocaleDateString() : ui("Just now")}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground truncate">ID: {p.id}</p>
                  <PaymentSecurityDialog payment={p} />
                </div>
              ))
            ) : (
              <p className="text-center py-8 text-xs text-muted-foreground">{ui("No payment records found.")}</p>
            )}
          </div>

          {/* Desktop Table View (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto w-full">
            <Table className="w-full min-w-[680px]">
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead>{ui("Customer / User")}</TableHead>
                  <TableHead>{ui("Amount")}</TableHead>
                  <TableHead>{ui("Status")}</TableHead>
                  <TableHead>{ui("Gateway")}</TableHead>
                  <TableHead>{ui("Capture ID")}</TableHead>
                  <TableHead>{ui("Date")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {paymentsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="animate-spin h-6 w-6 mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : filteredPayments && filteredPayments.length > 0 ? (
                  filteredPayments.map((p: any) => (
                    <TableRow key={p.id} className="hover:bg-muted/40 font-mono">
                      <TableCell className="font-body font-medium">
                        <UserCell userId={p.userId} fallbackEmail={p.email} />
                      </TableCell>
                      <TableCell className="font-bold text-foreground font-headline">
                         {formatPaymentAmount(p)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            p.status === 'succeeded'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] uppercase font-bold'
                              : p.status === 'pending'
                              ? 'bg-amber-500/15 text-amber-600 border-amber-500/30 text-[10px] uppercase'
                              : 'bg-destructive/15 text-destructive border-destructive/30 text-[10px] uppercase'
                          }
                        >
                          {p.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize text-muted-foreground font-body">
                        <div className="mb-1">{p.gateway || 'paypal'}</div>
                        <PaymentSecurityDialog payment={p} />
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-primary truncate max-w-[140px]">
                        {p.id}
                      </TableCell>
                      <TableCell className="font-body text-muted-foreground">
                        {p.createdDate
                          ? new Date(p.createdDate.seconds * 1000).toLocaleDateString()
                          : ui("Just now")}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground font-body">
                      {ui("No payment records found.")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
