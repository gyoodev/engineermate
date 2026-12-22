'use client';

import { useEffect, useState } from 'react';

// Presentation only. Firebase remains the authority for identity and access.
export function useMobileApp() {
  const [native, setNative] = useState(false);
  useEffect(() => setNative(navigator.userAgent.includes('TechMateApp/')), []);
  return native;
}
