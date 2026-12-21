'use client';

import React, { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc, updateDoc, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  PlusCircle,
  AlertCircle,
  Crown,
  Shield,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Calendar
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const addSubSchema = z.object({
  userId: z.string().min(1, 'User ID is required.'),
  duration: z.coerce.number().min(1, 'Duration must be at least 1 month.').max(36, 'Duration cannot exceed 36 months.'),
});

function NewSubscriptionForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const ui = useUiText();
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const form = useForm<z.infer<typeof addSubSchema>>({
    resolver: zodResolver(addSubSchema),
    defaultValues: { userId: '', duration: 12 },
  });

  async function onSubmit(values: z.infer<typeof addSubSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const userRef = doc(firestore, 'users', values.userId);
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + values.duration);

      await updateDoc(userRef, {
        roleId: 'mate+',
        isMatePlus: true,
        subscriptionStatus: 'active',
        subscriptionEndDate: endDate,
      });

      await addDoc(collection(firestore, 'subscriptions'), {
        userId: values.userId,
        status: 'active',
        planId: 'mate_plus_manual_grant',
        startDate: serverTimestamp(),
        endDate: endDate,
        createdDate: serverTimestamp(),
      });

      toast({
        title: t('subscriptions.toast.successTitle') || 'Subscription Granted',
        description: t('subscriptions.toast.successDescription') || `Mate+ activated for ${values.duration} month(s).`,
      });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('subscriptions.toast.errorTitle') || 'Error',
        description: error.message || ui("Failed to update subscription."),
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
              <FormLabel>{ui("User UID in Firestore")}</FormLabel>
              <FormControl>
                <Input placeholder={ui("e.g., 4n7T8q... or paste user UID")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{ui("Duration (Months)")}</FormLabel>
              <FormControl>
                <Input type="number" min="1" max="36" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full bg-role-mateplus text-white font-semibold">
          {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : ui("Confirm & Grant Mate+")}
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

const UserCell = memo(({ userId }: { userId: string }) => {
  const firestore = useFirestore();
  const userRef = useMemoFirebase(() => (firestore ? doc(firestore, 'users', userId) : null), [firestore, userId]);
  const { data: user, isLoading } = useDoc(userRef);

  if (isLoading) {
    return <div className="flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /></div>;
  }

  return (
    <div className="flex items-center gap-2">
      <Avatar className="h-6 w-6">
        {user?.photoURL && <AvatarImage src={user.photoURL} />}
        <AvatarFallback className="text-[10px]">
          {user?.name ? getInitials(user.name) : 'U'}
        </AvatarFallback>
      </Avatar>
      <div className="leading-none truncate max-w-[140px]">
        <span className="font-semibold text-foreground">{user?.name || userId}</span>
        {user?.email && (
          <span className="text-[10px] text-muted-foreground block truncate">{user.email}</span>
        )}
      </div>
    </div>
  );
});
UserCell.displayName = 'UserCell';

export default function AdminSubscriptionsPage() {
  const ui = useUiText();
  const { t } = useTranslation('admin');
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [openNewSub, setOpenNewSub] = useState(false);
  React.useEffect(()=>{
    if(new URLSearchParams(location.search).get('grant')==='1') setOpenNewSub(true);
  },[]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isRunningWorker, setIsRunningWorker] = useState(false);

  const handleRunExpiryCheck = async () => {
    setIsRunningWorker(true);
    try {
      const {authFetch}=await import('@/lib/auth-fetch');
      const res = await authFetch('/api/cron/check-subscriptions', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: ui("Daily Expiry Check Completed"),
          description: `${ui("Checked:")} ${data.checkedActiveSubscriptions ?? 0} · ${ui("Accounts moved to free:")} ${data.revertedUsersCount ?? 0}`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: ui("Expiry Check Failed"),
          description: data.error || ui("Failed to execute expiry worker."),
        });
      }
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Network Error"), description: e.message });
    } finally {
      setIsRunningWorker(false);
    }
  };

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  const isAdmin = userProfile?.roleId === 'admin';

  const subsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'subscriptions'), orderBy('endDate', 'desc'));
  }, [firestore, isAdmin]);

  const { data: rawSubscriptions, isLoading: subsLoading, error } = useCollection(subsQuery);

  const filteredSubscriptions = useMemo(() => {
    if (!rawSubscriptions) return [];
    const now = new Date();
    return rawSubscriptions.filter((sub: any) => {
      const isExpired = sub.endDate ? (sub.endDate.toDate ? sub.endDate.toDate() < now : new Date(sub.endDate.seconds * 1000) < now) : false;
      const subStatus = isExpired ? 'expired' : 'active';
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' && !isExpired) || (statusFilter === 'expired' && isExpired);
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        sub.id?.toLowerCase().includes(q) ||
        sub.userId?.toLowerCase().includes(q) ||
        sub.planId?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [rawSubscriptions, statusFilter, searchQuery]);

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
          <CardTitle className="pt-4 text-xl">{ui("Access Denied")}</CardTitle>
          <CardDescription>{ui("You need administrator permissions to view subscriptions.")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="pb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Crown className="w-5 h-5 text-role-mateplus" /> {ui("Subscriptions Management")}
            </CardTitle>
            <CardDescription className="text-xs">
              {ui("Manage Mate+ recurring memberships and grant manual subscription overrides.")}
            </CardDescription>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={ui("Search user UID, plan...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-full bg-card/60 w-full"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 text-xs flex-1 sm:w-28 rounded-full">
                  <SelectValue placeholder={ui("Status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{ui("All Plans")}</SelectItem>
                  <SelectItem value="active">{ui("Active")}</SelectItem>
                  <SelectItem value="expired">{ui("Expired")}</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRunExpiryCheck}
                disabled={isRunningWorker}
                className="text-xs h-9 font-medium gap-1.5 rounded-full"
              >
                {isRunningWorker ? <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> : <Calendar className="w-3.5 h-3.5 text-primary" />}
                <span className="hidden sm:inline">{ui("Run Expiry Check")}</span>
                <span className="sm:hidden">{ui("Check")}</span>
              </Button>

              <Dialog open={openNewSub} onOpenChange={setOpenNewSub}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white text-xs h-9 font-medium gap-1.5 shadow-sm rounded-full whitespace-nowrap">
                    <PlusCircle className="w-3.5 h-3.5" /> {ui("Grant Plan")}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg w-[95vw]">
                  <DialogHeader>
                    <DialogTitle>{ui("Grant Mate+ Subscription")}</DialogTitle>
                    <DialogDescription>
                      {ui("Assign Mate+ role and extend subscription access for any user account.")}
                    </DialogDescription>
                  </DialogHeader>
                  <NewSubscriptionForm onFormSubmit={() => setOpenNewSub(false)} />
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
              <AlertTitle>{ui("Error Loading Subscriptions")}</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          {/* Mobile Subscription Cards (block sm:hidden) */}
          <div className="block sm:hidden space-y-3">
            {subsLoading ? (
              <div className="flex justify-center items-center py-10">
                <Loader2 className="animate-spin h-6 w-6 text-primary" />
              </div>
            ) : filteredSubscriptions.length > 0 ? (
              filteredSubscriptions.map((sub: any) => {
                const now = new Date();
                const end = sub.endDate ? (sub.endDate.toDate ? sub.endDate.toDate() : new Date(sub.endDate.seconds * 1000)) : null;
                const isExpired = end ? end < now : false;

                return (
                  <div key={sub.id} className="glass-panel p-3.5 rounded-xl border space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <UserCell userId={sub.userId} />
                      <Badge
                        variant="outline"
                        className={
                          !isExpired
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[9px] uppercase font-bold'
                            : 'bg-muted text-muted-foreground text-[9px] uppercase'
                        }
                      >
                        {!isExpired ? ui("Active") : ui("Expired")}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                      <span className="text-[11px] text-muted-foreground font-mono">{sub.planId || 'mate_plus_monthly'}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {end ? `Expires: ${format(end, 'PP')}` : ui("No expiry")}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center py-8 text-xs text-muted-foreground">{ui("No subscriptions found.")}</p>
            )}
          </div>

          {/* Desktop Table View (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto w-full">
            <Table className="w-full min-w-[650px]">
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead>{ui("User Account")}</TableHead>
                  <TableHead>{ui("Plan ID")}</TableHead>
                  <TableHead>{ui("Status")}</TableHead>
                  <TableHead>{ui("Expiration Date")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {subsLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      <Loader2 className="animate-spin h-6 w-6 mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : filteredSubscriptions.length > 0 ? (
                  filteredSubscriptions.map((sub: any) => {
                    const now = new Date();
                    const end = sub.endDate ? (sub.endDate.toDate ? sub.endDate.toDate() : new Date(sub.endDate.seconds * 1000)) : null;
                    const isExpired = end ? end < now : false;

                    return (
                      <TableRow key={sub.id} className="hover:bg-muted/40 font-mono">
                        <TableCell className="font-body font-medium">
                          <UserCell userId={sub.userId} />
                        </TableCell>
                        <TableCell className="text-muted-foreground font-body text-xs">
                          {sub.planId || 'mate_plus_monthly'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              !isExpired
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] uppercase font-bold'
                                : 'bg-muted text-muted-foreground text-[10px] uppercase'
                            }
                          >
                            {!isExpired ? ui("Active") : ui("Expired")}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-body text-muted-foreground">
                          {end ? format(end, 'PP') : '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground font-body">
                      {ui("No subscriptions found.")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
    </Card>
  );
}
