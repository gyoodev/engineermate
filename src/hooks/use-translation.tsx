
'use client';

import * as React from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';

const LanguageContext = React.createContext<{
  language: string;
  setLanguage: (language: string) => void;
  isInitialLoading: boolean;
} | undefined>(undefined);

const loadedTranslations: { [key: string]: any } = {};
const loadingPromises: { [key: string]: Promise<any> } = {};

async function loadTranslations(lang: string, namespace: string) {
  const key = `${lang}-${namespace}`;
  if (loadedTranslations[key]) {
    return loadedTranslations[key];
  }
  if (loadingPromises[key]) {
    return loadingPromises[key];
  }
  
  loadingPromises[key] = import(`@/locales/${lang}/${namespace}.json`)
    .then(module => {
      loadedTranslations[key] = module.default;
      delete loadingPromises[key];
      return loadedTranslations[key];
    })
    .catch(e => {
      console.error(`Could not load translations for ${lang}/${namespace}`, e);
      delete loadingPromises[key];
      loadedTranslations[key] = {}; // Avoid trying to load again
      return loadedTranslations[key];
    });

  return loadingPromises[key];
}


interface LanguageProviderProps {
    children: React.ReactNode;
    userProfile: any; 
}

export function LanguageProvider({ children, userProfile }: LanguageProviderProps) {
  const [language, setLanguageState] = React.useState('en');
  const [isInitialLoading, setIsInitialLoading] = React.useState(true);
  const { user } = useUser();
  const firestore = useFirestore();

  React.useEffect(() => {
    const storedLang = localStorage.getItem('language');
    if (userProfile?.language) {
      setLanguageState(userProfile.language);
    } else if (storedLang) {
      setLanguageState(storedLang);
    }
    setIsInitialLoading(false);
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
    <LanguageContext.Provider value={{ language, setLanguage, isInitialLoading }}>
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
            if (context.isInitialLoading) return;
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

    }, [context.language, namespace, context.isInitialLoading]);
    
    const t = React.useCallback((key: string, options?: { [key: string]: string | number }) => {
        if (isLoading) return key; // Return key if still loading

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
    }, [namespace, translations, isLoading]);

    return { t, lang: context.language, isLoading: isLoading || context.isInitialLoading };
}
