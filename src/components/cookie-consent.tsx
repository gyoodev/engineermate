'use client';

import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { Card } from './ui/card';

export function CookieConsent() {
  const [showConsent, setShowConsent] = useState(false);
  const { t } = useTranslation('cookies');

  useEffect(() => {
    const consent = localStorage.getItem('cookie_consent');
    if (consent !== 'true') {
      setShowConsent(true);
    }
  }, []);

  const acceptCookies = () => {
    setShowConsent(false);
    localStorage.setItem('cookie_consent', 'true');
  };

  return (
    <div
      className={cn(
        'fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg transform transition-transform duration-300 ease-in-out',
        showConsent ? 'translate-y-0' : 'translate-y-[calc(100%+2rem)]'
      )}
    >
      <Card className="shadow-lg">
        <div className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground text-center sm:text-left">{t('consent')}</p>
            <Button size="sm" onClick={acceptCookies} className="shrink-0">
                {t('accept')}
            </Button>
            </div>
        </div>
      </Card>
    </div>
  );
}
