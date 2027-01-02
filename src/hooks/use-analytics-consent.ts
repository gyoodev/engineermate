'use client';

import { useSyncExternalStore } from 'react';

export function analyticsConsent() {
  try { return localStorage.getItem('cookie_consent'); }
  catch { return 'unavailable'; }
}

function subscribe(sync: () => void) {
  window.addEventListener('storage', sync);
  window.addEventListener('consent-change', sync);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener('consent-change', sync);
  };
}

export function useAnalyticsConsent() {
  return useSyncExternalStore(subscribe, analyticsConsent, () => 'unavailable');
}

export function setAnalyticsConsent(value: boolean) {
  try { localStorage.setItem('cookie_consent', String(value)); }
  catch { return false; }
  window.dispatchEvent(new Event('consent-change'));
  return true;
}
