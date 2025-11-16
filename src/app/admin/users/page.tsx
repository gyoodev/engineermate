
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, doc, where, addDoc, serverTimestamp, getDocs, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, AlertCircle, Info, UserX, UserCheck, ShieldQuestion } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/use-translation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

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


function UserActions({ targetUser }: { targetUser: any }) {
    const { t } = useTranslation('admin');
    const { toast } = useToast();
    const { user: currentUser } = useUser();
    const firestore = useFirestore();

    const [openWarning, setOpenWarning] = useState(false);
    const [loading, setLoading] = useState(false);

    const form = useForm<z.infer<typeof warningSchema>>({
        resolver: zodResolver(warningSchema),
        defaultValues: { reason: '' },
    });

    const handleRoleChange = async (newRole: string) => {
        if (!firestore) return;
        try {
            await updateDoc(doc(firestore, 'users', targetUser.id), { roleId: newRole });
            toast({ title: t('users.toast.roleUpdateSuccessTitle'), description: t('users.toast.roleUpdateSuccessDescription', { name: targetUser.name, role: newRole }) });
        } catch (e: any) {
            toast({ variant: 'destructive', title: t('users.toast.roleUpdateErrorTitle'), description: e.message });
        }
    };
    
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
            });
            toast({ title: t('users.toast.warningSuccessTitle'), description: t('users.toast.warningSuccessDescription', { name: targetUser.name }) });
            form.reset();
            setOpenWarning(false);
        } catch (error: any) {
             toast({ variant: 'destructive', title: t('users.toast.warningErrorTitle'), description: error.message });
        } finally {
            setLoading(false);
        }
    }

    return (
         <Dialog open={openWarning} onOpenChange={setOpenWarning}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuLabel>{t('users.actions')}</DropdownMenuLabel>
                    <DialogTrigger asChild>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}><UserX className="mr-2"/>{t('users.issueWarning')}</DropdownMenuItem>
                    </DialogTrigger>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleRoleChange('user')}><UserCheck className="mr-2"/>{t('users.setRoleUser')}</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleRoleChange('moderator')}><ShieldQuestion className="mr-2"/>{t('users.setRoleModerator')}</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleRoleChange('admin')}><ShieldQuestion className="mr-2"/>{t('users.setRoleAdmin')}</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('users.issueWarningTo', { name: targetUser.name })}</DialogTitle>
                    <DialogDescription>{t('users.issueWarningDescription')}</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onWarningSubmit)} className="space-y-4">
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
            </DialogContent>
         </Dialog>
    );
}

export default function AdminUsersPage() {
    const { t } = useTranslation('admin');
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);

    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

    const hasAccess = userProfile?.roleId === 'admin' || userProfile?.roleId === 'moderator';
    const isLoading = isUserLoading || isProfileLoading;

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firestore || searchTerm.trim() === '') return;

        setSearchLoading(true);
        try {
            const usersRef = collection(firestore, 'users');
            const q = query(usersRef, where('email', '==', searchTerm.trim()));
            const querySnapshot = await getDocs(q);
            const results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setSearchResults(results);
        } catch (error) {
            console.error("Error searching for user:", error);
        } finally {
            setSearchLoading(false);
        }
    };

    if (isLoading) {
      return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    if (!hasAccess) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('users.permissionDenied')}</AlertTitle>
                <AlertDescription>{t('users.permissionDeniedDescription')}</AlertDescription>
            </Alert>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('users.title')}</CardTitle>
                <CardDescription>{t('users.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSearch} className="flex gap-2 mb-4">
                    <Input
                        placeholder={t('users.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Button type="submit" disabled={searchLoading}>
                        {searchLoading ? <Loader2 className="animate-spin" /> : t('users.searchButton')}
                    </Button>
                </form>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('users.user')}</TableHead>
                            <TableHead>{t('users.email')}</TableHead>
                            <TableHead>{t('users.role')}</TableHead>
                            <TableHead>{t('users.jobType')}</TableHead>
                            <TableHead><span className="sr-only">{t('users.actions')}</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {searchLoading ? (
                             <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="animate-spin"/></TableCell></TableRow>
                        ) : searchResults.length > 0 ? (
                            searchResults.map(u => (
                                <TableRow key={u.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8">
                                                <AvatarImage src={u.photoURL} />
                                                <AvatarFallback>{u.name ? u.name.charAt(0) : 'U'}</AvatarFallback>
                                            </Avatar>
                                            <span>{u.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{u.email}</TableCell>
                                    <TableCell><Badge variant={roleVariantMap[u.roleId] || 'secondary'}>{roleNameMap[u.roleId] || 'User'}</Badge></TableCell>
                                    <TableCell>{u.jobType}</TableCell>
                                    <TableCell className="text-right">
                                        <UserActions targetUser={u}/>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    {t('users.userListingDisabled')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
