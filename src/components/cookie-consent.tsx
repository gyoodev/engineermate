'use client';

import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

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
        'fixed bottom-0 left-0 right-0 z-50 transform transition-transform duration-300 ease-in-out',
        showConsent ? 'translate-y-0' : 'translate-y-full'
      )}
    >
      <div className="bg-background border-t border-border shadow-lg p-4">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">{t('consent')}</p>
          <Button size="sm" onClick={acceptCookies}>
            {t('accept')}
          </Button>
        </div>
      </div>
    </div>
  );
}
