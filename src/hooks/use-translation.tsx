
'use client';

import * as React from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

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
      // Fallback to english if a translation file is missing
      return import(`@/locales/en/${namespace}.json`).then(m => m.default);
    });

  return loadingPromises[key];
}

interface LanguageProviderProps {
    children: React.ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguageState] = React.useState('en');
  const [isInitialLoading, setIsInitialLoading] = React.useState(true);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => {
      if (user && firestore) {
          return doc(firestore, "users", user.uid);
      }
      return null;
  }, [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  React.useEffect(() => {
    // We are only done with initial loading once we have checked for a user and their profile.
    if (isUserLoading || isProfileLoading) {
      return;
    }

    const storedLang = localStorage.getItem('language');
    let initialLang = 'en';

    if (userProfile?.language) {
      initialLang = userProfile.language;
    } else if (storedLang) {
      initialLang = storedLang;
    }
    
    setLanguageState(initialLang);
    setIsInitialLoading(false);

  }, [userProfile, isUserLoading, isProfileLoading]);
  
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
      {isInitialLoading ? <div className="h-screen w-full flex justify-center items-center"><Loader2 className="animate-spin h-8 w-8" /></div> : children}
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

    const { language, isInitialLoading } = context;
    const [translations, setTranslations] = React.useState<{ primary: any, fallback: any }>({ primary: {}, fallback: {} });
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        let active = true;
        if (isInitialLoading) return;

        async function loadAndSetTranslations() {
            setIsLoading(true);
            const primaryPromise = loadTranslations(language, namespace);
            const fallbackPromise = language !== 'en' ? loadTranslations('en', namespace) : primaryPromise;

            const [primaryTrans, fallbackTrans] = await Promise.all([primaryPromise, fallbackPromise]);
            
            if (active) {
                setTranslations({ primary: primaryTrans, fallback: fallbackTrans });
                setIsLoading(false);
            }
        }

        loadAndSetTranslations();
        return () => { active = false; };
    }, [language, namespace, isInitialLoading]);
    
    const t = React.useCallback((key: string, options?: { [key: string]: string | number }) => {
        if (isLoading) return '...'; 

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

    return { t, lang: language, isLoading: isLoading || isInitialLoading };
}
