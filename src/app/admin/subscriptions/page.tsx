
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
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + values.duration);

      await updateDoc(userRef, { 
          roleId: 'mate+',
          subscriptionEndDate: endDate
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

function UserTable({ users, isLoading, onEdit }: { users: any[], isLoading: boolean, onEdit: (user: any) => void }) {
  const { t } = useTranslation('admin');
  
  const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
    active: 'default',
    expired: 'destructive',
  };

  const getStatus = (user: any) => {
      if(user.roleId !== 'mate+') return 'N/A';
      if(user.subscriptionEndDate && user.subscriptionEndDate.toDate() < new Date()) {
          return 'expired';
      }
      return 'active';
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('subscriptions.table.user')}</TableHead>
          <TableHead>{t('subscriptions.table.status')}</TableHead>
          <TableHead>{t('subscriptions.table.endDate')}</TableHead>
          <TableHead><span className="sr-only">{t('layout.nav.actions')}</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow><TableCell colSpan={4} className="h-24 text-center"><Loader2 className="animate-spin" /></TableCell></TableRow>
        ) : users && users.length > 0 ? (
          users.map((user: any) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">
                  <UserCell userId={user.id} />
              </TableCell>
              <TableCell><Badge variant={statusVariantMap[getStatus(user)] || 'secondary'}>{t(`subscriptions.statuses.${getStatus(user)}`)}</Badge></TableCell>
              <TableCell>{user.subscriptionEndDate ? format(user.subscriptionEndDate.toDate(), "PPP") : '-'}</TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onEdit(user)}>
                    Edit
                </Button>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={4} className="h-24 text-center">{t('subscriptions.noSubscriptionsInStatus')}</TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}


export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin');
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [openNewSub, setOpenNewSub] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
  const isAdmin = userProfile?.roleId === 'admin';
  const isLoadingPermissions = isUserLoading || isProfileLoading;
  
  const subsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'users'), where('roleId', '==', 'mate+'));
  }, [firestore, isAdmin]);

  const { data: subscribedUsers, isLoading: subsLoading, error } = useCollection(subsQuery);
  
  const handleFormSubmit = () => {
    setOpenNewSub(false);
    setEditingUser(null);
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
        <Dialog open={openNewSub || !!editingUser} onOpenChange={(isOpen) => {
            if (!isOpen) {
                setOpenNewSub(false);
                setEditingUser(null);
            } else {
                 setOpenNewSub(true);
            }
        }}>
          <DialogTrigger asChild>
            <Button size="sm"><PlusCircle className="mr-2" /> {t('subscriptions.addSubscriptionButton')}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingUser ? t('subscriptions.details.editTitle') : t('subscriptions.dialog.title')}</DialogTitle>
              <DialogDescription>{editingUser ? `Editing subscription for ${editingUser.name}` : t('subscriptions.dialog.description')}</DialogDescription>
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
        <UserTable users={subscribedUsers || []} isLoading={subsLoading} onEdit={setEditingUser} />
      </CardContent>
    </Card>
  );
}
