'use client';

import { useEffect, useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, serverTimestamp, getDoc, collection } from 'firebase/firestore';
import { useToast } from './use-toast';
import { useTranslation } from './use-translation';

const SESSION_ID_KEY = 'sessionId';
const LAST_VISIT_KEY = 'lastVisit';

export function useSession() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation('common');
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!firestore) return;

    let currentSessionId = localStorage.getItem(SESSION_ID_KEY);

    if (!currentSessionId) {
      currentSessionId = doc(collection(firestore, 'sessions')).id;
      localStorage.setItem(SESSION_ID_KEY, currentSessionId);
    }
    setSessionId(currentSessionId);

    const sessionRef = doc(firestore, 'sessions', currentSessionId);
    const today = new Date().toDateString();
    const lastVisit = localStorage.getItem(LAST_VISIT_KEY);

    const updateSession = async () => {
      try {
        const sessionData: any = {
          id: currentSessionId,
          lastActivityDate: serverTimestamp(),
          isGuest: !user,
          userId: user ? user.uid : null,
        };

        const sessionDoc = await getDoc(sessionRef);

        if (!sessionDoc.exists()) {
          sessionData.createdDate = serverTimestamp();
          if (lastVisit !== today) {
            toast({
              title: t('welcomeBackToast.title') || 'Welcome Back',
              description: t('welcomeBackToast.description') || 'Welcome back to EngineerMate.',
            });
            localStorage.setItem(LAST_VISIT_KEY, today);
          }
        }

        await setDoc(sessionRef, sessionData, { merge: true });
      } catch (err) {
        // Silently catch session update errors so they never crash the UI
        console.debug('Session telemetry update notice:', err);
      }
    };

    updateSession();

    // Update activity timestamp periodically
    const intervalId = setInterval(() => {
      try {
        setDoc(sessionRef, { lastActivityDate: serverTimestamp() }, { merge: true }).catch(() => {});
      } catch {}
    }, 60 * 1000);

    return () => clearInterval(intervalId);
  }, [firestore, user, toast, t]);

  return sessionId;
}
