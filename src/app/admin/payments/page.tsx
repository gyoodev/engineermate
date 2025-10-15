'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CreditCard } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';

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
        <p className="text-muted-foreground">{t('comingSoon')}</p>
      </CardContent>
    </Card>
  );
}
