'use client';

import { useEffect, useState } from 'react';
import { doc } from 'firebase/firestore';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { usePlayApp } from '@/hooks/use-mobile-app';
import { useUiText, useLanguage } from '@/hooks/use-translation';
import { matePlusPrices } from '@/lib/mate-plus-plans';

export function useMatePlusPricing(checkoutCurrency?: string) {
  const play = usePlayApp();
  const firestore = useFirestore();
  const { lang } = useLanguage();
  const ui = useUiText();
  const ref = useMemoFirebase(() => firestore && !play ? doc(firestore, 'public_settings', 'general') : null, [firestore, play]);
  const { data, isLoading } = useDoc(ref);
  const [legacyCurrency, setLegacyCurrency] = useState('');
  // Settings saved before the currency was added to the public document.
  const needsCurrency = !!data && !data.paypalCurrency && checkoutCurrency === undefined;
  useEffect(() => {
    if (!needsCurrency || navigator.userAgent.includes('TechMatePlay/')) return;
    const controller = new AbortController();
    fetch('/api/paypal/config', { signal: controller.signal, cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(config => setLegacyCurrency(config?.currency || ''))
      .catch(() => {});
    return () => controller.abort();
  }, [needsCurrency]);
  const currency = data?.paypalCurrency || checkoutCurrency || legacyCurrency;
  const prices = !play && /^[A-Z]{3}$/.test(currency) ? matePlusPrices(data) : null;
  const format = (amount: number) => new Intl.NumberFormat(lang, {
    style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount);
  const summary = prices ? `${ui('Monthly pass')}: ${format(prices.monthly)} · ${ui('Yearly pass')}: ${format(prices.yearly)}` : '';
  return { prices, currency, format, summary, isLoading };
}
