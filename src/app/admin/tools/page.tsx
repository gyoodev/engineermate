'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bell, Calculator, CalendarClock, CreditCard, DatabaseBackup, Mail, MessageSquare, UploadCloud, Loader2 } from 'lucide-react';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { ToolStatus, useToolAvailability } from '@/components/tool-availability';
import { CalculatorBackup } from '@/components/admin/calculator-backup';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { managedTools } from '@/lib/calculator-settings';
import { authFetch } from '@/lib/auth-fetch';

export default function AdminToolsPage() {
  const ui = useUiText();
  const { t } = useTranslation('admin');
  const { disabled, error, planFor } = useToolAvailability();
  const off = managedTools.filter(tool => disabled?.has(tool.id)).length;
  const paid = managedTools.filter(tool => !disabled?.has(tool.id) && planFor(tool.href) === 'mate+').length;
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string>();
  const shortcuts = [
    { href: '/admin/settings#banners', icon: Bell, name: ui("Announcements & maintenance"), text: ui("Display a site-wide notice or maintenance banner.") },
    { href: '/admin/community', icon: MessageSquare, name: ui("Community moderation"), text: ui("Review topics, comments and reports.") },
    { href: '/admin/settings#smtp', icon: Mail, name: ui("Email test"), text: ui("Check SMTP settings and send a test email.") },
    { href: '/admin/settings#uploads', icon: UploadCloud, name: ui("File uploads"), text: ui("Check the storage provider connection.") },
    { href: '/admin/settings#paypal', icon: CreditCard, name: ui("PayPal connection"), text: ui("Review the environment and test PayPal connectivity.") },
  ];

  async function checkExpiry() {
    setBusy(true);
    setReport(undefined);
    try {
      const response = await authFetch('/api/cron/check-subscriptions', { method: 'POST' });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!result.success) throw new Error();
      setReport(`${ui("Checked:")} ${result.checkedActiveSubscriptions}. ${ui("Expired:")} ${result.expiredSubscriptionsUpdated}. ${ui("Accounts moved to free:")} ${result.revertedUsersCount}.`);
    } catch {
      setReport(ui("Check did not complete. Review the subscriptions."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="glass-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Calculator className="mt-1 shrink-0 text-primary" />
            <div>
              <h2 className="text-lg font-semibold">{t('tools.calculatorManagement') || 'Calculator Management'}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('tools.calculatorManagementDesc')}</p>
            </div>
          </div>
          <Button asChild>
            <Link href="/admin/tools/calculators">{t('tools.manage') || 'Manage'}<ArrowRight size={16} className="ml-2" /></Link>
          </Button>
        </div>
        {error ? <ToolStatus /> : (
          <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-xs sm:grid-cols-4 sm:text-sm">
            {[
              [ui("Total"), managedTools.length, 'text-foreground'],
              [ui("Free + Mate+"), managedTools.length - off - paid, 'text-emerald-400'],
              [ui("Mate+ only"), paid, 'text-primary'],
              [ui("Disabled"), off, 'text-amber-400'],
            ].map(([label, count, color]) => (
              <div key={label} className="text-muted-foreground">
                <strong className={`block text-2xl tabular-nums ${color}`}>{disabled ? count : '—'}</strong>
                {label}
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="glass-card flex flex-col items-start gap-3 p-5">
          <DatabaseBackup className="text-primary" />
          <h2 className="font-semibold">{ui("Calculator backup")}</h2>
          <p className="flex-1 text-sm text-muted-foreground">
            {ui("Save availability and plan access for every tool. Preview changes before restoring a backup.")}
          </p>
          <div className="flex flex-wrap gap-2">
            <CalculatorBackup />
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/tools/calculators#backup">{ui("Restore")} →</Link>
            </Button>
          </div>
        </Card>
        <Card className="glass-card flex flex-col items-start gap-3 p-5">
          <CalendarClock className="text-primary" />
          <h2 className="font-semibold">{ui("Mate+ expiry check")}</h2>
          <p className="flex-1 text-sm text-muted-foreground">
            {ui("Run the daily subscription expiry check now.")}
          </p>
          {report && <p role="status" className="text-sm">{report}</p>}
          <div className="flex flex-wrap gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="outline" disabled={busy}>
                  {busy && <Loader2 className="mr-2 animate-spin" size={15} />}
                  {ui("Run check")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{ui("Check all subscriptions?")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {ui("This marks expired subscriptions and moves accounts whose Mate+ access has expired to the free plan.")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{ui("Cancel")}</AlertDialogCancel>
                  <AlertDialogAction onClick={checkExpiry}>{ui("Confirm")}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button asChild size="sm" variant="ghost"><Link href="/admin/subscriptions">{ui("Subscriptions")} →</Link></Button>
          </div>
        </Card>
      </div>

      <Card className="glass-card p-5">
        <h2 className="mb-2 font-semibold">{ui("Quick access")}</h2>
        <div className="divide-y">
          {shortcuts.map(({ href, icon: Icon, name, text }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 py-4 text-sm last:pb-0 hover:text-primary">
              <Icon size={18} className="shrink-0 text-primary" />
              <div className="flex-1">
                <span className="font-medium">{name}</span>
                <p className="mt-1 text-xs text-muted-foreground">{text}</p>
              </div>
              <ArrowRight size={16} className="shrink-0 group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
