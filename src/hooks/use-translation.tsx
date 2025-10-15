'use client';

import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from 'react';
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

  const setLanguage = useCallback((lang: string) => {
    if (translations[lang]) {
      localStorage.setItem('language', lang);
      setLanguageState(lang);
    }
  }, []);

  const t = useCallback((key: string, namespace: string = 'common') => {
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
  }, [language]);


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

    const getTranslationValue = (lang: string, fullKey: string) => {
        const keyParts = fullKey.split('.');
        let translation = translations[lang];
        try {
            for (const part of keyParts) {
                translation = translation[part];
            }
            return translation;
        } catch (error) {
            return undefined;
        }
    };
    
    const t = (key: string, options?: { [key: string]: string | number }) => {
        const fullKey = `${namespace}.${key}`;
        
        let translation = getTranslationValue(context.language, fullKey);

        // Fallback to English if translation is missing in the current language
        if (translation === undefined && context.language !== 'en') {
            translation = getTranslationValue('en', fullKey);
        }

        const finalTranslation = translation || fullKey;

        if (options && typeof finalTranslation === 'string') {
            return Object.entries(options).reduce((acc, [optKey, value]) => {
                return acc.replace(`{{${optKey}}}`, String(value));
            }, finalTranslation);
        }

        return finalTranslation;
    }

    return { t, lang: context.language };
}