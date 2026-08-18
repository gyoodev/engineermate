'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, DatabaseBackup, Trash2, Calculator, Wrench, ShieldAlert, Sparkles } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import Link from 'next/link';

export default function AdminToolsPage() {
  const { t } = useTranslation('admin');
  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl flex items-center gap-2">
          <Wrench className="w-5 h-5 text-primary" /> {t('tools.title') || 'Administrative Utilities & Tools'}
        </CardTitle>
        <CardDescription className="text-xs">
          {t('tools.description') || 'Maintenance triggers, database backup management, and engineering calculator configurations.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border rounded-2xl glass-panel">
          <div>
            <h3 className="font-semibold text-sm">{t('tools.calculatorManagement') || 'Calculator & Tool Presets'}</h3>
            <p className="text-xs text-muted-foreground">{t('tools.calculatorManagementDesc') || 'Configure default physical parameters and formula constants.'}</p>
          </div>
          <Button asChild variant="outline" size="sm" className="w-full sm:w-auto text-xs h-9">
            <Link href="/admin/tools/calculators">
              <Calculator className="w-3.5 h-3.5 mr-2" /> {t('tools.manage') || 'Configure'}
            </Link>
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border rounded-2xl glass-panel">
          <div>
            <h3 className="font-semibold text-sm">{t('tools.bulkEmail') || 'System Broadcast & Announcements'}</h3>
            <p className="text-xs text-muted-foreground">{t('tools.bulkEmailDesc') || 'Send engineering update alerts or platform notices to registered users.'}</p>
          </div>
          <Button size="sm" className="w-full sm:w-auto text-xs h-9 font-semibold">
            <Mail className="w-3.5 h-3.5 mr-2" /> {t('tools.sendEmail') || 'Compose Broadcast'}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border rounded-2xl glass-panel">
          <div>
            <h3 className="font-semibold text-sm">{t('tools.databaseBackup') || 'Firestore Cloud Backup'}</h3>
            <p className="text-xs text-muted-foreground">{t('tools.databaseBackupDesc') || 'Trigger manual snapshot export of user and forum collections.'}</p>
          </div>
          <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs h-9">
            <DatabaseBackup className="w-3.5 h-3.5 mr-2" /> {t('tools.createBackup') || 'Trigger Backup'}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-destructive/30 rounded-2xl bg-destructive/5 text-destructive">
          <div>
            <h3 className="font-semibold text-sm flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" /> {t('tools.clearCommunity') || 'Purge Inactive Sessions'}
            </h3>
            <p className="text-xs text-destructive/80">{t('tools.clearCommunityDesc') || 'Clear stale guest session records older than 30 days.'}</p>
          </div>
          <Button variant="destructive" size="sm" className="w-full sm:w-auto text-xs h-9 font-semibold">
            <Trash2 className="w-3.5 h-3.5 mr-2" /> {t('tools.clearData') || 'Purge Data'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
