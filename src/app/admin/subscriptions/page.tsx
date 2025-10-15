
'use client';

import { memo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Star, MoreHorizontal, Loader2, AlertCircle, PlusCircle, Search } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, query, orderBy, setDoc, where, getDocs } from 'firebase/firestore';
import { useAdmin } from '@/context/admin-context';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { WithId } from '@/firebase/firestore/use-collection';

const newSubscriptionSchema = z.object({
  userId: z.string().min(1, 'Please find a user to assign the subscription to.'),
  planId: z.string().default('mateplus'),
  durationMonths: z.coerce.number().min(1).max(12),
});

function NewSubscriptionForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin.subscriptions');

  const [searchEmail, setSearchEmail] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [foundUser, setFoundUser] = useState<WithId<{name: string; email: string}> | null>(null);

  const form = useForm<z.infer<typeof newSubscriptionSchema>>({
    resolver: zodResolver(newSubscriptionSchema),
    defaultValues: {
      userId: '',
      planId: 'mateplus',
      durationMonths: 12,
    },
  });

  const handleUserSearch = async () => {
    if (!firestore || !searchEmail) return;
    setSearchLoading(true);
    setSearchError(null);
    setFoundUser(null);
    form.setValue('userId', '');

    try {
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where('email', '==', searchEmail.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setSearchError('No user found with that email address.');
      } else {
        const userDoc = querySnapshot.docs[0];
        const userData = { id: userDoc.id, ...userDoc.data() } as WithId<{name: string; email: string}>;
        setFoundUser(userData);
        form.setValue('userId', userData.id);
      }
    } catch (e: any) {
      setSearchError(e.message || 'An error occurred while searching.');
    } finally {
      setSearchLoading(false);
    }
  };


  async function onSubmit(values: z.infer<typeof newSubscriptionSchema>) {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firestore not available.' });
      return;
    }
    setLoading(true);
    try {
      const subId = doc(collection(firestore, 'subscriptions')).id;
      const subRef = doc(firestore, 'subscriptions', subId);

      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setMonth(startDate.getMonth() + values.durationMonths);

      await setDoc(subRef, {
        id: subId,
        userId: values.userId,
        planId: values.planId,
        status: 'active',
        startDate: startDate,
        endDate: endDate,
      });

      toast({ title: 'Success', description: 'Subscription created successfully.' });
      onFormSubmit();
      form.reset();
      setFoundUser(null);
      setSearchEmail('');
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message || 'Could not create subscription.' });
    } finally {
      setLoading(false);
    }
  }
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="user-search">Find User by Email</Label>
          <div className="flex gap-2">
            <Input
              id="user-search"
              placeholder="user@example.com"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
            />
            <Button type="button" onClick={handleUserSearch} disabled={searchLoading}>
              {searchLoading ? <Loader2 className="animate-spin" /> : <Search />}
            </Button>
          </div>
          {searchError && <p className="text-sm text-destructive">{searchError}</p>}
        </div>
        
        {foundUser && (
           <Card className="bg-muted/50">
             <CardContent className="p-3">
                 <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                        <AvatarImage src={`https://picsum.photos/seed/${foundUser.id}/40/40`} />
                        <AvatarFallback>{foundUser.name?.charAt(0) || 'U'}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-semibold">{foundUser.name}</p>
                        <p className="text-sm text-muted-foreground">{foundUser.email}</p>
                    </div>
                </div>
             </CardContent>
           </Card>
        )}
        
        <FormField
            control={form.control}
            name="userId"
            render={({ field }) => <FormItem><FormControl><Input type="hidden" {...field} /></FormControl><FormMessage/></FormItem>}
        />

        <FormField
          control={form.control}
          name="planId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Plan</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a plan" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="mateplus">{t('plans.mateplus')}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="durationMonths"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration</FormLabel>
              <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={String(field.value)}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select subscription duration" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(months => (
                    <SelectItem key={months} value={String(months)}>
                      {months} {months > 1 ? 'Months' : 'Month'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading || !foundUser} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : 'Create Subscription'}
        </Button>
      </form>
    </Form>
  )
}


const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  active: 'default',
  canceled: 'secondary',
  past_due: 'destructive',
};

const UserCell = memo(({ userId }: { userId: string }) => {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => (firestore && userId ? doc(firestore, 'users', userId) : null), [firestore, userId]);
    const { data: user, isLoading } = useDoc(userRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> <span>Loading...</span></div>;
    }

    return (
        <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
                <AvatarImage src={`https://picsum.photos/seed/${userId}/40/40`} />
                <AvatarFallback>{user?.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div className="font-medium">{user?.name || 'Unknown User'}</div>
        </div>
    );
});
UserCell.displayName = 'UserCell';

export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin.subscriptions');
  const firestore = useFirestore();
  const { isAdmin } = useAdmin();
  const [openNewSub, setOpenNewSub] = useState(false);

  const subscriptionsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'subscriptions'), orderBy('startDate', 'desc'));
  }, [firestore, isAdmin]);

  const { data: subscriptions, isLoading, error } = useCollection(subscriptionsQuery);

  const handleFormSubmit = () => {
    setOpenNewSub(false);
  }

  const renderContent = () => {
    if (!isAdmin && !isLoading) {
      return (
        <TableRow>
            <TableCell colSpan={5}>
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Permission Denied</AlertTitle>
                    <AlertDescription>
                        You do not have the required permissions to view this page.
                    </AlertDescription>
                </Alert>
            </TableCell>
        </TableRow>
      );
    }
    
    if (isLoading) {
       return (
            <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                </TableCell>
            </TableRow>
       );
    }

    if (error) {
        return (
            <TableRow>
                <TableCell colSpan={5}>
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>
                            Could not load subscriptions. You may not have the required permissions.
                        </AlertDescription>
                    </Alert>
                </TableCell>
            </TableRow>
        )
    }

    if (subscriptions && subscriptions.length > 0) {
        return subscriptions.map((sub) => (
            <TableRow key={sub.id}>
                <TableCell>
                     <UserCell userId={sub.userId} />
                </TableCell>
                 <TableCell>
                    <Badge variant="outline">{t(`plans.${sub.planId}`)}</Badge>
                </TableCell>
                <TableCell>
                    <Badge variant={statusVariantMap[sub.status] || 'secondary'}>
                        {t(`statuses.${sub.status}`)}
                    </Badge>
                </TableCell>
                <TableCell>{sub.startDate ? new Date(sub.startDate.seconds * 1000).toLocaleDateString() : '-'} - {sub.endDate ? new Date(sub.endDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                <TableCell>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">{t('toggleMenu')}</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                            <DropdownMenuItem>{t('viewDetails')}</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">{t('cancelSubscription')}</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </TableCell>
            </TableRow>
        ));
    }

    return (
        <TableRow>
            <TableCell colSpan={5} className="h-24 text-center">
                No subscriptions found.
            </TableCell>
        </TableRow>
    );
  }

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
          {isAdmin && (
             <Dialog open={openNewSub} onOpenChange={setOpenNewSub}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <PlusCircle className="mr-2" />
                  New Subscription
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Subscription</DialogTitle>
                  <DialogDescription>
                    Manually add a subscription for a user.
                  </DialogDescription>
                </DialogHeader>
                <NewSubscriptionForm onFormSubmit={handleFormSubmit} />
              </DialogContent>
            </Dialog>
          )}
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
              {renderContent()}
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
