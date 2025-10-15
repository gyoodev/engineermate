
'use client';

import { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Star, MoreHorizontal, Loader2, AlertCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { useAdmin } from '@/context/admin-context';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';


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

  const subscriptionsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'subscriptions'), orderBy('startDate', 'desc'));
  }, [firestore, isAdmin]);

  const { data: subscriptions, isLoading, error } = useCollection(subscriptionsQuery);

  if (!isAdmin && !isLoading) {
    return (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Permission Denied</AlertTitle>
            <AlertDescription>
                You do not have the required permissions to view this page.
            </AlertDescription>
        </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Star className="mr-2" />
          {t('title')}
        </CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
            <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                    Could not load subscriptions. You may not have the required permissions.
                </AlertDescription>
            </Alert>
        )}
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
                {(isLoading && isAdmin) ? (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                        </TableCell>
                    </TableRow>
                ) : subscriptions && subscriptions.length > 0 ? (
                    subscriptions.map((sub) => (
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
                ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            No subscriptions found.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
