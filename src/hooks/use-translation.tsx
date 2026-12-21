
'use client';

import * as React from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', flag: '🇧🇬', dir: 'ltr' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹', dir: 'ltr' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  { code: 'zh', name: 'Chinese', nativeName: '简体中文', flag: '🇨🇳', dir: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', dir: 'ltr' },
] as const;

export type LanguageCode = typeof SUPPORTED_LANGUAGES[number]['code'];

const LanguageContext = React.createContext<{
  lang: string;
  setLanguage: (language: string) => void;
  isInitialLoading: boolean;
} | undefined>(undefined);

const loadedTranslations: { [key: string]: any } = {};
const UiTextContext = React.createContext((source: string) => source);
const loadingPromises: { [key: string]: Promise<any> | undefined } = {};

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
  const [lang, setLangState] = React.useState('en');
  const [uiStrings, setUiStrings] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    let active = true;
    if (lang === 'en') setUiStrings({});
    else loadTranslations(lang, 'ui').then(({ strings }) => {
      if (active) setUiStrings(strings);
    });
    return () => { active = false; };
  }, [lang]);
  const ui = React.useCallback((source: string) =>
    Object.hasOwn(uiStrings, source) ? uiStrings[source] : source, [uiStrings]);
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
    const storedLang = localStorage.getItem('language');
    let initialLang = storedLang || 'en';

    if (user && userProfile?.id===user.uid && userProfile?.language) {
      initialLang = userProfile.language;
    }
    
    if (initialLang !== lang) {
        setLangState(initialLang);
    }
    
    // Update HTML dir and lang attributes
    const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === initialLang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = initialLang;
      document.documentElement.dir = langConfig?.dir || 'ltr';
    }
    
    setIsInitialLoading(false);

  }, [user, userProfile, isUserLoading, isProfileLoading, lang]);
  
  const setLanguage = async (newLang: string) => {
    localStorage.setItem('language', newLang);
    setLangState(newLang);

    const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === newLang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = newLang;
      document.documentElement.dir = langConfig?.dir || 'ltr';
    }

    if (user && firestore) {
      try {
        const userDocRef = doc(firestore, 'users', user.uid);
        await updateDoc(userDocRef, { language: newLang });
      } catch (error) {
        console.error("Could not save language preference:", error);
      }
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, isInitialLoading }}>
      <UiTextContext.Provider value={ui}>{children}</UiTextContext.Provider>
    </LanguageContext.Provider>
  );
}

// Exact source keys allow punctuation and units in shared labels. Only pass
// interface text here; IDs, form values and user content stay unchanged.
export function useUiText() {
  return React.useContext(UiTextContext);
}

export function UiText({ children }: { children: string }) {
  const ui = useUiText();
  return <>{ui(children)}</>;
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

    const { lang, isInitialLoading } = context;
    const [translations, setTranslations] = React.useState<{ primary: any, fallback: any }>({ primary: {}, fallback: {} });
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        let active = true;
        if (isInitialLoading) return;

        async function loadAndSetTranslations() {
            setIsLoading(true);
            const primaryPromise = loadTranslations(lang, namespace);
            const fallbackPromise = lang !== 'en' ? loadTranslations('en', namespace) : primaryPromise;

            const [primaryTrans, fallbackTrans] = await Promise.all([primaryPromise, fallbackPromise]);
            
            if (active) {
                setTranslations({ primary: primaryTrans, fallback: fallbackTrans });
                setIsLoading(false);
            }
        }

        loadAndSetTranslations();
        return () => { active = false; };
    }, [lang, namespace, isInitialLoading]);
    
    const t = React.useCallback((key: string, options?: { [key: string]: string | number }) => {
        if (isLoading) return undefined; 

        const keyParts = key.split('.');
        
        let translation = keyParts.reduce((obj, part) => obj && obj[part], translations.primary);

        if (translation === undefined) {
            translation = keyParts.reduce((obj, part) => obj && obj[part], translations.fallback);
        }

        if (translation === undefined) {
            return undefined;
        }

        if (options && typeof translation === 'string') {
            return Object.entries(options).reduce((acc, [optKey, value]) => {
                return acc.replace(new RegExp(`{{${optKey}}}`, 'g'), String(value));
            }, translation);
        }

        return translation;
    }, [translations, isLoading]);

    return { t, lang: lang, isLoading: isLoading || isInitialLoading };
}
