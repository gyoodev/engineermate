
'use client';

import { useState, useMemo, memo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, orderBy, where, doc, setDoc, deleteDoc, writeBatch, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, Flag, Eye, CheckCircle, AlertCircle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';

const getInitials = (name: string) => {
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

// Memoized component to fetch and display author details
const AuthorCell = memo(({ authorId }: { authorId: string }) => {
    const firestore = useFirestore();
    const { t } = useTranslation('moderator');
    const authorRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', authorId) : null, [firestore, authorId]);
    const { data: author, isLoading, error } = useDoc(authorRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    }
    
    if (error || !author) {
        return <div className="flex items-center gap-2"><span>{t('reports.deletedUser')}</span></div>;
    }

    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
                {author?.photoURL && <AvatarImage src={author.photoURL} />}
                <AvatarFallback className="text-xs">
                    {author?.name ? getInitials(author.name) : 'U'}
                </AvatarFallback>
            </Avatar>
            <span>{author?.name || t('reports.unknownUser')}</span>
        </div>
    )
});
AuthorCell.displayName = 'AuthorCell';


export default function ReportManagerPage() {
    const firestore = useFirestore();
    const { t } = useTranslation('moderator');
    const { toast } = useToast();
    const { user } = useUser();

    // The query depends on the user being an admin.
    const reportsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'reports'), orderBy('createdDate', 'desc'));
    }, [firestore]);

    const { data: reports, isLoading, error } = useCollection(reportsQuery);

    const handleResolveReport = async (reportId: string) => {
        if (!firestore) return;
        try {
            await updateDoc(doc(firestore, 'reports', reportId), { status: 'resolved' });
            toast({ title: t('reports.toast.resolveSuccessTitle'), description: t('reports.toast.resolveSuccessDescription') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('reports.toast.resolveErrorTitle'), description: error.message });
        }
    };
    
     // If there's an error fetching reports after confirming admin status.
    if (error) {
        return (
            <Card className="w-full max-w-lg text-center mx-auto">
                <CardHeader>
                    <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
                        <AlertCircle className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="pt-4">{t('reports.errorLoadingTitle')}</CardTitle>
                    <CardDescription>{t('reports.errorLoadingDescription')}</CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('reports.title')}</CardTitle>
                <CardDescription>{t('reports.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('reports.table.content')}</TableHead>
                                <TableHead>{t('reports.table.type')}</TableHead>
                                <TableHead>{t('reports.table.reason')}</TableHead>
                                <TableHead>{t('reports.table.reporter')}</TableHead>
                                <TableHead>{t('reports.table.date')}</TableHead>
                                <TableHead>{t('reports.table.status')}</TableHead>
                                <TableHead><span className="sr-only">{t('reports.actions.title')}</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reports && reports.length > 0 ? (
                                reports.map(report => (
                                <TableRow key={report.id}>
                                    <TableCell className="font-medium">
                                        <Button variant="link" asChild className="p-0 h-auto">
                                            <Link href={`/community/${report.threadId}`} target="_blank">{report.contentId}</Link>
                                        </Button>
                                    </TableCell>
                                    <TableCell><Badge variant="secondary">{report.type}</Badge></TableCell>
                                    <TableCell className="max-w-xs truncate">{report.reason}</TableCell>
                                    <TableCell><AuthorCell authorId={report.reporterId} /></TableCell>
                                    <TableCell>{report.createdDate ? new Date(report.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                    <TableCell><Badge variant={report.status === 'resolved' ? 'default' : 'destructive'}>{report.status}</Badge></TableCell>
                                    <TableCell className="text-right">
                                         <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem asChild><Link href={`/community/${report.threadId}`} target="_blank"><Eye className="mr-2" />{t('reports.actions.viewContent')}</Link></DropdownMenuItem>
                                                {report.status === 'pending' && (
                                                    <DropdownMenuItem onClick={() => handleResolveReport(report.id)}>
                                                        <CheckCircle className="mr-2" />
                                                        {t('reports.actions.resolve')}
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                         </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">
                                        {t('reports.noReports')}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}
