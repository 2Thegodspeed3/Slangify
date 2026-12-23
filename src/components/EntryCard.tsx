import { Bookmark } from 'lucide-react';
import { SlangEntry } from '../types/slang';
import { CATEGORY_MAP } from '../data/categories';
import { OriginStatusLabel } from './OriginBadge';
import { useI18n } from '../i18n/i18nContext';

interface EntryCardProps {
  entry: SlangEntry;
  isFavorite: boolean;
  onSelect: (slug: string) => void;
  onToggleFavorite: (slug: string) => void;
  showOrigin?: boolean;
  variant?: 'default' | 'compact';
}

export function EntryCard({
  entry,
  isFavorite,
  onSelect,
  onToggleFavorite,
  showOrigin = true,
  variant = 'default',
}: EntryCardProps) {
  const { t } = useI18n();
  const primaryCategory = entry.categories[0]
    ? CATEGORY_MAP[entry.categories[0]]?.shortName
    : entry.region;

  return (
    <article
      className={`group flex flex-col justify-between bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl transition-colors duration-200 hover:border-indigo-300 dark:hover:border-indigo-500/50 ${
        variant === 'compact' ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B616E] dark:text-[#A0A6B4] mb-1.5">
              <span>{primaryCategory}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.country}</span>
              {showOrigin && (
                <>
                  <span aria-hidden="true">·</span>
                  <OriginStatusLabel status={entry.originStatus} compact />
                </>
              )}
            </div>
            <h3 className="leading-tight">
              <button
                type="button"
                onClick={() => onSelect(entry.slug)}
                dir="ltr"
                className="text-start font-serif text-xl sm:text-[1.35rem] font-semibold text-[#111118] dark:text-[#F3F4F6] group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {entry.term}
                {entry.nativeScript && (
                  <span className="ms-2 font-sans text-base font-normal text-[#5B616E] dark:text-[#A0A6B4]">
                    {entry.nativeScript}
                  </span>
                )}
              </button>
            </h3>
            <p dir="ltr" className="font-mono text-xs text-[#5B616E] dark:text-[#9CA3AF] mt-1">
              {entry.ipa} <span aria-hidden="true">·</span>{' '}
              <span className="font-sans italic">{entry.partOfSpeech}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(entry.slug)}
            aria-label={isFavorite ? `Remove ${entry.term} from saved words` : `Save ${entry.term}`}
            aria-pressed={isFavorite}
            className={`shrink-0 p-2 rounded-lg transition-colors cursor-pointer ${
              isFavorite
                ? 'text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15'
                : 'text-[#5B616E] hover:text-[#111118] hover:bg-[#F3F4F6] dark:text-[#A0A6B4] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1D1D29]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        <p
          dir="ltr"
          className={`text-sm leading-relaxed text-[#2D313A] dark:text-[#D1D5DB] mt-3 ${
            variant === 'compact' ? 'line-clamp-2' : 'line-clamp-3'
          }`}
        >
          {entry.definition}
        </p>

        {variant === 'default' && entry.examples[0] && (
          <p dir="ltr" className="text-xs italic text-[#5B616E] dark:text-[#9CA3AF] mt-3 line-clamp-2">
            “{entry.examples[0].sentence}”
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-[#F0F1F4] dark:border-[#1E1E2A] text-xs text-[#5B616E] dark:text-[#9CA3AF]">
        <span className="truncate">
          {entry.tones.slice(0, 2).join(' · ')}
        </span>
        <button
          type="button"
          onClick={() => onSelect(entry.slug)}
          className="font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.card.readEntry}
        </button>
      </div>
    </article>
  );
}
