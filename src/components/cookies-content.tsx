'use client';

import React from 'react';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { ShieldCheck, Settings, Globe, Database, Lock, Info, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from './ui/button';
import { setAnalyticsConsent, useAnalyticsConsent } from '@/hooks/use-analytics-consent';

export function CookiesContent() {
  const ui = useUiText();
  const { t } = useTranslation('cookies');
  const choice = useAnalyticsConsent();
  const [failed, setFailed] = React.useState(false);
  function choose(value: boolean) {
    setFailed(!setAnalyticsConsent(value));
  }

  return (
    <div className="space-y-8 text-sm text-muted-foreground leading-relaxed">
      {/* 1. What Are Cookies */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold font-headline text-foreground flex items-center gap-2">
          <Info className="w-4 h-4 text-primary" />
          {t('policy.whatAreCookiesTitle') || '1. What Are Cookies?'}
        </h2>
        <p>
          {t('policy.whatAreCookiesContent') ||
            'Cookies and browser local storage are small text files or key-value data structures placed on your computer or mobile device when you access TechMate. They are widely utilized by modern web applications to make platforms work efficiently, ensure session security, and store personal engineering preferences.'}
        </p>
      </section>

      {/* 2. Categories of Cookies We Use */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold font-headline text-foreground flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary" />
          {t('policy.categoriesTitle') || '2. Categories of Cookies & Local Storage We Use'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Strictly Necessary */}
          <Card className="glass-panel border-primary/20 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground text-xs uppercase tracking-wider font-mono">
                {t('policy.essentialTitle') || 'Strictly Necessary'}
              </h3>
            </div>
            <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30 font-mono">
              {t('policy.essentialBadge') || 'Required'}
            </Badge>
            <p className="text-xs text-muted-foreground">
              {t('policy.essentialContent')}
            </p>
          </Card>

          {/* Preferences & Localization */}
          <Card className="glass-panel border-primary/20 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground text-xs uppercase tracking-wider font-mono">
                {t('policy.preferencesTitle') || 'Preferences & Locale'}
              </h3>
            </div>
            <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-mono">
              {t('policy.preferencesBadge') || 'Functional'}
            </Badge>
            <p className="text-xs text-muted-foreground">
              {t('policy.preferencesContent')}
            </p>
          </Card>

          {/* Performance & Diagnostics */}
          <Card className="glass-panel border-primary/20 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground text-xs uppercase tracking-wider font-mono">
                {t('policy.performanceTitle') || 'Performance & Cache'}
              </h3>
            </div>
            <Badge variant="outline" className="text-[10px] bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30 font-mono">
              {t('policy.performanceBadge') || 'Optimization'}
            </Badge>
            <p className="text-xs text-muted-foreground">
              {t('policy.performanceContent')}
            </p>
          </Card>
        </div>
      </section>

      {/* 3. Third-Party Services */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold font-headline text-foreground flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary" />
          {t('policy.thirdPartyTitle') || '3. Third-Party Integrations & Security'}
        </h2>
        <p>
          {t('policy.thirdPartyContent') ||
            'We integrate with trusted industry partners for infrastructure, authentication, and payment processing:'}
        </p>
        <ul className="list-disc pl-5 space-y-2 text-xs">
          <li>
            <strong className="text-foreground">Firebase & Google Cloud:</strong>{' '}
            {t('policy.firebaseNote') || 'Provides real-time database synchronization and token-based authentication session security.'}
          </li>
          <li>
            <strong className="text-foreground">PayPal / Google Play:</strong>{' '}
            {t('policy.paymentGatewaysNote')}
          </li>
        </ul>
      </section>

      {/* 4. Managing and Disabling Cookies */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold font-headline text-foreground flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary" />
          {t('policy.managingTitle') || '4. How Can You Manage or Clear Cookies?'}
        </h2>
        <p>
          {t('policy.managingContent') ||
            'Most modern web browsers allow you to modify cookie preferences through their settings menu. You can configure your browser to reject cookies or prompt you before accepting them, or clear your local storage at any time.'}
        </p>
        <p>{t('consent')}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant={choice === 'false' ? 'default' : 'outline'} aria-pressed={choice === 'false'} onClick={() => choose(false)}>{ui('Decline')}</Button>
          <Button variant={choice === 'true' ? 'default' : 'outline'} aria-pressed={choice === 'true'} onClick={() => choose(true)}>{t('accept')}</Button>
          {failed && <span role="alert">{ui('Error')}</span>}
        </div>
        <p className="text-xs text-muted-foreground/80 italic">
          {t('policy.disablingWarning') ||
            'Note: Disabling strictly necessary cookies may prevent authentication sessions from functioning and may cause degradation in specialized engineering calculators.'}
        </p>
      </section>

      {/* 5. Contact & Privacy Inquiries */}
      <section className="space-y-3 p-4 rounded-xl glass-panel border border-border/80">
        <h2 className="text-base font-bold font-headline text-foreground flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary" />
          {t('policy.contactTitle') || '5. Questions or Inquiries?'}
        </h2>
        <p className="text-xs">
          {t('policy.contactContent') ||
            'If you have any questions regarding our use of cookies or privacy practices, please contact our data governance team via our'}{' '}
          <Link href="/contact" className="text-primary font-semibold hover:underline">
            {t('policy.contactLink') || 'Contact Us page'}
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
