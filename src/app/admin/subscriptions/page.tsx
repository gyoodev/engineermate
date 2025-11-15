
'use client';

import { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc, updateDoc, addDoc, serverTimestamp, where, Timestamp } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, AlertCircle, Info, MoreHorizontal, CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


type Subscription = {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'canceled' | 'past_due';
  startDate: Timestamp;
  endDate: Timestamp;
};

const addSubSchema = z.object({
  userId: z.string().min(1, 'User ID is required.'),
  duration: z.coerce.number().min(1, 'Duration must be at least 1 month.').max(24, 'Duration cannot exceed 24 months.'),
});

function NewSubscriptionForm({ onFormSubmit }: { onFormSubmit: () => void }) {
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
      const subRef = collection(firestore, 'subscriptions');
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(startDate.getMonth() + values.duration);

      await updateDoc(userRef, { roleId: 'mate+' });
      await addDoc(subRef, {
        userId: values.userId,
        planId: 'mateplus',
        status: 'active',
        startDate: serverTimestamp(),
        endDate: endDate,
      });

      toast({ title: t('subscriptions.toast.successTitle'), description: t('subscriptions.toast.successDescription') });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('subscriptions.toast.errorTitle'), description: error.message || t('subscriptions.toast.errorDescription') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="userId" render={({ field }) => (
          <FormItem><FormLabel>{t('subscriptions.form.userId')}</FormLabel><FormControl><Input placeholder={t('subscriptions.form.userIdPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="duration" render={({ field }) => (
          <FormItem><FormLabel>{t('subscriptions.form.duration')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : t('subscriptions.form.addButton')}
        </Button>
      </form>
    </Form>
  );
}

const editSubSchema = z.object({
  status: z.enum(['active', 'canceled', 'past_due']),
  startDate: z.date(),
  endDate: z.date(),
});

function EditSubscriptionDialog({ subscription, onOpenChange }: { subscription: Subscription, onOpenChange: (open: boolean) => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const form = useForm<z.infer<typeof editSubSchema>>({
    resolver: zodResolver(editSubSchema),
    defaultValues: {
      status: subscription.status,
      startDate: subscription.startDate.toDate(),
      endDate: subscription.endDate.toDate(),
    },
  });

  async function onSubmit(values: z.infer<typeof editSubSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const subRef = doc(firestore, 'subscriptions', subscription.id);
      await updateDoc(subRef, {
        status: values.status,
        startDate: Timestamp.fromDate(values.startDate),
        endDate: Timestamp.fromDate(values.endDate),
      });

      if (values.status !== 'active' && subscription.status === 'active') {
         await updateDoc(doc(firestore, 'users', subscription.userId), { roleId: 'user' });
      } else if (values.status === 'active' && subscription.status !== 'active') {
         await updateDoc(doc(firestore, 'users', subscription.userId), { roleId: 'mate+' });
      }
      
      toast({ title: t('subscriptions.toast.updateSuccessTitle'), description: t('subscriptions.toast.updateSuccessDescription') });
      onOpenChange(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('subscriptions.toast.updateErrorTitle'), description: error.message || t('subscriptions.toast.updateErrorDescription') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t('subscriptions.details.editTitle')}</DialogTitle>
        <DialogDescription>{t('subscriptions.details.editDescription', { userId: subscription.userId })}</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('subscriptions.table.status')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="active">{t('subscriptions.statuses.active')}</SelectItem>
                    <SelectItem value="canceled">{t('subscriptions.statuses.canceled')}</SelectItem>
                    <SelectItem value="past_due">{t('subscriptions.statuses.past_due')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t('subscriptions.details.startDate')}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>{t('subscriptions.details.pickDate')}</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>{t('subscriptions.details.endDate')}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>{t('subscriptions.details.pickDate')}</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="animate-spin" /> : t('subscriptions.details.saveChanges')}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}

const getInitials = (name: string) => {
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

const UserCell = memo(({ userId }: { userId: string }) => {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const { data: user, isLoading, error } = useDoc(userRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    }
    
    if (error || !user) {
        return <div className="flex items-center gap-2 font-code text-xs"><span>{userId}</span></div>;
    }

    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
                {user?.photoURL && <AvatarImage src={user.photoURL} />}
                <AvatarFallback className="text-xs">
                    {user?.name ? getInitials(user.name) : 'U'}
                </AvatarFallback>
            </Avatar>
            <span>{user?.name || 'Unknown User'}</span>
        </div>
    )
});
UserCell.displayName = 'UserCell';


function SubscriptionTable({ subscriptions, isLoading }: { subscriptions: Subscription[], isLoading: boolean }) {
  const { t } = useTranslation('admin');
  const { toast } = useToast();
  const firestore = useFirestore();
  const [openEdit, setOpenEdit] = useState(false);
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);

  const handleCancelSubscription = async (subId: string, userId: string) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'subscriptions', subId), { status: 'canceled' });
      await updateDoc(doc(firestore, 'users', userId), { roleId: 'user' });
      toast({ title: t('subscriptions.toast.cancelSuccessTitle'), description: t('subscriptions.toast.cancelSuccessDescription') });
    } catch (e: any) {
      toast({ variant: 'destructive', title: t('subscriptions.toast.cancelErrorTitle'), description: e.message });
    }
  };

  const handleEditClick = (sub: Subscription) => {
    setSelectedSub(sub);
    setOpenEdit(true);
  }

  const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
    active: 'default',
    canceled: 'secondary',
    past_due: 'destructive',
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('subscriptions.table.user')}</TableHead>
            <TableHead>{t('subscriptions.table.plan')}</TableHead>
            <TableHead>{t('subscriptions.table.status')}</TableHead>
            <TableHead>{t('subscriptions.table.endDate')}</TableHead>
            <TableHead><span className="sr-only">{t('layout.nav.actions')}</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="animate-spin" /></TableCell></TableRow>
          ) : subscriptions && subscriptions.length > 0 ? (
            subscriptions.map((sub: Subscription) => (
              <TableRow key={sub.id}>
                <TableCell className="font-medium">
                    <UserCell userId={sub.userId} />
                </TableCell>
                <TableCell><Badge>{t(`subscriptions.plans.${sub.planId}`)}</Badge></TableCell>
                <TableCell><Badge variant={statusVariantMap[sub.status]}>{t(`subscriptions.statuses.${sub.status}`)}</Badge></TableCell>
                <TableCell>{sub.endDate ? new Date(sub.endDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                <TableCell className="text-right">
                  <AlertDialog>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleEditClick(sub)}>{t('subscriptions.details.editTitle')}</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {sub.status === 'active' && (
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem className="text-destructive" onSelect={e => e.preventDefault()}>{t('subscriptions.cancelSubscription')}</DropdownMenuItem>
                          </AlertDialogTrigger>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('subscriptions.cancelDialog.title')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('subscriptions.cancelDialog.description')}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t('subscriptions.cancelDialog.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleCancelSubscription(sub.id, sub.userId)}>{t('subscriptions.cancelDialog.confirm')}</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center">{t('subscriptions.noSubscriptionsInStatus')}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {selectedSub && (
        <Dialog open={openEdit} onOpenChange={setOpenEdit}>
          <EditSubscriptionDialog subscription={selectedSub} onOpenChange={setOpenEdit} />
        </Dialog>
      )}
    </>
  );
}

export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin');
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [openNewSub, setOpenNewSub] = useState(false);

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  const isAdmin = userProfile?.roleId === 'admin';
  const isLoadingPermissions = isUserLoading || isProfileLoading;
  
  const allSubsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'subscriptions'));
  }, [firestore, isAdmin]);

  const { data: allSubscriptions, isLoading: subsLoading, error } = useCollection<Subscription>(allSubsQuery);

  const { activeSubs, canceledSubs, pastDueSubs } = useMemo(() => {
    const active: Subscription[] = [];
    const canceled: Subscription[] = [];
    const pastDue: Subscription[] = [];
    
    if (allSubscriptions) {
      const now = new Date();
      allSubscriptions.forEach(sub => {
        if (sub.status === 'canceled') {
          canceled.push(sub);
        } else if (sub.endDate && sub.endDate.toDate() < now) {
          pastDue.push(sub);
        } else if (sub.status === 'active') {
          active.push(sub);
        } else {
            // Default to past due if status is unexpected but date is in the past
            pastDue.push(sub);
        }
      });
    }
    
    return { activeSubs: active, canceledSubs: canceled, pastDueSubs: pastDue };
  }, [allSubscriptions]);

  const handleFormSubmit = () => {
    setOpenNewSub(false);
  };
  
  if (isLoadingPermissions) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>;
  }

  if (!isAdmin) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>{t('subscriptions.permissionDenied.title')}</AlertTitle>
        <AlertDescription>{t('subscriptions.permissionDenied.description')}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>{t('subscriptions.title')}</CardTitle>
          <CardDescription>{t('subscriptions.description')}</CardDescription>
        </div>
        <Dialog open={openNewSub} onOpenChange={setOpenNewSub}>
          <DialogTrigger asChild>
            <Button size="sm"><PlusCircle className="mr-2" /> {t('subscriptions.addSubscriptionButton')}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('subscriptions.dialog.title')}</DialogTitle>
              <DialogDescription>{t('subscriptions.dialog.description')}</DialogDescription>
            </DialogHeader>
            <NewSubscriptionForm onFormSubmit={handleFormSubmit} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t('subscriptions.errorLoadingTitle')}</AlertTitle>
            <AlertDescription>{t('subscriptions.errorLoadingDescription')}</AlertDescription>
          </Alert>
        )}
        <Tabs defaultValue="active">
          <TabsList>
            <TabsTrigger value="active">{t('subscriptions.statuses.active')}</TabsTrigger>
            <TabsTrigger value="canceled">{t('subscriptions.statuses.canceled')}</TabsTrigger>
            <TabsTrigger value="past_due">{t('subscriptions.statuses.past_due')}</TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="mt-4">
            <SubscriptionTable subscriptions={activeSubs} isLoading={subsLoading} />
          </TabsContent>
          <TabsContent value="canceled" className="mt-4">
            <SubscriptionTable subscriptions={canceledSubs} isLoading={subsLoading} />
          </TabsContent>
          <TabsContent value="past_due" className="mt-4">
            <SubscriptionTable subscriptions={pastDueSubs} isLoading={subsLoading} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
