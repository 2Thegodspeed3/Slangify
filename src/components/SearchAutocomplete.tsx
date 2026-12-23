import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { SlangEntry } from '../types/slang';
import { getAutocompleteSuggestions } from '../utils/search';
import { CATEGORY_MAP } from '../data/categories';
import { useI18n } from '../i18n/i18nContext';

interface SearchAutocompleteProps {
  entries: SlangEntry[];
  value: string;
  onChange: (next: string) => void;
  onSubmitSearch: (query: string) => void;
  onSelectEntry: (slug: string) => void;
  searchHistory?: string[];
  placeholder?: string;
  size?: 'hero' | 'compact';
  autoFocus?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function SearchAutocomplete({
  entries,
  value,
  onChange,
  onSubmitSearch,
  onSelectEntry,
  searchHistory = [],
  placeholder,
  size = 'hero',
  autoFocus = false,
  inputRef,
}: SearchAutocompleteProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const suggestions = useMemo(() => {
    return value.trim() ? getAutocompleteSuggestions(entries, value, 6) : [];
  }, [entries, value]);

  const showHistory = open && !value.trim() && searchHistory.length > 0;
  const showSuggestions = open && value.trim().length > 0;
  const itemCount = showSuggestions ? suggestions.length : showHistory ? Math.min(searchHistory.length, 5) : 0;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setActiveIndex(-1);
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((prev) => (itemCount === 0 ? -1 : (prev + 1) % itemCount));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (itemCount === 0 ? -1 : (prev - 1 + itemCount) % itemCount));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && showSuggestions && suggestions[activeIndex]) {
        const picked = suggestions[activeIndex];
        setOpen(false);
        onSelectEntry(picked.slug);
      } else if (activeIndex >= 0 && showHistory && searchHistory[activeIndex]) {
        const term = searchHistory[activeIndex];
        onChange(term);
        setOpen(false);
        onSubmitSearch(term);
      } else if (value.trim()) {
        setOpen(false);
        onSubmitSearch(value.trim());
      } else {
        setOpen(false);
        onSubmitSearch('');
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          onSubmitSearch(value.trim());
        }}
        role="search"
        aria-label="Search slang dictionary"
        className={`flex items-center gap-2 bg-white dark:bg-[#13131B] border border-[#D4D7DF] dark:border-[#2A2A3B] rounded-xl transition-all duration-150 focus-within:border-indigo-600 dark:focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-600/15 dark:focus-within:ring-indigo-400/20 ${
          size === 'hero' ? 'px-4 py-2.5 sm:py-3 shadow-sm' : 'px-3 py-2'
        }`}
      >
        <Search
          className={`shrink-0 text-[#5B616E] dark:text-[#9CA3AF] ${
            size === 'hero' ? 'w-5 h-5' : 'w-4 h-4'
          }`}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          placeholder={placeholder ?? t.home.searchPlaceholder}
          role="combobox"
          aria-expanded={showSuggestions || showHistory}
          aria-controls={listId}
          aria-autocomplete="list"
          className={`w-full bg-transparent text-[#111118] dark:text-[#F3F4F6] placeholder:text-[#767D8C] dark:placeholder:text-[#6B7280] focus:outline-none ${
            size === 'hero' ? 'text-base' : 'text-sm'
          }`}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(true);
            }}
            aria-label="Clear search"
            className="p-1.5 rounded-lg text-[#5B616E] hover:text-[#111118] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1D1D29] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className={`shrink-0 font-medium text-white bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            size === 'hero' ? 'px-4 py-2 text-sm' : 'px-3 py-1.5 text-xs'
          }`}
        >
          {t.home.searchButton}
        </button>
      </form>

      {(showSuggestions || showHistory) && (
        <div
          id={listId}
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-2 bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#2A2A3B] rounded-xl shadow-lg overflow-hidden"
        >
          {showSuggestions && suggestions.length > 0 && (
            <ul className="divide-y divide-[#F1F2F5] dark:divide-[#1F1F2D]">
              {suggestions.map((entry, idx) => (
                <li key={entry.slug} role="option" aria-selected={activeIndex === idx}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelectEntry(entry.slug);
                    }}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                      activeIndex === idx
                        ? 'bg-indigo-50 dark:bg-indigo-500/15'
                        : 'hover:bg-[#F7F8FA] dark:hover:bg-[#1A1A26]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-base font-semibold text-[#111118] dark:text-[#F3F4F6]">
                          {entry.term}
                        </span>
                        {entry.nativeScript && (
                          <span className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                            {entry.nativeScript}
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-[#5B616E] dark:text-[#9CA3AF]">
                          {entry.ipa}
                        </span>
                      </div>
                      <p className="text-xs text-[#5B616E] dark:text-[#A0A6B4] truncate mt-0.5">
                        {entry.definition}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#5B616E] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
                      {entry.categories[0] ? CATEGORY_MAP[entry.categories[0]]?.shortName : entry.country}
                    </span>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSubmitSearch(value.trim());
                  }}
                  className="w-full px-4 py-2.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-[#FAFAFC] dark:bg-[#0F0F16] hover:bg-indigo-50 dark:hover:bg-indigo-500/10 flex items-center justify-between cursor-pointer"
                >
                  <span>View all results for “{value.trim()}”</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            </ul>
          )}

          {showSuggestions && suggestions.length === 0 && (
            <div className="px-4 py-4 text-sm text-[#5B616E] dark:text-[#A0A6B4]">
              No direct matches for “{value.trim()}”. Press Enter to check similar spellings or browse all entries.
            </div>
          )}

          {showHistory && (
            <div>
              <p className="px-4 pt-3 pb-1.5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">
                {t.home.recentlySearched}
              </p>
              <ul className="pb-1">
                {searchHistory.slice(0, 5).map((term, idx) => (
                  <li key={term} role="option" aria-selected={activeIndex === idx}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(term);
                        setOpen(false);
                        onSubmitSearch(term);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 transition-colors cursor-pointer ${
                        activeIndex === idx
                          ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200'
                          : 'text-[#2D313A] dark:text-[#D1D5DB] hover:bg-[#F7F8FA] dark:hover:bg-[#1A1A26]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-[#767D8C] shrink-0" aria-hidden="true" />
                      <span>{term}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
