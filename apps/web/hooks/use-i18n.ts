'use client';

import { useCallback } from 'react';
import { useStore } from '@/lib/store';
import { 
  Language, 
  SUPPORTED_LANGUAGES, 
  translations, 
  getTranslation 
} from '@/lib/i18n';

export function useI18n() {
  const language = useStore((state) => state.language);
  const setLanguageFromStore = useStore((state) => state.setLanguage);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      let text = getTranslation(language, key);
      
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        });
      }
      
      return text;
    },
    [language]
  );

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageFromStore(lang);
      
      if (typeof window !== 'undefined') {
        document.documentElement.lang = lang;
        localStorage.setItem('opencrab-language', lang);
      }
    },
    [setLanguageFromStore]
  );

  const getCurrentLocale = useCallback(() => {
    return SUPPORTED_LANGUAGES.find((l: { code: string }) => l.code === language);
  }, [language]);

  const getSupportedLanguages = useCallback(() => SUPPORTED_LANGUAGES, []);

  return {
    t,
    language,
    setLanguage,
    getCurrentLocale,
    getSupportedLanguages,
    translations: translations[language],
  };
}

export function useTranslation() {
  const { t, language } = useI18n();
  return { t, language };
}
