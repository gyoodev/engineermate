'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Wrench } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { useTranslation } from '@/hooks/use-translation';
import { available, pageTools, planForUrl, requiredPlan, type Plans } from '@/lib/tool-catalog';
import type { ToolPlan } from '@/lib/tool-access';
import { PremiumFeatureGuard } from './premium-feature-guard';
import { Button } from '@/components/ui/button';

type Availability = {
  disabled: ReadonlySet<string> | null;
  plans: Plans;
  planFor: (href: string) => ToolPlan;
  enabled: (href: string) => boolean;
  error: boolean;
  retry: () => void;
};
const Context = createContext<Availability | null>(null);
export function useToolAvailability() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing ToolAvailabilityProvider');
  return value;
}

export function ToolAvailabilityProvider({ children }: { children: ReactNode }) {
  const db = useFirestore();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState(false);
  const [settings, setSettings] = useState<{ disabled: Set<string> | null; plans: Plans }>({
    disabled: null, plans: new Map(),
  });
  useEffect(() => {
    // Keep standalone calculators usable in local builds without Firebase.
    if (!db) {
      setSettings({ disabled: new Set(), plans: new Map() });
      return;
    }
    setError(false);
    const timer = window.setTimeout(() => setError(true), 15000);
    const stop = onSnapshot(
      collection(db, 'calculator_settings'),
      { includeMetadataChanges: true },
      snapshot => {
        // An initial empty cache is not evidence that every tool is enabled.
        if (snapshot.metadata.fromCache) return;
        window.clearTimeout(timer);
        setError(false);
        const plans = new Map<string, ToolPlan>();
        const disabled = new Set<string>();
        for (const row of snapshot.docs) {
          const data = row.data();
          if (data.enabled === false) disabled.add(row.id);
          plans.set(row.id, requiredPlan(row.id, data.requiredPlan));
        }
        setSettings({ disabled, plans });
      },
      () => {
        window.clearTimeout(timer);
        setSettings({ disabled: null, plans: new Map() });
        setError(true);
      },
    );
    return () => { window.clearTimeout(timer); stop(); };
  }, [db, attempt]);
  const value = useMemo(() => ({
    ...settings, error,
    enabled: (href: string) => available(href, settings.disabled),
    planFor: (href: string) => planForUrl(href, settings.plans),
    retry: () => setAttempt(n => n + 1),
  }), [settings, error]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function ToolStatus() {
  const { error, disabled, retry } = useToolAvailability();
  const { lang } = useTranslation('common');
  const bg = lang === 'bg';
  return (
    <div role="status" className="mx-auto flex min-h-48 max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
      {error ? <>
        <p>{bg ? 'Неуспешна проверка на наличните инструменти.' : 'Could not load tool availability.'}</p>
        <Button onClick={retry}>{bg ? 'Опитай отново' : 'Retry'}</Button>
      </> : !disabled ? (
        <Loader2 className="animate-spin text-primary" aria-label={bg ? 'Зареждане' : 'Loading'} />
      ) : <>
        <Wrench className="text-primary" />
        <h1 className="text-xl font-semibold">{bg ? 'Инструментът временно не е достъпен.' : 'This tool is temporarily unavailable.'}</h1>
        <Button asChild variant="outline"><Link href="/">{bg ? 'Начало' : 'Home'}</Link></Button>
      </>}
    </div>
  );
}

export function ToolGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { disabled, enabled, planFor } = useToolAvailability();
  const catalog = ['/workbench', '/electrical', '/maintenance', '/mateplus'].includes(path);
  if ((catalog && !disabled) || !enabled(path)) return <ToolStatus />;
  if (planFor(path) === 'mate+') {
    return <PremiumFeatureGuard title={pageTools.find(tool => tool.href === path)?.title}>{children}</PremiumFeatureGuard>;
  }
  return children;
}
