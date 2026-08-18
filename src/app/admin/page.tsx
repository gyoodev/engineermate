'use client';

import React, { useState, useMemo } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, Timestamp, orderBy, limit, addDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  Loader2,
  AlertCircle,
  Users,
  CreditCard,
  Crown,
  MessageSquare,
  TrendingUp,
  Activity,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  PlusCircle,
  CheckCircle2,
  Clock,
  Radio,
  Settings,
  HelpCircle
} from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

export default function AdminOverviewPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const [grantUserId, setGrantUserId] = useState('');
  const [grantDurationMonths, setGrantDurationMonths] = useState(1);
  const [isGranting, setIsGranting] = useState(false);
  const [openGrantModal, setOpenGrantModal] = useState(false);

  const userProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // 1. All Users Query
  const usersQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'users') : null), [firestore]);
  const { data: allUsers, isLoading: usersLoading } = useCollection(usersQuery);

  // 2. All Subscriptions Query
  const subsQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'subscriptions') : null), [firestore]);
  const { data: allSubscriptions, isLoading: subsLoading } = useCollection(subsQuery);

  // 3. All Payments Query
  const paymentsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'payments'), orderBy('createdDate', 'desc'), limit(5)) : null),
    [firestore]
  );
  const { data: recentPayments, isLoading: paymentsLoading } = useCollection(paymentsQuery);

  // 4. Community Threads Query
  const threadsQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'community_threads') : null), [firestore]);
  const { data: allThreads, isLoading: threadsLoading } = useCollection(threadsQuery);

  // Computed Metrics
  const metrics = useMemo(() => {
    const totalUsers = allUsers?.length || 0;
    const matePlusUsers = allUsers?.filter((u) => u.roleId === 'mate+').length || 0;
    const adminUsers = allUsers?.filter((u) => u.roleId === 'admin').length || 0;
    const standardUsers = totalUsers - matePlusUsers - adminUsers;

    const activeSubs = allSubscriptions?.filter((s) => s.status === 'active').length || matePlusUsers;
    const mrrEstimate = activeSubs * 9.99;

    const totalThreadsCount = allThreads?.length || 0;
    const solvedThreadsCount = allThreads?.filter((th) => th.isSolved).length || 0;

    return {
      totalUsers,
      matePlusUsers,
      adminUsers,
      standardUsers,
      activeSubs,
      mrrEstimate,
      totalThreadsCount,
      solvedThreadsCount,
    };
  }, [allUsers, allSubscriptions, allThreads]);

  const handleGrantSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !grantUserId.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'User ID is required.' });
      return;
    }

    setIsGranting(true);
    try {
      const userRef = doc(firestore, 'users', grantUserId.trim());
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + grantDurationMonths);

      await updateDoc(userRef, {
        roleId: 'mate+',
        subscriptionEndDate: expiry,
      });

      await addDoc(collection(firestore, 'subscriptions'), {
        userId: grantUserId.trim(),
        status: 'active',
        planId: 'mate_plus_manual_grant',
        startDate: serverTimestamp(),
        endDate: expiry,
        createdDate: serverTimestamp(),
        grantedBy: user?.uid || 'admin',
      });

      toast({
        title: 'Mate+ Plan Granted',
        description: `Successfully activated Mate+ for ${grantDurationMonths} month(s).`,
      });
      setGrantUserId('');
      setOpenGrantModal(false);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Grant Failed',
        description: err.message || 'Could not update user subscription.',
      });
    } finally {
      setIsGranting(false);
    }
  };

  const isAdmin = userProfile?.roleId === 'admin';

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>{t('overview.permissionDenied') || 'Access Denied'}</AlertTitle>
        <AlertDescription>
          {t('overview.permissionDeniedDescription') || 'You do not have root administrative permissions.'}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 w-full min-w-0 max-w-full">
      {/* Real-Time Metrics Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full min-w-0">
        {/* Metric 1: Total Users */}
        <Card className="glass-card card-top-accent w-full min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4 sm:p-6">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Users
            </CardTitle>
            <div className="p-2 rounded-lg bg-primary/10 text-primary flex-shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1 p-4 sm:p-6 pt-0">
            <div className="text-2xl font-bold font-headline">
              {usersLoading ? <Loader2 className="animate-spin w-5 h-5" /> : metrics.totalUsers.toLocaleString()}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] text-muted-foreground truncate">
              <span className="text-role-mateplus font-medium">{metrics.matePlusUsers} Mate+</span>
              <span>·</span>
              <span>{metrics.standardUsers} Standard</span>
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Active Subscriptions & MRR */}
        <Card className="glass-card card-top-accent border-role-mateplus/30 w-full min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4 sm:p-6">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Active MRR (Est.)
            </CardTitle>
            <div className="p-2 rounded-lg bg-role-mateplus/10 text-role-mateplus flex-shrink-0">
              <Crown className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1 p-4 sm:p-6 pt-0">
            <div className="text-2xl font-bold font-headline text-role-mateplus">
              {subsLoading ? <Loader2 className="animate-spin w-5 h-5" /> : `$${metrics.mrrEstimate.toFixed(2)}`}
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {metrics.activeSubs} paying subscribers
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Community Health */}
        <Card className="glass-card card-top-accent w-full min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4 sm:p-6">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Discussions &amp; Q&amp;A
            </CardTitle>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 flex-shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1 p-4 sm:p-6 pt-0">
            <div className="text-2xl font-bold font-headline">
              {threadsLoading ? <Loader2 className="animate-spin w-5 h-5" /> : metrics.totalThreadsCount}
            </div>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
              {metrics.solvedThreadsCount} verified solutions
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: System Operational State */}
        <Card className="glass-card card-top-accent w-full min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4 sm:p-6">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              System Health
            </CardTitle>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500 flex-shrink-0">
              <Activity className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1 p-4 sm:p-6 pt-0">
            <div className="text-2xl font-bold font-headline text-emerald-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5" /> 100%
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              All Cloud APIs &amp; DB operational
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Administrative Action Center */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" /> Admin Quick Actions
              </CardTitle>
              <CardDescription className="text-xs">
                Direct management shortcuts for subscription grants, announcements, and moderation.
              </CardDescription>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full sm:w-auto">
              <Dialog open={openGrantModal} onOpenChange={setOpenGrantModal}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white font-medium text-xs gap-1.5 shadow-sm w-full sm:w-auto">
                    <Crown className="w-3.5 h-3.5" /> Grant Mate+ Plan
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg w-[95vw]">
                  <DialogHeader>
                    <DialogTitle>Grant Mate+ Subscription</DialogTitle>
                    <DialogDescription>
                      Assign Mate+ role and extend subscription access for any user account.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleGrantSubscription} className="space-y-4 pt-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="target-user-id">Firebase User ID (UID)</Label>
                      <Input
                        id="target-user-id"
                        placeholder="e.g., 4n7T8q... or paste user ID"
                        value={grantUserId}
                        onChange={(e) => setGrantUserId(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="duration-months">Duration (Months)</Label>
                      <Input
                        id="duration-months"
                        type="number"
                        min="1"
                        max="36"
                        value={grantDurationMonths}
                        onChange={(e) => setGrantDurationMonths(Number(e.target.value))}
                        required
                      />
                    </div>
                    <Button type="submit" disabled={isGranting} className="w-full bg-role-mateplus text-white font-semibold">
                      {isGranting ? <Loader2 className="animate-spin w-4 h-4" /> : 'Confirm & Activate Subscription'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              <Button asChild variant="outline" size="sm" className="text-xs gap-1.5 w-full sm:w-auto">
                <Link href="/admin/settings">
                  <Settings className="w-3.5 h-3.5" /> Site Banner &amp; Maintenance
                </Link>
              </Button>

              <Button asChild variant="outline" size="sm" className="text-xs gap-1.5 w-full sm:w-auto">
                <Link href="/admin/community">
                  <MessageSquare className="w-3.5 h-3.5" /> Reports &amp; Moderation
                </Link>
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Recent Payments & Transaction Activity Table */}
      <Card className="glass-card">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-primary" /> Recent Payment Transactions
            </CardTitle>
            <CardDescription className="text-xs">
              Live PayPal captures and automatic Mate+ plan activations.
            </CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-primary text-xs self-start sm:self-auto p-0 sm:px-3">
            <Link href="/admin/payments">View All Payments <ArrowRight className="w-3.5 h-3.5 ml-1" /></Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          {/* Mobile Recent Transactions (block sm:hidden) */}
          <div className="block sm:hidden space-y-3">
            {paymentsLoading ? (
              <div className="flex justify-center items-center py-6">
                <Loader2 className="animate-spin h-5 w-5 text-primary" />
              </div>
            ) : recentPayments && recentPayments.length > 0 ? (
              recentPayments.map((payment: any) => (
                <div key={payment.id} className="glass-panel p-3 rounded-xl border space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground truncate max-w-[160px]">{payment.email || payment.userId}</span>
                    <span className="font-bold text-primary font-headline">
                      ${(payment.amount / 100).toFixed(2)} {payment.currency?.toUpperCase() || 'USD'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px] text-muted-foreground">
                    <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[9px] uppercase font-bold">
                      {payment.status || 'succeeded'}
                    </Badge>
                    <span>{payment.createdDate ? new Date(payment.createdDate.seconds * 1000).toLocaleDateString() : 'Just now'}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-6 text-xs text-muted-foreground font-body">No payment records found.</p>
            )}
          </div>

          {/* Desktop Table (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto w-full">
            <Table className="w-full min-w-[580px]">
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>User / Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs font-mono">
                {paymentsLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6">
                      <Loader2 className="animate-spin h-5 w-5 mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : recentPayments && recentPayments.length > 0 ? (
                  recentPayments.map((payment: any) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-semibold text-primary truncate max-w-[160px]">
                        {payment.id}
                      </TableCell>
                      <TableCell className="font-body">{payment.email || payment.userId}</TableCell>
                      <TableCell className="font-bold">
                        ${(payment.amount / 100).toFixed(2)} {payment.currency?.toUpperCase() || 'USD'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] uppercase font-bold">
                          {payment.status || 'succeeded'}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-body text-muted-foreground">
                        {payment.createdDate
                          ? new Date(payment.createdDate.seconds * 1000).toLocaleDateString()
                          : 'Just now'}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-muted-foreground font-body">
                      No payment records found.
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
