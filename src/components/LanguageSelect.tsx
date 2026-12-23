import { Globe } from 'lucide-react';
import { LANGUAGES } from '../i18n';
import { LanguageCode } from '../i18n/types';
import { useI18n } from '../i18n/i18nContext';

interface LanguageSelectProps {
  compact?: boolean;
}

export function LanguageSelect({ compact = false }: LanguageSelectProps) {
  const { lang, setLang, t } = useI18n();

  return (
    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB] shrink-0">
      <Globe className="w-3.5 h-3.5 text-[#5B616E] dark:text-[#9CA3AF] shrink-0" aria-hidden="true" />
      <span className="sr-only">{t.utility.language}</span>
      <select
        value={lang}
        aria-label={t.utility.language}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
        className={`bg-transparent text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB] hover:text-indigo-700 dark:hover:text-indigo-300 focus:outline-none cursor-pointer ${
          compact ? 'max-w-[110px]' : 'max-w-[140px]'
        }`}
      >
        {LANGUAGES.map((l) => (
          <option
            key={l.code}
            value={l.code}
            className="bg-white text-[#111118] dark:bg-[#13131B] dark:text-[#F3F4F6]"
          >
            {l.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
