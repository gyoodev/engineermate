'use client';

import { useState } from 'react';
import { analyticsConsent, setAnalyticsConsent, useAnalyticsConsent } from '@/hooks/use-analytics-consent';
import { Button } from './ui/button';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Card } from './ui/card';
import dynamic from 'next/dynamic';
import Link from 'next/link';
const Analytics=dynamic(()=>import('@vercel/analytics/react').then(m=>m.Analytics),{ssr:false});

export function CookieConsent() {
  const ui = useUiText();
  const consent = useAnalyticsConsent();
  const [dismissed, setDismissed] = useState(false);
  const { t } = useTranslation('cookies');

  const acceptCookies = (accept: boolean) => {
    if (!setAnalyticsConsent(accept)) setDismissed(true);
  };
  // The analytics script can outlive its React component after consent is withdrawn.
  if (consent === 'true') return <Analytics beforeSend={event => analyticsConsent() === 'true' ? event : null} />;
  if (consent !== null || dismissed) return null;

  return (
    <div data-consent className="mx-auto p-3 w-full max-w-4xl">
      <Card className="shadow-lg">
        <div className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground text-center sm:text-left">{t('consent')}{' '}
              <Link href="/cookies" className="underline">{t('policy.title')}</Link>
            </p>
            <div className="flex gap-2"><Button variant="outline" size="sm" onClick={()=>acceptCookies(false)}>{ui("Decline")}</Button>
            <Button size="sm" onClick={()=>acceptCookies(true)} className="shrink-0">
                {t('accept')||'Accept'}
            </Button></div>
            </div>
        </div>
      </Card>
    </div>
  );
}
