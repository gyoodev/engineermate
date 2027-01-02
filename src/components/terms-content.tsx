'use client';

import React from 'react';
import { useTranslation, useUiText } from "@/hooks/use-translation";
import { useMatePlusPricing } from '@/hooks/use-mate-plus-pricing';
import Link from 'next/link';

export function TermsContent() {
  const { t } = useTranslation('terms');
  const { summary } = useMatePlusPricing();
  const ui = useUiText();
  return (
    <div className="space-y-8 text-sm text-muted-foreground leading-relaxed">
      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section1_title')}</h2>
        <p>{t('section1_content')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section2_title')}</h2>
        <p>{t('section2_content_p1')}</p>
        {summary && <p className="font-semibold text-foreground">{summary}</p>}
        <ul className="list-disc pl-5 space-y-1.5 pt-1 text-xs">
          <li>{t('section2_list_item1')}</li>
          <li>{t('section2_list_item2')}</li>
          <li>{t('section2_list_item3')}</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section3_title')}</h2>
        <p>{t('section3_content_p1')}</p>
        <p className="pt-1">{t('section3_content_p2')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section4_title')}</h2>
        <p>{t('section4_content')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section5_title')}</h2>
        <p>{t('section5_content')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section6_title')}</h2>
        <p>{t('section6_content')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section7_title')}</h2>
        <p>{t('section7_content')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section8_title')}</h2>
        <p>{t('section8_content')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold font-headline text-foreground">{t('section9_title')}</h2>
        <p>{t('section9_content')}</p>
        <Link className="underline" href="/contact">{ui('Contact')}</Link>
      </section>
    </div>
  );
}
