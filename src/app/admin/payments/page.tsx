
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CreditCard, MoreHorizontal, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { payments } from '@/lib/billing-data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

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

export default function AdminPaymentsPage() {
  const { t } = useTranslation('admin.payments');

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
                {payments.map((payment) => {
                    const StatusIcon = statusIconMap[payment.status] || AlertCircle;
                    return (
                        <TableRow key={payment.id}>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={`https://picsum.photos/seed/${payment.userId}/40/40`} />
                                        <AvatarFallback>{payment.userName.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="font-medium">{payment.userName}</div>
                                </div>
                            </TableCell>
                            <TableCell>{payment.amount.toLocaleString('en-US', { style: 'currency', currency: payment.currency })}</TableCell>
                            <TableCell>
                                <Badge variant={statusVariantMap[payment.status] || 'secondary'}>
                                    <StatusIcon className="w-3 h-3 mr-1.5" />
                                    {t(`statuses.${payment.status}`)}
                                </Badge>
                            </TableCell>
                            <TableCell>{new Date(payment.date).toLocaleDateString()}</TableCell>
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
                })}
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
