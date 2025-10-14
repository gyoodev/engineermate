'use client';

import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import en from '@/locales/en.json';
import bg from '@/locales/bg.json';

const translations: { [key: string]: any } = { en, bg };

type LanguageContextType = {
  language: string;
  setLanguage: (language: string) => void;
  t: (key: string, namespace?: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    const storedLang = localStorage.getItem('language');
    if (storedLang && translations[storedLang]) {
      setLanguageState(storedLang);
    }
  }, []);

  const setLanguage = (lang: string) => {
    if (translations[lang]) {
      localStorage.setItem('language', lang);
      setLanguageState(lang);
      // Force a re-render by reloading, not ideal but effective for this setup
      window.location.reload();
    }
  };

  const t = (key: string, namespace: string = 'common') => {
    const keyParts = key.split('.');
    let translation = translations[language]?.[namespace];
    try {
        for(const part of keyParts) {
            translation = translation[part];
        }
        return translation || key;
    } catch (error) {
        return key;
    }
  };


  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

export function useTranslation(namespace: string) {
     const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useTranslation must be used within a LanguageProvider');
    }
    
    const t = (key: string, options?: { [key: string]: string | number }) => {
        const keyParts = key.split('.');
        let translation = translations[context.language]?.[namespace];
         try {
            for(const part of keyParts) {
                translation = translation[part];
            }

            if (options && typeof translation === 'string') {
                return Object.entries(options).reduce((acc, [key, value]) => {
                    return acc.replace(`{{${key}}}`, String(value));
                }, translation);
            }

            return translation || `${namespace}.${key}`;
        } catch (error) {
            return `${namespace}.${key}`;
        }
    }

    return { t, lang: context.language };
}