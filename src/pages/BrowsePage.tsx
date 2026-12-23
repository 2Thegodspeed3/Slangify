import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, SearchX } from 'lucide-react';
import {
  AppRoute,
  CategorySlug,
  OriginStatus,
  PopularityLevel,
  SlangEntry,
  ToneLabel,
} from '../types/slang';
import { CATEGORIES } from '../data/categories';
import { ALL_POPULARITY, ALL_TONES } from '../data/dictionary';
import {
  filterAndSearchEntries,
  getDidYouMeanSuggestions,
} from '../utils/search';
import { SearchAutocomplete } from '../components/SearchAutocomplete';
import { EntryCard } from '../components/EntryCard';
import { useI18n } from '../i18n/i18nContext';

interface BrowsePageProps {
  entries: SlangEntry[];
  favorites: string[];
  searchHistory: string[];
  initialQuery?: string;
  initialCategory?: CategorySlug;
  onNavigate: (route: AppRoute) => void;
  onSelectWord: (slug: string) => void;
  onRecordSearch: (query: string) => void;
  onToggleFavorite: (slug: string) => void;
}

export function BrowsePage({
  entries,
  favorites,
  searchHistory,
  initialQuery = '',
  initialCategory,
  onNavigate,
  onSelectWord,
  onRecordSearch,
  onToggleFavorite,
}: BrowsePageProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [category, setCategory] = useState<CategorySlug | 'all'>(initialCategory || 'all');
  const [country, setCountry] = useState<string>('all');
  const [popularity, setPopularity] = useState<PopularityLevel | 'all'>('all');
  const [tone, setTone] = useState<ToneLabel | 'all'>('all');
  const [originStatus, setOriginStatus] = useState<OriginStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'alphabetical' | 'popularity' | 'recent'>(
    initialQuery ? 'relevance' : 'popularity'
  );

  useEffect(() => {
    setQuery(initialQuery);
    setAppliedQuery(initialQuery);
    if (initialQuery) setSortBy('relevance');
  }, [initialQuery]);

  useEffect(() => {
    setCategory(initialCategory || 'all');
  }, [initialCategory]);

  const countries = useMemo(() => {
    return Array.from(new Set(entries.map((e) => e.country))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [entries]);

  const results = useMemo(() => {
    return filterAndSearchEntries(entries, {
      query: appliedQuery,
      category,
      country,
      popularity,
      tone,
      originStatus,
      sortBy,
    });
  }, [entries, appliedQuery, category, country, popularity, tone, originStatus, sortBy]);

  const didYouMean = useMemo(() => {
    if (results.length > 0 || !appliedQuery.trim()) return [];
    return getDidYouMeanSuggestions(entries, appliedQuery, 5);
  }, [entries, results.length, appliedQuery]);

  const activeFilterCount = [
    category !== 'all',
    country !== 'all',
    popularity !== 'all',
    tone !== 'all',
    originStatus !== 'all',
  ].filter(Boolean).length;

  const resetFilters = () => {
    setQuery('');
    setAppliedQuery('');
    setCategory('all');
    setCountry('all');
    setPopularity('all');
    setTone('all');
    setOriginStatus('all');
    setSortBy('popularity');
  };

  const handleSubmit = (next: string) => {
    setAppliedQuery(next);
    if (next.trim()) {
      onRecordSearch(next.trim());
      setSortBy('relevance');
    }
  };

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
          {t.browse.title}
        </h1>
        <p className="text-sm sm:text-base text-[#5B616E] dark:text-[#A0A6B4] mt-2">
          {t.browse.subtitle} ({entries.length})
        </p>

        <div className="mt-5">
          <SearchAutocomplete
            entries={entries}
            value={query}
            onChange={(val) => {
              setQuery(val);
              if (!val.trim()) setAppliedQuery('');
            }}
            onSubmitSearch={handleSubmit}
            onSelectEntry={onSelectWord}
            searchHistory={searchHistory}
            size="compact"
          />
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
            <span>{t.browse.category}</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategorySlug | 'all')}
              className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="all">{t.browse.allCategories}</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.shortName}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
            <span>{t.browse.countryRegion}</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="all">{t.browse.allRegions}</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
            <span>{t.browse.popularity}</span>
            <select
              value={popularity}
              onChange={(e) => setPopularity(e.target.value as PopularityLevel | 'all')}
              className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="all">{t.browse.anyLevel}</option>
              {ALL_POPULARITY.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
            <span>{t.browse.tone}</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as ToneLabel | 'all')}
              className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="all">{t.browse.anyTone}</option>
              {ALL_TONES.map((tn) => (
                <option key={tn} value={tn}>
                  {tn.charAt(0).toUpperCase() + tn.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
            <span>{t.browse.originConfidence}</span>
            <select
              value={originStatus}
              onChange={(e) => setOriginStatus(e.target.value as OriginStatus | 'all')}
              className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="all">{t.browse.allOrigins}</option>
              <option value="verified">{t.card.verified}</option>
              <option value="disputed">{t.card.disputed}</option>
              <option value="uncertain">{t.card.uncertain}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
            <span>{t.browse.sortBy}</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'relevance' | 'alphabetical' | 'popularity' | 'recent'
                )
              }
              className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="relevance">{t.browse.relevance}</option>
              <option value="popularity">{t.browse.popularity}</option>
              <option value="alphabetical">{t.browse.alphabetical}</option>
              <option value="recent">{t.browse.recent}</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-[#F0F1F4] dark:border-[#1E1E2A] text-xs text-[#5B616E] dark:text-[#9CA3AF]">
          <span className="tabular-nums">
            {t.browse.showing} <strong className="text-[#111118] dark:text-[#F3F4F6]">{results.length}</strong>{' '}
            {results.length === 1 ? t.browse.expression : t.browse.expressions}
            {appliedQuery.trim() ? ` · “${appliedQuery.trim()}”` : ''}
          </span>
          {(activeFilterCount > 0 || appliedQuery.trim()) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.browse.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Results or Empty State */}
      {results.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map((entry) => (
            <EntryCard
              key={entry.slug}
              entry={entry}
              isFavorite={favorites.includes(entry.slug)}
              onSelect={onSelectWord}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-8 sm:p-12 text-center">
          <SearchX className="w-10 h-10 text-[#767D8C] mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
            {t.browse.noResultsTitle}
          </h2>
          <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] mt-2 max-w-md mx-auto">
            {t.browse.noResultsBody}
          </p>

          {didYouMean.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF] mb-2">
                {t.browse.didYouMean}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {didYouMean.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onSelectWord(item.slug)}
                    className="px-3.5 py-2 text-sm font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] hover:border-indigo-500 text-[#111118] dark:text-[#F3F4F6] transition-colors cursor-pointer"
                  >
                    {item.term}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1D1D29] cursor-pointer"
            >
              {t.browse.showAll}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'community', tab: 'submit' })}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white cursor-pointer"
            >
              {t.browse.suggestMissing}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
