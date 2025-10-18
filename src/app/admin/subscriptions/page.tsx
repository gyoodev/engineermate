
'use client';

import { useTranslation } from '@/hooks/use-translation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin.subscriptions');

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
                  Subscription management is not yet implemented. This is a placeholder page.
              </AlertDescription>
          </Alert>
          <Table>
              <TableHeader>
                  <TableRow>
                      <TableHead>{t('table.user')}</TableHead>
                      <TableHead>{t('table.plan')}</TableHead>
                      <TableHead>{t('table.status')}</TableHead>
                      <TableHead>{t('table.currentPeriod')}</TableHead>
                  </TableRow>
              </TableHeader>
              <TableBody>
                  <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                          {t('noSubscriptions')}
                      </TableCell>
                  </TableRow>
              </TableBody>
          </Table>
      </CardContent>
    </Card>
  );
}
