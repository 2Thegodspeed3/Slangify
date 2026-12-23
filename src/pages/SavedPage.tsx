import { Bookmark, Clock, Download, Trash2 } from 'lucide-react';
import { AppRoute, SlangEntry } from '../types/slang';
import { EntryCard } from '../components/EntryCard';
import { useI18n } from '../i18n/i18nContext';

interface SavedPageProps {
  entries: SlangEntry[];
  favorites: string[];
  recentlyViewed: string[];
  searchHistory: string[];
  onNavigate: (route: AppRoute) => void;
  onSelectWord: (slug: string) => void;
  onToggleFavorite: (slug: string) => void;
  onSubmitSearch: (query: string) => void;
  onClearHistory: () => void;
  onClearViewed: () => void;
}

export function SavedPage({
  entries,
  favorites,
  recentlyViewed,
  searchHistory,
  onNavigate,
  onSelectWord,
  onToggleFavorite,
  onSubmitSearch,
  onClearHistory,
  onClearViewed,
}: SavedPageProps) {
  const { t } = useI18n();
  const favoriteEntries = favorites
    .map((slug) => entries.find((e) => e.slug === slug))
    .filter((e): e is SlangEntry => Boolean(e));

  const viewedEntries = recentlyViewed
    .map((slug) => entries.find((e) => e.slug === slug))
    .filter((e): e is SlangEntry => Boolean(e));

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      favorites: favoriteEntries.map((e) => ({
        term: e.term,
        ipa: e.ipa,
        definition: e.definition,
        origin: e.origin,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'slangify-saved-words.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
            {t.saved.title}
          </h1>
          <p className="text-sm sm:text-base text-[#5B616E] dark:text-[#A0A6B4] mt-2">
            {t.saved.subtitle}
          </p>
        </div>

        {favoriteEntries.length > 0 && (
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] hover:border-indigo-400 cursor-pointer w-fit"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.saved.exportJson}</span>
          </button>
        )}
      </div>

      {/* Bookmarks */}
      <section aria-labelledby="saved-fav-heading" className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 id="saved-fav-heading" className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6] tabular-nums">
            {t.saved.bookmarkedWords} ({favoriteEntries.length})
          </h2>
        </div>

        {favoriteEntries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {favoriteEntries.map((entry) => (
              <EntryCard
                key={entry.slug}
                entry={entry}
                isFavorite
                onSelect={onSelectWord}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-8 text-center">
            <Bookmark className="w-8 h-8 text-[#767D8C] mx-auto mb-3" aria-hidden="true" />
            <p className="font-medium text-sm text-[#111118] dark:text-[#F3F4F6]">
              {t.saved.noBookmarksTitle}
            </p>
            <p className="text-xs text-[#5B616E] dark:text-[#A0A6B4] mt-1 max-w-sm mx-auto">
              {t.saved.noBookmarksBody}
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'browse' })}
              className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 text-white cursor-pointer"
            >
              {t.saved.exploreDictionary}
            </button>
          </div>
        )}
      </section>

      {/* Recently viewed */}
      <section aria-labelledby="saved-viewed-heading" className="space-y-5 pt-6 border-t border-[#E5E7EB] dark:border-[#222230]">
        <div className="flex items-center justify-between gap-4">
          <h2 id="saved-viewed-heading" className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6] tabular-nums">
            {t.saved.recentlyViewed} ({viewedEntries.length})
          </h2>
          {viewedEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearViewed}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.saved.clear}</span>
            </button>
          )}
        </div>

        {viewedEntries.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {viewedEntries.map((entry) => (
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
        ) : (
          <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
            —
          </p>
        )}
      </section>

      {/* Search History */}
      <section aria-labelledby="saved-history-heading" className="space-y-4 pt-6 border-t border-[#E5E7EB] dark:border-[#222230]">
        <div className="flex items-center justify-between gap-4">
          <h2 id="saved-history-heading" className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6] tabular-nums">
            {t.saved.searchHistory} ({searchHistory.length})
          </h2>
          {searchHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.saved.clear}</span>
            </button>
          )}
        </div>

        {searchHistory.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {searchHistory.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSubmitSearch(term)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] text-[#2D313A] dark:text-[#D1D5DB] hover:border-indigo-400 cursor-pointer"
              >
                <Clock className="w-3 h-3 text-[#767D8C]" aria-hidden="true" />
                <span>{term}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
            No recent searches recorded yet.
          </p>
        )}
      </section>
    </div>
  );
}
