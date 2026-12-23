import { createContext, useContext, useEffect, useState } from 'react';
import { LanguageCode, LanguageMeta, TranslationBundle } from './types';
import {
  getLanguageMeta,
  loadLanguage,
  saveLanguage,
  TRANSLATIONS,
} from './index';

interface I18nContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  meta: LanguageMeta;
  t: TranslationBundle;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  meta: getLanguageMeta('en'),
  t: TRANSLATIONS.en,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(() =>
    typeof window !== 'undefined' ? loadLanguage() : 'en'
  );

  const meta = getLanguageMeta(lang);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    saveLanguage(lang);
  }, [lang, meta.dir]);

  const setLang = (code: LanguageCode) => {
    setLangState(code);
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, meta, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
