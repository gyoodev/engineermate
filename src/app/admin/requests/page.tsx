'use client';

import { useState, useMemo, memo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, Eye, CheckCircle, XCircle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';

const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

const UserCell = memo(({ userId }: { userId: string }) => {
    const firestore = useFirestore();
    const { t } = useTranslation('admin');
    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const { data: user, isLoading } = useDoc(userRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    }
    
    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
                {user?.photoURL && <AvatarImage src={user.photoURL} />}
                <AvatarFallback className="text-xs">{user?.name ? getInitials(user.name) : 'U'}</AvatarFallback>
            </Avatar>
            <span>{user?.name || t('users.unknownUser')}</span>
        </div>
    )
});
UserCell.displayName = 'UserCell';

export default function AdminRequestsPage() {
    const firestore = useFirestore();
    const { t } = useTranslation('admin');
    const { toast } = useToast();
    const [selectedRequest, setSelectedRequest] = useState<any | null>(null);

    const requestsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'information_requests'), orderBy('createdDate', 'desc'));
    }, [firestore]);

    const { data: requests, isLoading } = useCollection(requestsQuery);

    const handleStatusChange = async (requestId: string, status: 'resolved' | 'rejected') => {
        if (!firestore) return;
        try {
            await updateDoc(doc(firestore, 'information_requests', requestId), { status });
            toast({ title: t('requests.toast.statusUpdated') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: "Error", description: error.message });
        }
    };
    
    const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
        resolved: 'default',
        pending: 'secondary',
        rejected: 'destructive',
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('requests.title')}</CardTitle>
                <CardDescription>{t('requests.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                ) : (
                    <>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('requests.table.topic')}</TableHead>
                                    <TableHead>{t('requests.table.user')}</TableHead>
                                    <TableHead>{t('requests.table.date')}</TableHead>
                                    <TableHead>{t('requests.table.status')}</TableHead>
                                    <TableHead><span className="sr-only">Actions</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {requests && requests.length > 0 ? (
                                    requests.map(req => (
                                        <TableRow key={req.id}>
                                            <TableCell className="font-medium max-w-sm truncate">{req.topic}</TableCell>
                                            <TableCell><UserCell userId={req.userId} /></TableCell>
                                            <TableCell>{req.createdDate ? new Date(req.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                            <TableCell><Badge variant={statusVariantMap[req.status]}>{t(`requests.statuses.${req.status}`)}</Badge></TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent>
                                                        <DropdownMenuItem onSelect={() => setSelectedRequest(req)}>
                                                            <Eye className="mr-2 h-4 w-4" />{t('requests.actions.view')}
                                                        </DropdownMenuItem>
                                                        {req.status === 'pending' && (
                                                            <>
                                                                <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'resolved')}>
                                                                    <CheckCircle className="mr-2 h-4 w-4" />{t('requests.actions.resolve')}
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem onSelect={() => handleStatusChange(req.id, 'rejected')} className="text-destructive">
                                                                    <XCircle className="mr-2 h-4 w-4" />{t('requests.actions.reject')}
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">{t('requests.noRequests')}</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                        <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{t('requests.dialog.title')}</DialogTitle>
                                </DialogHeader>
                                {selectedRequest && (
                                    <div className="space-y-4">
                                        <div>
                                            <h3 className="text-sm font-semibold text-muted-foreground">{t('requests.dialog.topic')}</h3>
                                            <p>{selectedRequest.topic}</p>
                                        </div>
                                         <div>
                                            <h3 className="text-sm font-semibold text-muted-foreground">{t('requests.dialog.description')}</h3>
                                            <p className="whitespace-pre-wrap">{selectedRequest.description}</p>
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-semibold text-muted-foreground">{t('requests.table.user')}</h3>
                                            <UserCell userId={selectedRequest.userId} />
                                        </div>
                                    </div>
                                )}
                            </DialogContent>
                        </Dialog>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
