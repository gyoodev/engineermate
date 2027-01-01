'use client';

import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { authFetch } from '@/lib/auth-fetch';
import { useTranslation, useUiText } from '@/hooks/use-translation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { CheckoutSecurity } from '@/lib/payment-security';

type Payment = {
  id: string; userId: string; orderId?: string; gateway?: string; productId?: string;
  verificationMethod?: string; platform?: string; appVersion?: string; versionCode?: number;
  durationMonths?: number;
};

function platformLabel(platform?: string) {
  return platform === 'ios' ? 'iOS' : platform === 'android' ? 'Android' : platform === 'web' ? 'Web' : platform;
}
type Result = {
  details?: Pick<CheckoutSecurity, 'device' | 'location' | 'ipAddress'> & {
    capturedAt: number; expiresAt: number; flags: string[];
  };
  events?: { userId: string; gateway: string; reason: string; count: number; lastAt: number }[];
};

export function PaymentSecurityDialog({ payment }: { payment?: Payment }) {
  const [open, setOpen] = useState(false);
  const ui = useUiText();
  const { t } = useTranslation('paymentSecurity');
  const title = payment ? ui('Security') : t('events');
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
        <Shield className="size-3.5" />
        {payment?.platform ? [platformLabel(payment.platform), payment.appVersion].filter(Boolean).join(' ') : title}
      </Button>
    </DialogTrigger>
    {open && <DialogContent className="max-h-[85dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="break-all">{payment ? `${payment.gateway} · ${payment.orderId || payment.id}` : t('advisory')}</DialogDescription>
      </DialogHeader>
      <SecurityContent payment={payment} />
    </DialogContent>}
  </Dialog>;
}

function SecurityContent({ payment }: { payment?: Payment }) {
  const [result, setResult] = useState<Result | 'error'>();
  const ui = useUiText();
  const { t, lang } = useTranslation('paymentSecurity');
  const id = payment?.id;
  useEffect(() => {
    const controller = new AbortController();
    authFetch('/api/admin/payment-security', {
      method: 'POST', signal: controller.signal, cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : { recent: true }),
    }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!controller.signal.aborted) setResult(data);
    }).catch(() => { if (!controller.signal.aborted) setResult('error'); });
    return () => controller.abort();
  }, [id]);
  if (!result) return <p>{ui('Loading…')}</p>;
  if (result === 'error') return <p role="alert">{ui('Error')}</p>;
  if (!payment) return result.events?.length ? <ul className="divide-y">
    {result.events.map(event => <li key={`${event.userId}:${event.gateway}:${event.reason}:${event.lastAt}`} className="py-3 text-sm">
      <strong>{t(event.reason)} × {event.count}</strong>
      <p className="break-all text-xs text-muted-foreground">{event.gateway} · {new Date(event.lastAt).toLocaleString(lang)} · {event.userId}</p>
    </li>)}
  </ul> : <p>{ui('No payment records found.')}</p>;
  const d = result.details;
  const join = (...parts: unknown[]) => parts.filter(Boolean).join(' · ');
  const row = (label: string, value?: string | null) => <div className="grid grid-cols-[36%_1fr] gap-3 border-b py-2">
    <dt className="text-muted-foreground">{label}</dt><dd className="break-words [overflow-wrap:anywhere]">{value || '—'}</dd>
  </div>;
  return <div className="space-y-3 text-sm">
    <dl>
      {row(ui('Customer / User'), payment.userId)}
      {row(t('source'), join(platformLabel(payment.platform), payment.appVersion, payment.versionCode && `#${payment.versionCode}`, payment.productId))}
      {payment.durationMonths && row('Mate+', new Intl.NumberFormat(lang, { style: 'unit', unit: 'month', unitDisplay: 'long' }).format(payment.durationMonths))}
      {row(t('verification'), payment.verificationMethod && (t(payment.verificationMethod) || payment.verificationMethod))}
      {d && <>
        {row(ui('Date'), new Date(d.capturedAt).toLocaleString(lang))}
        {row(t('device'), join(d.device.manufacturer, d.device.model, d.device.os, d.device.osVersion, d.device.browser, d.device.standalone && 'PWA'))}
        {row(t('locale'), join(d.device.language, d.device.timezone))}
        {row('IP', d.ipAddress)}
        {row(t('location'), join(d.location.city, d.location.region, d.location.countryCode))}
        {row(t('expiry'), new Date(d.expiresAt).toLocaleString(lang))}
      </>}
    </dl>
    {d ? <>
      {d.flags.map(flag => <p key={flag} className="rounded-lg border border-amber-500 p-2">{t(flag)}</p>)}
      <p className="text-xs text-muted-foreground">{t('advisory')}</p>
    </> : <p>{t('unavailable')}</p>}
  </div>;
}
