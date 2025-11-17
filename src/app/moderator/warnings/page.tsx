
'use client';

import { useState, useMemo, memo, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser } from '@/firebase';
import { collection, query, orderBy, doc, addDoc, serverTimestamp, deleteDoc, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, UserWarning, PlusCircle, ExternalLink, FileWarning, Trash2, ShieldCheck } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslation } from '@/hooks/use-translation';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

const roleVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  user: 'secondary',
  'mate+': 'default',
  moderator: 'default',
  admin: 'destructive',
};

const roleNameMap: { [key: string]: string } = {
    user: 'User',
    'mate+': 'Mate+',
    moderator: 'Moderator',
    admin: 'Admin',
};

const warningSchema = z.object({
    reason: z.string().min(10, 'Reason must be at least 10 characters long.'),
});

function AddWarningForm({ targetUser, onFormSubmit }: { targetUser: any, onFormSubmit: () => void }) {
    const { t } = useTranslation('admin');
    const { toast } = useToast();
    const { user: currentUser } = useUser();
    const firestore = useFirestore();

    const [loading, setLoading] = useState(false);

    const form = useForm<z.infer<typeof warningSchema>>({
        resolver: zodResolver(warningSchema),
        defaultValues: { reason: '' },
    });
    
    async function onWarningSubmit(values: z.infer<typeof warningSchema>) {
        if (!firestore || !currentUser) return;
        setLoading(true);
        try {
            const warningsCollection = collection(firestore, `users/${targetUser.id}/warnings`);
            await addDoc(warningsCollection, {
                userId: targetUser.id,
                moderatorId: currentUser.uid,
                reason: values.reason,
                createdDate: serverTimestamp(),
                status: 'active',
            });
            toast({ title: t('users.toast.warningSuccessTitle'), description: t('users.toast.warningSuccessDescription', { name: targetUser.name }) });
            form.reset();
            onFormSubmit();
        } catch (error: any) {
             toast({ variant: 'destructive', title: t('users.toast.warningErrorTitle'), description: error.message });
        } finally {
            setLoading(false);
        }
    }
     return (
         <Form {...form}>
            <form onSubmit={form.handleSubmit(onWarningSubmit)} className="space-y-4 pt-4">
                <FormField
                    control={form.control}
                    name="reason"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('users.warningReason')}</FormLabel>
                            <FormControl>
                                <Textarea placeholder={t('users.warningReasonPlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <Button type="submit" disabled={loading} className="w-full">
                    {loading ? <Loader2 className="animate-spin" /> : t('users.submitWarning')}
                </Button>
            </form>
        </Form>
     )
}


function UserWarningsDialog({ user, onOpenChange }: { user: any, onOpenChange: (open: boolean) => void }) {
    const firestore = useFirestore();
    const { t } = useTranslation('moderator');
    const [showAddWarning, setShowAddWarning] = useState(false);
    const { toast } = useToast();
    
    const warningsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, `users/${user.id}/warnings`), orderBy('createdDate', 'desc'));
    }, [firestore, user.id]);

    const { data: warnings, isLoading } = useCollection(warningsQuery);

    const onWarningAdded = () => {
        setShowAddWarning(false);
    }
    
    const handleForgiveWarning = async (warningId: string) => {
        if (!firestore) return;
        try {
            await updateDoc(doc(firestore, `users/${user.id}/warnings`, warningId), { status: 'forgiven' });
            toast({ title: "Warning Forgiven", description: "The warning status has been updated." });
        } catch (error: any) {
            toast({ variant: 'destructive', title: "Error", description: error.message });
        }
    };

    const handleRemoveWarning = async (warningId: string) => {
        if (!firestore) return;
        try {
            await deleteDoc(doc(firestore, `users/${user.id}/warnings`, warningId));
            toast({ title: "Warning Removed", description: "The warning has been permanently deleted." });
        } catch (error: any) {
            toast({ variant: 'destructive', title: "Error", description: error.message });
        }
    };

    const ModeratorCell = memo(({ moderatorId }: { moderatorId: string }) => {
        const moderatorRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', moderatorId) : null, [firestore, moderatorId]);
        const { data: moderator } = useDoc(moderatorRef);
        return <span>{moderator?.name || moderatorId}</span>
    });
    ModeratorCell.displayName = 'ModeratorCell';

    return (
        <DialogContent className="max-w-4xl">
            <DialogHeader>
                <DialogTitle>{t('warnings.title')} for {user.name}</DialogTitle>
                <DialogDescription>{t('warnings.description')}</DialogDescription>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-y-auto pr-2">
                {isLoading ? <Loader2 className="animate-spin" /> : warnings && warnings.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('warnings.table.reason')}</TableHead>
                                <TableHead>{t('warnings.table.issuedBy')}</TableHead>
                                <TableHead>{t('warnings.table.date')}</TableHead>
                                <TableHead>{t('warnings.table.status')}</TableHead>
                                <TableHead>{t('warnings.table.relatedContent')}</TableHead>
                                <TableHead><span className="sr-only">Actions</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {warnings.map((warning: any) => (
                                <TableRow key={warning.id}>
                                    <TableCell>{warning.reason}</TableCell>
                                    <TableCell><ModeratorCell moderatorId={warning.moderatorId} /></TableCell>
                                    <TableCell>{warning.createdDate ? new Date(warning.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                    <TableCell>
                                        <Badge variant={warning.status === 'forgiven' ? 'secondary' : 'default'}>
                                            {warning.status || 'active'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {warning.relatedContentPath && (
                                            <Button variant="link" asChild>
                                                <Link href={warning.relatedContentPath} target="_blank">
                                                    <ExternalLink className="mr-2 h-4 w-4" /> View
                                                </Link>
                                            </Button>
                                        )}
                                    </TableCell>
                                     <TableCell>
                                        <AlertDialog>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    {warning.status !== 'forgiven' && (
                                                        <DropdownMenuItem onClick={() => handleForgiveWarning(warning.id)}>
                                                            <ShieldCheck className="mr-2 h-4 w-4" /> Forgive Warning
                                                        </DropdownMenuItem>
                                                    )}
                                                     <AlertDialogTrigger asChild>
                                                         <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                                            <Trash2 className="mr-2 h-4 w-4" /> Remove Warning
                                                        </DropdownMenuItem>
                                                    </AlertDialogTrigger>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                             <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will permanently delete the warning. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleRemoveWarning(warning.id)}>
                                                        Yes, remove warning
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                    <p className="text-muted-foreground py-4 text-center">{t('warnings.noWarnings')}</p>
                )}
                 {showAddWarning && <AddWarningForm targetUser={user} onFormSubmit={onWarningAdded} />}
            </div>

            <div className="flex justify-end gap-2 pt-4">
                {!showAddWarning && (
                     <Button variant="outline" onClick={() => setShowAddWarning(true)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Issue New Warning
                    </Button>
                )}
                <DialogClose asChild>
                    <Button variant="secondary">Close</Button>
                </DialogClose>
            </div>
        </DialogContent>
    )
}

export default function WarningsPage() {
    const { t } = useTranslation('moderator');
    const firestore = useFirestore();
    const [selectedUser, setSelectedUser] = useState<any | null>(null);

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'users'), orderBy('name'));
    }, [firestore]);

    const { data: allUsers, isLoading } = useCollection(usersQuery);
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('warnings.title')}</CardTitle>
                <CardDescription>{t('warnings.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                ) : (
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>User</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead><span className="sr-only">Actions</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {allUsers && allUsers.length > 0 ? (
                                allUsers.map(user => (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={user.photoURL} />
                                                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                                                </Avatar>
                                                <span>{user.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell><Badge variant={roleVariantMap[user.roleId] || 'secondary'}>{roleNameMap[user.roleId] || 'User'}</Badge></TableCell>
                                        <TableCell className="text-right">
                                             <Button variant="ghost" size="sm" onClick={() => setSelectedUser(user)}>
                                                <FileWarning className="mr-2 h-4 w-4" /> View Warnings
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                 <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                     </Table>
                )}
                 <Dialog open={!!selectedUser} onOpenChange={(open) => {if (!open) setSelectedUser(null)}}>
                    {selectedUser && <UserWarningsDialog user={selectedUser} onOpenChange={(open) => {if (!open) setSelectedUser(null)}} />}
                </Dialog>
            </CardContent>
        </Card>
    )
}
