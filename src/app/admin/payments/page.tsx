
'use client';

import { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CreditCard, MoreHorizontal, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { useAdmin } from '@/context/admin-context';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  succeeded: 'default',
  pending: 'secondary',
  failed: 'destructive',
};

const statusIconMap: { [key: string]: React.ElementType } = {
    succeeded: CheckCircle,
    pending: AlertCircle,
    failed: XCircle,
}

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


export default function AdminPaymentsPage() {
  const { t } = useTranslation('admin.payments');
  const firestore = useFirestore();
  const { isAdmin } = useAdmin();

  const paymentsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'payments'), orderBy('createdDate', 'desc'));
  }, [firestore, isAdmin]);

  const { data: payments, isLoading } = useCollection(paymentsQuery);

  if (!isAdmin) {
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
          <CreditCard className="mr-2" />
          {t('title')}
        </CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t('table.user')}</TableHead>
                    <TableHead>{t('table.amount')}</TableHead>
                    <TableHead>{t('table.status')}</TableHead>
                    <TableHead>{t('table.date')}</TableHead>
                    <TableHead>{t('table.transactionId')}</TableHead>
                    <TableHead><span className="sr-only">{t('actions')}</span></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {(isLoading && isAdmin) ? (
                    <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                            <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                        </TableCell>
                    </TableRow>
                ) : payments && payments.length > 0 ? (
                  payments.map((payment) => {
                      const StatusIcon = statusIconMap[payment.status] || AlertCircle;
                      return (
                          <TableRow key={payment.id}>
                              <TableCell>
                                  <UserCell userId={payment.userId} />
                              </TableCell>
                              <TableCell>{(payment.amount / 100).toLocaleString('en-US', { style: 'currency', currency: payment.currency })}</TableCell>
                              <TableCell>
                                  <Badge variant={statusVariantMap[payment.status] || 'secondary'}>
                                      <StatusIcon className="w-3 h-3 mr-1.5" />
                                      {t(`statuses.${payment.status}`)}
                                  </Badge>
                              </TableCell>
                              <TableCell>{payment.createdDate ? new Date(payment.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                              <TableCell className="font-mono text-xs">{payment.id}</TableCell>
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
                                          <DropdownMenuItem>{t('issueRefund')}</DropdownMenuItem>
                                      </DropdownMenuContent>
                                  </DropdownMenu>
                              </TableCell>
                          </TableRow>
                      )
                  })
                ) : (
                    <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                            No payments found in the database.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
