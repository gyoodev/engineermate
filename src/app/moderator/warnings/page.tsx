
'use client';

import { useState, useMemo, memo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collectionGroup, query, orderBy, doc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { useTranslation } from '@/hooks/use-translation';


const getInitials = (name: string) => {
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

const UserCell = memo(({ userId }: { userId: string }) => {
    const firestore = useFirestore();
    const { t } = useTranslation('moderator');
    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const { data: user, isLoading, error } = useDoc(userRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    }
    
    if (error || !user) {
        return <div className="flex items-center gap-2"><span>{t('warnings.unknownUser')}</span></div>;
    }

    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
                {user?.photoURL && <AvatarImage src={user.photoURL} />}
                <AvatarFallback className="text-xs">
                    {user?.name ? getInitials(user.name) : 'U'}
                </AvatarFallback>
            </Avatar>
            <span>{user?.name || t('warnings.unknownUser')}</span>
        </div>
    )
});
UserCell.displayName = 'UserCell';

export default function WarningsPage() {
    const { t } = useTranslation('moderator');
    const firestore = useFirestore();

    const warningsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collectionGroup(firestore, 'warnings'), orderBy('createdDate', 'desc'));
    }, [firestore]);

    const { data: warnings, isLoading } = useCollection(warningsQuery);
    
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
                                <TableHead>{t('warnings.table.user')}</TableHead>
                                <TableHead>{t('warnings.table.moderator')}</TableHead>
                                <TableHead>{t('warnings.table.reason')}</TableHead>
                                <TableHead>{t('warnings.table.date')}</TableHead>
                                <TableHead>{t('warnings.table.relatedContent')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {warnings && warnings.length > 0 ? (
                                warnings.map(warning => (
                                    <TableRow key={warning.id}>
                                        <TableCell><UserCell userId={warning.userId} /></TableCell>
                                        <TableCell><UserCell userId={warning.moderatorId} /></TableCell>
                                        <TableCell className="max-w-xs truncate">{warning.reason}</TableCell>
                                        <TableCell>{warning.createdDate ? new Date(warning.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                        <TableCell>
                                            {warning.relatedContentPath && (
                                                <Button asChild variant="link">
                                                    <Link href={warning.relatedContentPath} target="_blank">View</Link>
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                 <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        {t('warnings.noWarnings')}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                     </Table>
                )}
            </CardContent>
        </Card>
    )
}
