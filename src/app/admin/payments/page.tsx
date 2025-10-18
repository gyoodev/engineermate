
'use client';

import { useTranslation } from '@/hooks/use-translation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function AdminPaymentsPage() {
    const { t } = useTranslation('admin.payments');

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('title')}</CardTitle>
                <CardDescription>{t('description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Alert className="mb-4">
                    <Info className="h-4 w-4" />
                    <AlertTitle>Feature Not Implemented</AlertTitle>
                    <AlertDescription>
                        Payment history and management are not yet implemented. This is a placeholder page.
                    </AlertDescription>
                </Alert>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('table.user')}</TableHead>
                            <TableHead>{t('table.amount')}</TableHead>
                            <TableHead>{t('table.status')}</TableHead>
                            <TableHead>{t('table.date')}</TableHead>
                            <TableHead>{t('table.transactionId')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                {t('noPayments')}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
