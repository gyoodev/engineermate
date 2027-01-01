'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useUser } from '@/firebase';
import { authFetch } from '@/lib/auth-fetch';
import { useUiText } from '@/hooks/use-translation';
import { usePlayApp } from '@/hooks/use-mobile-app';
import { playProduct, playYearProduct } from '@/lib/play-products';
import { checkoutDevice } from '@/lib/checkout-device';
import { Button } from './ui/button';

export type PlayPlan = 'monthly' | 'yearly';
const productFor: Record<PlayPlan, string> = {
  monthly: playProduct,
  yearly: playYearProduct,
};
const planForProduct: Record<string, PlayPlan> = {
  [playProduct]: 'monthly',
  [playYearProduct]: 'yearly',
};

interface PlayBridge {
  postMessage(action: string): void;
  onmessage: ((message: MessageEvent<string>) => void) | null;
}
type Status = 'loading' | 'ready' | 'pending' | 'error' | 'success';
type PlanState = { status: Status; price: string; prepareError?: string };
class PreparationError extends Error {}
const initialState: Record<PlayPlan, PlanState> = {
  monthly: { status: 'loading', price: '' },
  yearly: { status: 'loading', price: '' },
};
const Pass = createContext({
  states: initialState,
  run: (_plan: PlayPlan) => {},
});

async function publisher(
  action: 'prepare' | 'verify' | 'receipt',
  product: string,
  payload: { token?: string; checkoutId?: string; receipt?: string; localBilling?: boolean; device?: unknown },
) {
  const response = await authFetch('/api/google-play', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, product, ...payload }),
  });
  if (!response.ok && action === 'prepare') {
    const data = await response.json().catch(() => null);
    const code = typeof data?.code === 'string' && /^(CONFIG|PRODUCT|CHECKOUT)(-\d{3})?$/.test(data.code)
      ? data.code : `HTTP-${response.status}`;
    throw new PreparationError(code);
  }
  if (!response.ok) throw new Error('Play unavailable');
  return response.json();
}

// Keep the listener above page navigation so interrupted purchases are recovered
// after login or when returning from Google Play on a different screen.
export function PlayPassProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const play = usePlayApp();
  const uid = user?.uid;
  const [states, setStates] = useState(initialState);
  const actions = useRef<Record<PlayPlan, () => void>>({
    monthly: () => {},
    yearly: () => {},
  });

  useEffect(() => {
    if (!play || !uid) return;
    const bridge = (window as Window & { TechMateBilling?: PlayBridge }).TechMateBilling;
    if (!bridge) {
      setStates({
        monthly: { status: 'error', price: '' },
        yearly: { status: 'error', price: '' },
      });
      return;
    }

    let active = true;
    let configured = false;
    const configure = async () => {
      if (configured) return;
      try {
        const response = await fetch('/api/google-play', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
        const { key } = await response.json();
        if (active && typeof key === 'string' && key) {
          bridge.postMessage(`key:${key}`);
          configured = true;
        }
      } catch {
        // Legacy builds can still refresh and use the Publisher API.
      }
    };
    const busy: Record<PlayPlan, boolean> = { monthly: false, yearly: false };
    const timers: Partial<Record<PlayPlan, number>> = {};
    const update = (plan: PlayPlan, state: Partial<PlanState>) => {
      if (!active) return;
      setStates(previous => ({ ...previous, [plan]: { ...previous[plan], ...state } }));
    };
    const finish = (plan: PlayPlan, status: Status, prepareError?: string) => {
      if (!active) return;
      window.clearTimeout(timers[plan]);
      busy[plan] = false;
      update(plan, { status, prepareError });
    };
    const start = (plan: PlayPlan) => {
      busy[plan] = true;
      update(plan, { status: 'loading' });
      window.clearTimeout(timers[plan]);
      timers[plan] = window.setTimeout(() => finish(plan, 'error'), 60000);
    };
    const refresh = async (plan: PlayPlan) => {
      if (busy[plan] || document.hidden) return;
      start(plan);
      await configure();
      if (active) bridge.postMessage(`refresh:${productFor[plan]}`);
    };
    const buy = (plan: PlayPlan, localBilling: boolean, native?: unknown) => async () => {
      if (busy[plan]) return;
      start(plan);
      try {
        if (localBilling && !configured) throw new PreparationError('CONFIG');
        const { account, product, checkoutId } = await publisher('prepare', productFor[plan], {
          localBilling, device: checkoutDevice(native),
        });
        if (product !== productFor[plan] || !/^[a-f0-9]{64}$/.test(account)
          || !/^[a-f0-9]{32}$/.test(checkoutId)) throw new PreparationError('RESPONSE');
        if (active) bridge.postMessage(`buy:${product}:${account}:${checkoutId}`);
      } catch (error) {
        if (!active) return;
        actions.current[plan] = () => refresh(plan);
        finish(plan, 'error', error instanceof PreparationError ? error.message : 'START');
      }
    };

    actions.current.monthly = () => refresh('monthly');
    actions.current.yearly = () => refresh('yearly');
    setStates(initialState);
    bridge.onmessage = async event => {
      try {
        const result = JSON.parse(event.data) as {
          status: string;
          value?: string;
          product?: string;
          checkoutId?: string;
          localBilling?: boolean;
          device?: unknown;
        };
        const plan = result.product ? planForProduct[result.product] : undefined;
        if (!plan) return;
        const product = productFor[plan];
        actions.current[plan] = () => refresh(plan);
        if (result.status === 'ready') {
          update(plan, { price: result.value || '', status: 'ready' });
          actions.current[plan] = buy(plan, result.localBilling === true, result.device);
          finish(plan, 'ready');
        } else if (result.status === 'pending') {
          finish(plan, 'pending');
        } else if (result.status === 'consumed') {
          finish(plan, 'success');
        } else if ((result.status === 'verify' || result.status === 'receipt') && result.value && result.checkoutId
          && /^[a-f0-9]{32}$/.test(result.checkoutId)) {
          start(plan);
          try {
            const { success } = await publisher(result.status, product, {
              checkoutId: result.checkoutId,
              ...(result.status === 'receipt' ? { receipt: result.value } : { token: result.value }),
            });
            if (!active) return;
            if (success && result.status === 'receipt') {
              bridge.postMessage(`consume:${result.checkoutId}`);
            } else {
              finish(plan, success ? 'success' : 'error');
            }
          } catch {
            finish(plan, 'error');
          }
        } else {
          finish(plan, 'error');
        }
      } catch {
        // Ignore malformed messages from a WebView bridge that is not ours.
      }
    };
    refresh('monthly');
    refresh('yearly');
    const onVisibility = () => {
      refresh('monthly');
      refresh('yearly');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      Object.values(timers).forEach(timer => window.clearTimeout(timer));
      document.removeEventListener('visibilitychange', onVisibility);
      bridge.onmessage = null;
    };
  }, [play, uid]);

  return (
    <Pass.Provider value={{ states, run: plan => actions.current[plan]() }}>
      {children}
    </Pass.Provider>
  );
}

export function PlayPassButton({ plan }: { plan: PlayPlan }) {
  const { states, run } = useContext(Pass);
  const state = states[plan];
  const ui = useUiText();
  const label = plan === 'yearly'
    ? ui('Google Play · Yearly pass')
    : ui('Google Play · Monthly pass');
  return (
    <div className="space-y-2" aria-live="polite">
      {state.status === 'success' ? (
        <p>{ui('Payment Recorded')}</p>
      ) : (
        <>
          {state.status === 'pending' && <p>Google Play · {ui('Pending')}</p>}
          {state.status === 'error' && (
            <p role="alert">Google Play · {state.prepareError
              ? <>{state.prepareError === 'HTTP-429' ? ui('Try again in a minute.') : ui('Unable to start checkout. Please try again.')} ({state.prepareError})</>
              : ui('Check your payment status before retrying.')}</p>
          )}
          <Button className="w-full" disabled={state.status === 'loading'} onClick={() => run(plan)}>
            {state.status === 'ready'
              ? `${label} · ${state.price}`
              : state.status === 'loading'
                ? ui('Loading…')
                : ui('Retry')}
          </Button>
        </>
      )}
    </div>
  );
}
