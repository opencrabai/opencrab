'use client';

import { useState, useEffect, useCallback } from 'react';
import { useStore } from '@/lib/store';
import { 
  Language, 
  SUPPORTED_LANGUAGES, 
  translations, 
  getTranslation 
} from '@/lib/i18n';

export function useI18n() {
  const { language, setLanguage } = useStore();
  const [currentLang, setCurrentLang] = useState<Language>(language as Language);

  useEffect(() => {
    setCurrentLang(language as Language);
  }, [language]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      let text = getTranslation(currentLang, key);
      
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        });
      }
      
      return text;
    },
    [currentLang]
  );

  const changeLanguage = useCallback(
    (lang: Language) => {
      setLanguage(lang);
      setCurrentLang(lang);
      
      if (typeof window !== 'undefined') {
        document.documentElement.lang = lang;
        localStorage.setItem('opencrab-language', lang);
      }
    },
    [setLanguage]
  );

  const getCurrentLocale = useCallback(() => {
    return SUPPORTED_LANGUAGES.find((l: { code: string }) => l.code === currentLang);
  }, [currentLang]);

  const getSupportedLanguages = useCallback(() => SUPPORTED_LANGUAGES, []);

  return {
    t,
    language: currentLang,
    setLanguage: changeLanguage,
    getCurrentLocale,
    getSupportedLanguages,
    translations: translations[currentLang],
  };
}

export function useTranslation() {
  const { t, language } = useI18n();
  return { t, language };
}
