
'use client';

import { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, AlertCircle, Info, MoreHorizontal, Shield } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const paymentSchema = z.object({
    userId: z.string().min(1, 'User ID is required.'),
    subscriptionId: z.string().optional(),
    amount: z.coerce.number().positive('Amount must be a positive number.'),
    currency: z.string().default('eur'),
    status: z.enum(['succeeded', 'pending', 'failed']),
    gateway: z.string().min(1, 'Gateway is required.'),
});

function NewPaymentForm({ onFormSubmit }: { onFormSubmit: () => void }) {
    const [loading, setLoading] = useState(false);
    const firestore = useFirestore();
    const { toast } = useToast();
    const { t } = useTranslation('admin');

    const form = useForm<z.infer<typeof paymentSchema>>({
        resolver: zodResolver(paymentSchema),
        defaultValues: {
            userId: '',
            subscriptionId: '',
            amount: 0,
            currency: 'eur',
            status: 'succeeded',
            gateway: 'manual'
        },
    });

    async function onSubmit(values: z.infer<typeof paymentSchema>) {
        if (!firestore) return;
        setLoading(true);
        try {
            await addDoc(collection(firestore, 'payments'), {
                ...values,
                createdDate: serverTimestamp(),
            });
            toast({ title: t('payments.toast.successTitle'), description: t('payments.toast.successDescription') });
            onFormSubmit();
            form.reset();
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('payments.toast.errorTitle'), description: error.message || t('payments.toast.errorDescription') });
        } finally {
            setLoading(false);
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="userId" render={({ field }) => (
                    <FormItem><FormLabel>{t('payments.form.userId')}</FormLabel><FormControl><Input placeholder={t('payments.form.userIdPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="subscriptionId" render={({ field }) => (
                    <FormItem><FormLabel>{t('payments.form.subscriptionId')}</FormLabel><FormControl><Input placeholder={t('payments.form.subscriptionIdPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="amount" render={({ field }) => (
                    <FormItem><FormLabel>{t('payments.form.amount')}</FormLabel><FormControl><Input type="number" placeholder={t('payments.form.amountPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="currency" render={({ field }) => (
                    <FormItem><FormLabel>{t('payments.form.currency')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="status" render={({ field }) => (
                    <FormItem><FormLabel>{t('payments.form.status')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                            <SelectContent>
                                <SelectItem value="succeeded">{t('payments.statuses.succeeded')}</SelectItem>
                                <SelectItem value="pending">{t('payments.statuses.pending')}</SelectItem>
                                <SelectItem value="failed">{t('payments.statuses.failed')}</SelectItem>
                            </SelectContent>
                        </Select>
                    <FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="gateway" render={({ field }) => (
                    <FormItem><FormLabel>{t('payments.form.gateway')}</FormLabel><FormControl><Input placeholder={t('payments.form.gatewayPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" disabled={loading} className="w-full">
                    {loading ? <Loader2 className="animate-spin" /> : t('payments.form.addButton')}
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

export default function AdminPaymentsPage() {
    const { t } = useTranslation('admin');
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [openNewPayment, setOpenNewPayment] = useState(false);

    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
    const isAdmin = userProfile?.roleId === 'admin';
    const isLoadingPermissions = isUserLoading || isProfileLoading;
    
    const paymentsQuery = useMemoFirebase(() => {
        if (!firestore || !isAdmin) return null;
        return query(collection(firestore, 'payments'), orderBy('createdDate', 'desc'));
    }, [firestore, isAdmin]);
    const { data: payments, isLoading: paymentsLoading, error } = useCollection(paymentsQuery);

    const handleFormSubmit = () => {
      setOpenNewPayment(false);
    };

    if(isLoadingPermissions) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
    }

    if (!isAdmin) {
        return (
            <Card className="w-full max-w-lg text-center mx-auto">
                <CardHeader>
                    <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
                        <Shield className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="pt-4">{t('payments.permissionDenied.title')}</CardTitle>
                    <CardDescription>{t('payments.permissionDenied.description')}</CardDescription>
                </CardHeader>
            </Card>
        );
    }
    
    const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
        succeeded: 'default',
        pending: 'secondary',
        failed: 'destructive',
    };

    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between">
                <div>
                    <CardTitle>{t('payments.title')}</CardTitle>
                    <CardDescription>{t('payments.description')}</CardDescription>
                </div>
                 <Dialog open={openNewPayment} onOpenChange={setOpenNewPayment}>
                    <DialogTrigger asChild>
                        <Button size="sm"><PlusCircle className="mr-2"/> {t('payments.addPaymentButton')}</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('payments.dialog.title')}</DialogTitle>
                            <DialogDescription>{t('payments.dialog.description')}</DialogDescription>
                        </DialogHeader>
                        <NewPaymentForm onFormSubmit={handleFormSubmit} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                 {error && (
                    <Alert variant="destructive" className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>{t('payments.errorLoadingTitle')}</AlertTitle>
                        <AlertDescription>{t('payments.errorLoadingDescription')}</AlertDescription>
                    </Alert>
                )}
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('payments.table.user')}</TableHead>
                            <TableHead>{t('payments.table.amount')}</TableHead>
                            <TableHead>{t('payments.table.status')}</TableHead>
                            <TableHead>{t('payments.table.date')}</TableHead>
                            <TableHead>{t('payments.table.transactionId')}</TableHead>
                            <TableHead><span className="sr-only">{t('payments.actions')}</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paymentsLoading ? (
                            <TableRow><TableCell colSpan={6} className="h-24 text-center"><Loader2 className="animate-spin" /></TableCell></TableRow>
                        ) : payments && payments.length > 0 ? (
                            payments.map((p: any) => (
                                <TableRow key={p.id}>
                                    <TableCell className="font-medium">
                                        <UserCell userId={p.userId} />
                                    </TableCell>
                                    <TableCell>{(p.amount / 100).toFixed(2)} {p.currency.toUpperCase()}</TableCell>
                                    <TableCell><Badge variant={statusVariantMap[p.status]}>{t(`payments.statuses.${p.status}`)}</Badge></TableCell>
                                    <TableCell>{p.createdDate ? new Date(p.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                    <TableCell className="font-code truncate max-w-xs">{p.id}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal /></Button></DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem>{t('payments.viewDetails')}</DropdownMenuItem>
                                                <DropdownMenuItem>{t('payments.issueRefund')}</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                         <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">
                                {t('payments.noPayments')}
                            </TableCell>
                        </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
