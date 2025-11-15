
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, DatabaseBackup, Trash2, Calculator } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import Link from 'next/link';

export default function AdminToolsPage() {
  const { t } = useTranslation('admin');
  return (
    <Card>
        <CardHeader>
            <CardTitle>{t('tools.title')}</CardTitle>
            <CardDescription>{t('tools.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">{t('tools.calculatorManagement')}</h3>
                    <p className="text-sm text-muted-foreground">{t('tools.calculatorManagementDesc')}</p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/admin/tools/calculators">
                        <Calculator className="mr-2"/> {t('tools.manage')}
                    </Link>
                </Button>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">{t('tools.bulkEmail')}</h3>
                    <p className="text-sm text-muted-foreground">{t('tools.bulkEmailDesc')}</p>
                </div>
                <Button><Mail className="mr-2"/> {t('tools.sendEmail')}</Button>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">{t('tools.databaseBackup')}</h3>
                    <p className="text-sm text-muted-foreground">{t('tools.databaseBackupDesc')}</p>
                </div>
                <Button variant="outline"><DatabaseBackup className="mr-2"/> {t('tools.createBackup')}</Button>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg border-destructive/50 text-destructive">
                <div>
                    <h3 className="font-semibold">{t('tools.clearCommunity')}</h3>
                    <p className="text-sm text-destructive/90">{t('tools.clearCommunityDesc')}</p>
                </div>
                <Button variant="destructive"><Trash2 className="mr-2"/> {t('tools.clearData')}</Button>
            </div>
        </CardContent>
    </Card>
  );
}
