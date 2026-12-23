import { LanguageCode, LanguageMeta, TranslationBundle } from './types';
import {
  DE_BUNDLE,
  EN_BUNDLE,
  ES_BUNDLE,
  FR_BUNDLE,
  IT_BUNDLE,
  KM_BUNDLE,
  PT_BUNDLE,
  RU_BUNDLE,
} from './localesPart1';
import {
  AR_BUNDLE,
  HI_BUNDLE,
  JA_BUNDLE,
  KO_BUNDLE,
  TH_BUNDLE,
  TL_BUNDLE,
  VI_BUNDLE,
  ZH_BUNDLE,
} from './localesPart2';

export const LANGUAGES: LanguageMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'km', name: 'Khmer', nativeName: 'ភាសាខ្មែរ', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr' },
  { code: 'zh', name: 'Chinese', nativeName: '简体中文', dir: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', dir: 'ltr' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', dir: 'ltr' },
  { code: 'tl', name: 'Filipino', nativeName: 'Filipino', dir: 'ltr' },
];

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: EN_BUNDLE,
  km: KM_BUNDLE,
  es: ES_BUNDLE,
  fr: FR_BUNDLE,
  de: DE_BUNDLE,
  pt: PT_BUNDLE,
  it: IT_BUNDLE,
  ru: RU_BUNDLE,
  ar: AR_BUNDLE,
  hi: HI_BUNDLE,
  zh: ZH_BUNDLE,
  ja: JA_BUNDLE,
  ko: KO_BUNDLE,
  vi: VI_BUNDLE,
  th: TH_BUNDLE,
  tl: TL_BUNDLE,
};

export const LANGUAGE_STORAGE_KEY = 'slangify_language';

export function getLanguageMeta(code: LanguageCode): LanguageMeta {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export function isValidLanguageCode(value: string | null | undefined): value is LanguageCode {
  return Boolean(value && LANGUAGES.some((l) => l.code === value));
}

export function loadLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguageCode(saved)) return saved;
  } catch {
    // ignore storage access errors
  }
  return 'en';
}

export function saveLanguage(code: LanguageCode): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // ignore storage quota errors
  }
}
