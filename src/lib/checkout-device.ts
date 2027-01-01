// Optional hints only. These values never participate in authorization.
export function checkoutDevice(native?: unknown) {
  if (typeof window === 'undefined') return undefined;
  try {
    return {
      native,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: document.documentElement.lang || navigator.language,
      standalone: window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
      touchMac: navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
    };
  } catch {
    return { native };
  }
}
