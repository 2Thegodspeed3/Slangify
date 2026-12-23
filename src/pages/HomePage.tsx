import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Shuffle } from 'lucide-react';
import { AppRoute, SlangEntry } from '../types/slang';
import { CATEGORIES, POPULAR_SEARCH_TERMS } from '../data/categories';
import { getWordOfTheDay } from '../utils/slug';
import { SearchAutocomplete } from '../components/SearchAutocomplete';
import { EntryCard } from '../components/EntryCard';
import { OriginStatusLabel } from '../components/OriginBadge';
import { useI18n } from '../i18n/i18nContext';

interface HomePageProps {
  entries: SlangEntry[];
  favorites: string[];
  searchHistory: string[];
  recentlyViewed: string[];
  onNavigate: (route: AppRoute) => void;
  onSelectWord: (slug: string) => void;
  onSubmitSearch: (query: string) => void;
  onToggleFavorite: (slug: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const HERO_IMAGE = '/src/assets/images/hero_editorial_lexicon_1797675771927.jpg';
const CULTURE_IMAGE = '/src/assets/images/global_culture_flatlay_1797675774611.jpg';

export function HomePage({
  entries,
  favorites,
  searchHistory,
  recentlyViewed,
  onNavigate,
  onSelectWord,
  onSubmitSearch,
  onToggleFavorite,
  searchInputRef,
}: HomePageProps) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [wotdOffset, setWotdOffset] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [cultureImgFailed, setCultureImgFailed] = useState(false);

  const wordOfTheDay = useMemo(() => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + wotdOffset);
    return getWordOfTheDay(entries, date);
  }, [entries, wotdOffset]);

  const trendingEntries = useMemo(
    () =>
      [...entries]
        .filter((e) => e.popularity === 'trending' || e.popularity === 'ubiquitous')
        .sort((a, b) => b.popularityScore - a.popularityScore)
        .slice(0, 6),
    [entries]
  );

  const recentlyAddedEntries = useMemo(
    () =>
      [...entries]
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
        .slice(0, 4),
    [entries]
  );

  const recentlyViewedEntries = useMemo(
    () =>
      recentlyViewed
        .map((slug) => entries.find((e) => e.slug === slug))
        .filter((e): e is SlangEntry => Boolean(e))
        .slice(0, 4),
    [entries, recentlyViewed]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of CATEGORIES) counts[c.slug] = 0;
    for (const e of entries) {
      for (const c of e.categories) counts[c] = (counts[c] || 0) + 1;
    }
    return counts;
  }, [entries]);

  const handleRandomWord = () => {
    if (entries.length === 0) return;
    const picked = entries[Math.floor(Math.random() * entries.length)];
    onSelectWord(picked.slug);
  };

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-wide text-indigo-700 dark:text-indigo-300 mb-3">
            {t.home.kicker}
          </p>
          <h1
            className={`font-serif text-[clamp(2.35rem,4.5vw,3.9rem)] font-semibold tracking-tight text-[#111118] dark:text-[#F3F4F6] max-w-2xl ${
              lang === 'km' ? 'leading-[1.24]' : 'leading-[1.06]'
            }`}
          >
            {t.home.heroTitle}
          </h1>
          <p className="text-base sm:text-lg text-[#4B5160] dark:text-[#A9B0BE] leading-relaxed mt-5 max-w-xl">
            {t.home.heroSubtitle}
          </p>

          <div className="mt-7 max-w-xl">
            <SearchAutocomplete
              entries={entries}
              value={query}
              onChange={setQuery}
              onSubmitSearch={onSubmitSearch}
              onSelectEntry={onSelectWord}
              searchHistory={searchHistory}
              inputRef={searchInputRef}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
            <span className="font-medium text-[#2D313A] dark:text-[#D1D5DB]">{t.home.trending}</span>
            {POPULAR_SEARCH_TERMS.slice(0, 6).map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSubmitSearch(term)}
                className="hover:text-indigo-700 dark:hover:text-indigo-300 underline-offset-4 hover:underline transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>

          {searchHistory.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
              <span className="font-medium text-[#2D313A] dark:text-[#D1D5DB]">{t.home.recentlySearched}</span>
              {searchHistory.slice(0, 5).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onSubmitSearch(term)}
                  className="hover:text-indigo-700 dark:hover:text-indigo-300 underline-offset-4 hover:underline cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="relative flex-1 min-h-[260px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#232331] bg-[#ECEEF2] dark:bg-[#171722]">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Editorial dictionary open on an alabaster desk beside typography zines and a cobalt blue bookmark"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-[#161626] dark:to-[#0F0F16]">
                <BookOpen className="w-10 h-10 text-indigo-700 dark:text-indigo-300 mb-3" />
                <p className="font-serif text-xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                  SLANGIFY Lexicon
                </p>
                <p className="text-xs text-[#5B616E] dark:text-[#A0A6B4] mt-1">
                  Documenting living language worldwide
                </p>
              </div>
            )}
          </div>
          <p dir="ltr" className="text-xs font-serif italic text-[#5B616E] dark:text-[#9CA3AF] mt-2">
            Fig. 1 — Archival notes, phonetic guides, and living expressions across global youth culture.
          </p>
        </div>
      </section>

      {/* Word of the Day Feature */}
      <section aria-labelledby="wotd-heading" className="border-t border-b border-[#E5E7EB] dark:border-[#222230] py-10 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B616E] dark:text-[#A0A6B4]">
            <h2 id="wotd-heading" className="font-semibold text-[#111118] dark:text-[#F3F4F6] text-sm">
              {t.home.wotdHeading}
            </h2>
            <span aria-hidden="true">·</span>
            <span>{wotdOffset === 0 ? t.home.todaySelection : `${wotdOffset > 0 ? `+${wotdOffset}` : wotdOffset}d`}</span>
            <span aria-hidden="true">·</span>
            <OriginStatusLabel status={wordOfTheDay.originStatus} compact />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => setWotdOffset((d) => d - 1)}
              className="text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
            >
              {t.home.previousDay}
            </button>
            {wotdOffset !== 0 && (
              <button
                type="button"
                onClick={() => setWotdOffset(0)}
                className="text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
              >
                {t.home.today}
              </button>
            )}
            <button
              type="button"
              onClick={handleRandomWord}
              className="inline-flex items-center gap-1.5 text-[#111118] dark:text-[#F3F4F6] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.home.randomWord}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => onSelectWord(wordOfTheDay.slug)}
              className="text-start group cursor-pointer"
            >
              <p dir="ltr" className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#111118] dark:text-[#F3F4F6] group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                {wordOfTheDay.term}
                {wordOfTheDay.nativeScript && (
                  <span className="ms-3 font-sans text-2xl sm:text-3xl font-normal text-[#5B616E] dark:text-[#9CA3AF]">
                    {wordOfTheDay.nativeScript}
                  </span>
                )}
              </p>
            </button>
            <p dir="ltr" className="font-mono text-sm text-[#5B616E] dark:text-[#9CA3AF] mt-2">
              {wordOfTheDay.ipa} <span aria-hidden="true">·</span>{' '}
              <span className="font-sans italic">{wordOfTheDay.partOfSpeech}</span>{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-sans">{wordOfTheDay.region}</span>
            </p>
            <p dir="ltr" className="text-lg sm:text-xl text-[#22252E] dark:text-[#E5E7EB] leading-relaxed mt-5 max-w-2xl">
              {wordOfTheDay.definition}
            </p>
            <p dir="ltr" className="text-sm text-[#5B616E] dark:text-[#A0A6B4] mt-3 max-w-2xl leading-relaxed">
              {wordOfTheDay.simpleExplanation}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onSelectWord(wordOfTheDay.slug)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 rounded-lg transition-colors cursor-pointer"
              >
                <span>{t.home.openFullEntry}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'tools', tab: 'translator' })}
                className="text-sm font-medium text-[#2D313A] dark:text-[#D1D5DB] hover:text-indigo-700 dark:hover:text-indigo-300 underline underline-offset-4 cursor-pointer"
              >
                {t.home.tryTranslator}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF] mb-1.5">
                {t.home.exampleWild}
              </p>
              <p dir="ltr" className="font-serif italic text-base text-[#111118] dark:text-[#F3F4F6] leading-relaxed">
                “{wordOfTheDay.examples[0]?.sentence}”
              </p>
            </div>
            <div className="pt-4 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
              <p className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF] mb-1.5">
                {t.home.originContext}
              </p>
              <p dir="ltr" className="text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                {wordOfTheDay.origin}
              </p>
            </div>
            <div className="pt-3 border-t border-[#F0F1F4] dark:border-[#1E1E2A] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
              <span>
                {t.home.firstNoted}{' '}
                <span dir="ltr" className="text-[#111118] dark:text-[#F3F4F6] font-medium tabular-nums">
                  {wordOfTheDay.firstUsed}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{wordOfTheDay.contexts.slice(0, 2).join(', ')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Slang */}
      <section aria-labelledby="trending-heading">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 id="trending-heading" className="font-serif text-2xl sm:text-3xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
              {t.home.trendingHeading}
            </h2>
            <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] mt-1">
              {t.home.trendingSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'browse' })}
            className="text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.home.browseAll} {entries.length}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trendingEntries.map((entry) => (
            <EntryCard
              key={entry.slug}
              entry={entry}
              isFavorite={favorites.includes(entry.slug)}
              onSelect={onSelectWord}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </section>

      {/* Popular Categories & Editorial Feature */}
      <section aria-labelledby="categories-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-4 space-y-5">
          <h2 id="categories-heading" className="font-serif text-2xl sm:text-3xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
            {t.home.categoriesHeading}
          </h2>
          <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] leading-relaxed">
            {t.home.categoriesSubtitle}
          </p>
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#232331] bg-[#ECEEF2] dark:bg-[#171722]">
            {!cultureImgFailed ? (
              <img
                src={CULTURE_IMAGE}
                alt="International print magazines, cotton index cards, and headphones arranged on pale stone"
                referrerPolicy="no-referrer"
                onError={() => setCultureImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-[#161622] dark:to-[#101018]">
                <span className="font-serif text-lg text-[#5B616E]">16 Regional & Cultural Collections</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'categories' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
          >
            <span>{t.home.exploreAllCategories}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-x-8">
          {CATEGORIES.slice(0, 12).map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => onNavigate({ view: 'category', slug: cat.slug })}
              className="group text-start py-4 border-b border-[#E5E7EB] dark:border-[#222230] flex items-baseline justify-between gap-4 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm text-[#111118] dark:text-[#F3F4F6] group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                  {cat.name}
                </p>
                <p className="text-xs text-[#5B616E] dark:text-[#9CA3AF] truncate mt-0.5">
                  {cat.regionLabel}
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#5B616E] dark:text-[#9CA3AF] shrink-0">
                {categoryCounts[cat.slug] || 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recently Added */}
      <section aria-labelledby="recent-heading">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 id="recent-heading" className="font-serif text-2xl sm:text-3xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
              {t.home.recentlyAddedHeading}
            </h2>
            <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] mt-1">
              {t.home.recentlyAddedSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'community', tab: 'submit' })}
            className="text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.home.suggestWord}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recentlyAddedEntries.map((entry) => (
            <EntryCard
              key={entry.slug}
              entry={entry}
              isFavorite={favorites.includes(entry.slug)}
              onSelect={onSelectWord}
              onToggleFavorite={onToggleFavorite}
              variant="compact"
            />
          ))}
        </div>
      </section>

      {/* Recently Viewed (conditional when history exists) */}
      {recentlyViewedEntries.length > 0 && (
        <section aria-labelledby="viewed-heading" className="pt-4 border-t border-[#E5E7EB] dark:border-[#222230]">
          <div className="flex items-center justify-between mb-4">
            <h2 id="viewed-heading" className="text-sm font-semibold text-[#111118] dark:text-[#F3F4F6]">
              {t.home.continueReading}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'saved' })}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              {t.home.viewSavedHistory}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewedEntries.map((entry) => (
              <EntryCard
                key={entry.slug}
                entry={entry}
                isFavorite={favorites.includes(entry.slug)}
                onSelect={onSelectWord}
                onToggleFavorite={onToggleFavorite}
                variant="compact"
                showOrigin={false}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
