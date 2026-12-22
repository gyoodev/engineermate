'use client';

import { useEffect, useState } from 'react';

export function usePlayApp() {
  const [play, setPlay] = useState(false);
  useEffect(() => setPlay(navigator.userAgent.includes('TechMatePlay/')), []);
  return play;
}

// Presentation only. Firebase remains the authority for identity and access.
export function useMobileApp() {
  const [native, setNative] = useState(false);
  useEffect(() => setNative(navigator.userAgent.includes('TechMateApp/')), []);
  return native;
}

// Home Screen web apps retain browser checkout, unlike the native WebView.
export function useAppNavigation() {
  const native = useMobileApp();
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const display = window.matchMedia('(display-mode: standalone)');
    const update = () => setStandalone(display.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
    update();
    display.addEventListener('change', update);
    return () => display.removeEventListener('change', update);
  }, []);
  return native || standalone;
}
