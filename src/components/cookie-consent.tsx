'use client';

import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { Card } from './ui/card';
import dynamic from 'next/dynamic';
const Analytics=dynamic(()=>import('@vercel/analytics/react').then(m=>m.Analytics),{ssr:false});

export function CookieConsent() {
  const ui = useUiText();
  const [showConsent, setShowConsent] = useState(false);
  const [accepted,setAccepted]=useState(false);
  const { t } = useTranslation('cookies');

  useEffect(() => {
    const consent = localStorage.getItem('cookie_consent');
    setAccepted(consent==='true');
    if (consent === null) {
      setShowConsent(true);
    }
  }, []);

  const acceptCookies = (accept:boolean) => {
    setShowConsent(false);
    setAccepted(accept);
    localStorage.setItem('cookie_consent', String(accept));
  };
  if(!showConsent)return accepted?<Analytics/>:null;

  return (
    <div data-consent
      className={cn(
        'mx-auto p-3 w-full max-w-4xl',
        showConsent ? 'translate-y-0' : 'translate-y-[calc(100%+2rem)]'
      )}
    >
      <Card className="shadow-lg">
        <div className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground text-center sm:text-left">{t('consent')}</p>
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
