'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Resilient listener component for globally emitted 'permission-error' events.
 * Logs warnings to the console without throwing unhandled exceptions during render,
 * preventing 'Application error: a client-side exception has occurred' white-screens.
 */
export function FirebaseErrorListener() {
  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      // Safely log contextual permission notice in development / debug console
      const op = error.request?.method || 'unknown';
      const p = error.request?.path || 'unknown';
      console.warn(`[Firestore Permission Notice] Operation '${op}' on path '${p}' was not permitted.`);
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, []);

  // This component intentionally does not throw during render to keep the UI resilient
  return null;
}
