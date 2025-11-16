
'use client';

import * as React from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';

const LanguageContext = React.createContext<{
  language: string;
  setLanguage: (language: string) => void;
} | undefined>(undefined);

const loadedTranslations: { [key: string]: any } = {};

async function loadTranslations(lang: string, namespace: string) {
  const key = `${lang}-${namespace}`;
  if (!loadedTranslations[key]) {
    try {
      const module = await import(`@/locales/${lang}/${namespace}.json`);
      loadedTranslations[key] = module.default;
    } catch (e) {
      console.error(`Could not load translations for ${lang}/${namespace}`, e);
      loadedTranslations[key] = {}; // Avoid trying to load again
    }
  }
  return loadedTranslations[key];
}

interface LanguageProviderProps {
    children: React.ReactNode;
    userProfile: any; 
}

export function LanguageProvider({ children, userProfile }: LanguageProviderProps) {
  const [language, setLanguageState] = React.useState('en');
  const { user } = useUser();
  const firestore = useFirestore();

  React.useEffect(() => {
    const storedLang = localStorage.getItem('language');
    if (userProfile?.language) {
        setLanguageState(userProfile.language);
    } else if (storedLang) {
      setLanguageState(storedLang);
    }
  }, [userProfile]);
  
  const setLanguage = async (lang: string) => {
    localStorage.setItem('language', lang);
    setLanguageState(lang);

    if (user && firestore) {
      try {
        const userDocRef = doc(firestore, 'users', user.uid);
        await updateDoc(userDocRef, { language: lang });
      } catch (error) {
        console.error("Could not save language preference:", error);
      }
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = React.useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

export function useTranslation(namespace: string) {
    const context = React.useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useTranslation must be used within a LanguageProvider');
    }

    const [translations, setTranslations] = React.useState<any>({});
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        let active = true;

        async function loadAndSetTranslations() {
            setIsLoading(true);
            const primaryTranslations = await loadTranslations(context.language, namespace);
            const fallbackTranslations = context.language !== 'en' ? await loadTranslations('en', namespace) : primaryTranslations;
            
            if (active) {
                setTranslations({ primary: primaryTranslations, fallback: fallbackTranslations });
                setIsLoading(false);
            }
        }

        loadAndSetTranslations();
        return () => { active = false; }

    }, [context.language, namespace]);
    
    const t = React.useCallback((key: string, options?: { [key: string]: string | number }) => {
        const keyParts = key.split('.');
        
        let translation = keyParts.reduce((obj, part) => obj && obj[part], translations.primary);

        if (translation === undefined) {
            translation = keyParts.reduce((obj, part) => obj && obj[part], translations.fallback);
        }

        const finalTranslation = translation || `${namespace}.${key}`;

        if (options && typeof finalTranslation === 'string') {
            return Object.entries(options).reduce((acc, [optKey, value]) => {
                return acc.replace(`{{${optKey}}}`, String(value));
            }, finalTranslation);
        }

        return finalTranslation;
    }, [namespace, translations]);

    return { t, lang: context.language, isLoading };
}
