import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AppRoute, CategorySlug, SlangEntry, ToneLabel } from '../types/slang';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { EntryCard } from '../components/EntryCard';
import { useI18n } from '../i18n/i18nContext';

interface CategoriesPageProps {
  entries: SlangEntry[];
  favorites: string[];
  activeSlug?: CategorySlug;
  onNavigate: (route: AppRoute) => void;
  onSelectWord: (slug: string) => void;
  onToggleFavorite: (slug: string) => void;
}

export function CategoriesPage({
  entries,
  favorites,
  activeSlug,
  onNavigate,
  onSelectWord,
  onToggleFavorite,
}: CategoriesPageProps) {
  const { t } = useI18n();
  const [toneFilter, setToneFilter] = useState<ToneLabel | 'all'>('all');

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of CATEGORIES) map[c.slug] = 0;
    for (const e of entries) {
      for (const c of e.categories) map[c] = (map[c] || 0) + 1;
    }
    return map;
  }, [entries]);

  if (activeSlug && CATEGORY_MAP[activeSlug]) {
    const cat = CATEGORY_MAP[activeSlug];
    const catEntries = entries
      .filter((e) => e.categories.includes(activeSlug))
      .sort((a, b) => b.popularityScore - a.popularityScore);

    const availableTones = Array.from(
      new Set(catEntries.flatMap((e) => e.tones))
    ).sort();

    const visibleEntries =
      toneFilter === 'all'
        ? catEntries
        : catEntries.filter((e) => e.tones.includes(toneFilter));

    return (
      <div className="space-y-8">
        <div>
          <button
            type="button"
            onClick={() => {
              setToneFilter('all');
              onNavigate({ view: 'categories' });
            }}
            className="inline-flex items-center gap-1.5 text-sm text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t.categories.allCategories}</span>
          </button>

          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5B616E] dark:text-[#9CA3AF] mb-2">
            <span>{cat.regionLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{catEntries.length} {t.utility.entries}</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
            {cat.name}
          </h1>
          <p className="text-base text-[#374151] dark:text-[#D1D5DB] mt-3 max-w-3xl leading-relaxed">
            {cat.description}
          </p>

          <div className="mt-5 p-4 rounded-xl bg-[#F4F5F8] dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] max-w-3xl">
            <p className="text-xs font-semibold text-[#111118] dark:text-[#F3F4F6] mb-1">
              {t.categories.culturalNote}
            </p>
            <p className="text-sm text-[#4B5160] dark:text-[#A9B0BE] leading-relaxed">
              {cat.culturalNote}
            </p>
          </div>
        </div>

        {/* Interactive tone filter buttons */}
        {availableTones.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F2F6] dark:bg-[#14141E] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setToneFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                toneFilter === 'all'
                  ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
                  : 'text-[#5B616E] dark:text-[#9CA3AF] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
              }`}
            >
              {t.categories.allTones}
            </button>
            {availableTones.map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setToneFilter(tone)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap capitalize cursor-pointer ${
                  toneFilter === tone
                    ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
                    : 'text-[#5B616E] dark:text-[#9CA3AF] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleEntries.map((entry) => (
            <EntryCard
              key={entry.slug}
              entry={entry}
              isFavorite={favorites.includes(entry.slug)}
              onSelect={onSelectWord}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
          {t.categories.title}
        </h1>
        <p className="text-base text-[#5B616E] dark:text-[#A0A6B4] mt-3 leading-relaxed">
          {t.categories.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => {
              setToneFilter('all');
              onNavigate({ view: 'category', slug: cat.slug });
            }}
            className="group text-start bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] hover:border-indigo-400 dark:hover:border-indigo-500/60 rounded-xl p-6 flex flex-col justify-between transition-colors cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF] mb-2">
                <span>{cat.regionLabel}</span>
                <span className="font-mono tabular-nums">
                  {categoryCounts[cat.slug] || 0} {t.utility.entries}
                </span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-[#111118] dark:text-[#F3F4F6] group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                {cat.name}
              </h2>
              <p className="text-sm text-[#4B5160] dark:text-[#A9B0BE] mt-2 leading-relaxed">
                {cat.description}
              </p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#F0F1F4] dark:border-[#1E1E2A] inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
              <span>{t.categories.exploreCollection}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
