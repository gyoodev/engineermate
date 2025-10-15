'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, DatabaseBackup, Trash2, Calculator } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import Link from 'next/link';

export default function AdminToolsPage() {
  const { t } = useTranslation('admin.tools');
  return (
    <Card>
        <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
            <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">{t('calculatorManagement')}</h3>
                    <p className="text-sm text-muted-foreground">{t('calculatorManagementDesc')}</p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/admin/tools/calculators">
                        <Calculator className="mr-2"/> {t('manage')}
                    </Link>
                </Button>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">{t('bulkEmail')}</h3>
                    <p className="text-sm text-muted-foreground">{t('bulkEmailDesc')}</p>
                </div>
                <Button><Mail className="mr-2"/> {t('sendEmail')}</Button>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">{t('databaseBackup')}</h3>
                    <p className="text-sm text-muted-foreground">{t('databaseBackupDesc')}</p>
                </div>
                <Button variant="outline"><DatabaseBackup className="mr-2"/> {t('createBackup')}</Button>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg bg-destructive/10 border-destructive/50">
                <div>
                    <h3 className="font-semibold text-destructive">{t('clearCommunity')}</h3>
                    <p className="text-sm text-destructive/80">{t('clearCommunityDesc')}</p>
                </div>
                <Button variant="destructive"><Trash2 className="mr-2"/> {t('clearData')}</Button>
            </div>
        </CardContent>
    </Card>
  );
}
