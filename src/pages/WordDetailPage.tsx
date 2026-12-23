import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Flag,
  GitCompare,
  Share2,
  Volume2,
} from 'lucide-react';
import { AppRoute, SlangEntry } from '../types/slang';
import { CATEGORY_MAP } from '../data/categories';
import { OriginStatusLabel } from '../components/OriginBadge';
import { EntryCard } from '../components/EntryCard';
import { useI18n } from '../i18n/i18nContext';

interface WordDetailPageProps {
  slug: string;
  entries: SlangEntry[];
  favorites: string[];
  onNavigate: (route: AppRoute) => void;
  onSelectWord: (slug: string) => void;
  onToggleFavorite: (slug: string) => void;
  onCompareWith: (slug: string) => void;
}

export function WordDetailPage({
  slug,
  entries,
  favorites,
  onNavigate,
  onSelectWord,
  onToggleFavorite,
  onCompareWith,
}: WordDetailPageProps) {
  const { t } = useI18n();
  const [copiedDef, setCopiedDef] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => a.term.localeCompare(b.term)),
    [entries]
  );

  const currentIndex = sortedEntries.findIndex((e) => e.slug === slug);
  const entry = currentIndex >= 0 ? sortedEntries[currentIndex] : undefined;
  const prevEntry = currentIndex > 0 ? sortedEntries[currentIndex - 1] : undefined;
  const nextEntry =
    currentIndex >= 0 && currentIndex < sortedEntries.length - 1
      ? sortedEntries[currentIndex + 1]
      : undefined;

  // Dynamic SEO title, meta description & Schema.org DefinedTerm JSON-LD
  useEffect(() => {
    if (!entry) return;
    const prevTitle = document.title;
    document.title = `${entry.term} — Meaning, Origin & Examples | SLANGIFY`;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        `${entry.term} (${entry.ipa}): ${entry.definition} Explore usage examples, cultural background, and origin status on SLANGIFY.`
      );
    }

    const jsonLdEl = document.getElementById('slangify-jsonld');
    const prevSchema = jsonLdEl?.textContent || '';
    if (jsonLdEl) {
      jsonLdEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'DefinedTerm',
        name: entry.term,
        description: entry.definition,
        inDefinedTermSet: 'SLANGIFY Global Slang Dictionary',
      });
    }

    return () => {
      document.title = prevTitle;
      if (jsonLdEl && prevSchema) jsonLdEl.textContent = prevSchema;
    };
  }, [entry]);

  useEffect(() => {
    setCopiedDef(false);
    setCopiedLink(false);
  }, [slug]);

  if (!entry) {
    return (
      <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-10 text-center max-w-xl mx-auto">
        <h1 className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
          Word not found
        </h1>
        <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] mt-2">
          We couldn’t find an entry for “{slug}”. It may have been renamed or removed from your local storage.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'browse' })}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-700 text-white hover:bg-indigo-800 cursor-pointer"
          >
            Browse dictionary
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'community', tab: 'submit' })}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] cursor-pointer"
          >
            Submit this word
          </button>
        </div>
      </div>
    );
  }

  const isFav = favorites.includes(entry.slug);
  const relatedEntries = entry.relatedSlugs
    .map((s) => entries.find((e) => e.slug === s))
    .filter((e): e is SlangEntry => Boolean(e));

  const copyText = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone();
      setTimeout(() => {
        setCopiedDef(false);
        setCopiedLink(false);
      }, 2200);
    } catch {
      // Fallback textarea copy for restricted iframe permissions
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        onDone();
        setTimeout(() => {
          setCopiedDef(false);
          setCopiedLink(false);
        }, 2200);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleCopyDefinition = () => {
    const text = `${entry.term} (${entry.ipa}) — ${entry.definition}\nExample: "${entry.examples[0]?.sentence || ''}"\nVia SLANGIFY`;
    copyText(text, () => setCopiedDef(true));
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/word/${encodeURIComponent(entry.slug)}`;
    copyText(shareUrl, () => setCopiedLink(true));
  };

  const handleSpeak = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(entry.term.replace(/\([^)]*\)/g, ''));
      utterance.rate = 0.92;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <article className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'browse' })}
          className="inline-flex items-center gap-1.5 text-sm text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t.word.backToDictionary}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
          {entry.categories.map((slugCat, i) => (
            <span key={slugCat} className="inline-flex items-center gap-2">
              {i > 0 && <span aria-hidden="true">·</span>}
              <button
                type="button"
                onClick={() => onNavigate({ view: 'category', slug: slugCat })}
                className="hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline cursor-pointer"
              >
                {CATEGORY_MAP[slugCat]?.shortName}
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Main asymmetric editorial reading canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-8">
          <header className="pb-6 border-b border-[#E5E7EB] dark:border-[#222230]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5B616E] dark:text-[#A0A6B4] mb-3">
              <span className="capitalize">{entry.popularity}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.country}</span>
              <span aria-hidden="true">·</span>
              <OriginStatusLabel status={entry.originStatus} />
              {entry.isCommunity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-indigo-700 dark:text-indigo-300">
                    Community contribution
                  </span>
                </>
              )}
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#111118] dark:text-[#F3F4F6]">
              {entry.term}
            </h1>
            {entry.nativeScript && (
              <p className="text-2xl text-[#5B616E] dark:text-[#A0A6B4] mt-2">
                {entry.nativeScript}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3 leading-normal">
              <span dir="ltr" className="font-mono text-sm leading-normal py-0.5 text-[#374151] dark:text-[#D1D5DB]">
                {entry.ipa}
              </span>
              <button
                type="button"
                onClick={handleSpeak}
                aria-label={`Listen to pronunciation of ${entry.term}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.word.listen}</span>
              </button>
              <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
              <span className="text-sm italic text-[#5B616E] dark:text-[#A0A6B4]">
                {entry.partOfSpeech}
              </span>
            </div>
            {entry.pronunciationNote && (
              <p className="text-xs text-[#5B616E] dark:text-[#9CA3AF] mt-1.5">
                {entry.pronunciationNote}
              </p>
            )}

            {/* Action bar */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleFavorite(entry.slug)}
                aria-pressed={isFav}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  isFav
                    ? 'bg-indigo-700 border-indigo-700 text-white dark:bg-indigo-500 dark:border-indigo-500'
                    : 'border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] hover:border-indigo-400'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                <span>{isFav ? t.word.saved : t.word.saveWord}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyDefinition}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A26] transition-colors cursor-pointer"
              >
                {copiedDef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDef ? t.word.copiedDefinition : t.word.copyDefinition}</span>
              </button>

              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A26] transition-colors cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? t.word.linkCopied : t.word.share}</span>
              </button>

              <button
                type="button"
                onClick={() => onCompareWith(entry.slug)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A26] transition-colors cursor-pointer"
              >
                <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.word.compare}</span>
              </button>
            </div>
          </header>

          {/* Definition */}
          <section aria-labelledby="def-heading" className="space-y-4">
            <h2 id="def-heading" className="text-xs font-semibold tracking-wide text-[#5B616E] dark:text-[#9CA3AF]">
              {t.word.definition}
            </h2>
            <p dir="ltr" className="text-xl sm:text-2xl font-medium text-[#111118] dark:text-[#F3F4F6] leading-snug max-w-2xl">
              {entry.definition}
            </p>
            <p className="text-base text-[#4B5160] dark:text-[#B4BAC8] leading-relaxed max-w-2xl">
              <strong className="font-semibold text-[#111118] dark:text-[#F3F4F6]">{t.word.everydayEnglish}</strong>{' '}
              <span dir="ltr">{entry.simpleExplanation}</span>
            </p>
          </section>

          {/* Examples */}
          <section aria-labelledby="examples-heading" className="space-y-4 pt-2">
            <h2 id="examples-heading" className="text-xs font-semibold tracking-wide text-[#5B616E] dark:text-[#9CA3AF]">
              {t.word.usageExamples}
            </h2>
            <div className="divide-y divide-[#ECEDF1] dark:divide-[#1F1F2D] border-t border-b border-[#ECEDF1] dark:border-[#1F1F2D]">
              {entry.examples.map((ex, idx) => (
                <figure key={idx} className="py-5">
                  <blockquote dir="ltr" className="font-serif italic text-lg sm:text-xl text-[#111118] dark:text-[#F3F4F6] leading-relaxed">
                    “{ex.sentence}”
                  </blockquote>
                  {ex.context && (
                    <figcaption className="text-xs text-[#5B616E] dark:text-[#9CA3AF] mt-2">
                      Context: {ex.context}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>

          {/* Origin & Cultural background */}
          <section aria-labelledby="origin-heading" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="origin-heading" className="text-xs font-semibold tracking-wide text-[#5B616E] dark:text-[#9CA3AF]">
                {t.word.originBackground}
              </h2>
              <OriginStatusLabel status={entry.originStatus} />
            </div>
            <p dir="ltr" className="text-base text-[#2D313A] dark:text-[#D1D5DB] leading-relaxed max-w-2xl">
              {entry.origin}
            </p>
            {entry.originNote && (
              <p dir="ltr" className="text-sm text-[#5B616E] dark:text-[#A0A6B4] leading-relaxed max-w-2xl">
                {entry.originNote}
              </p>
            )}
            {entry.culturalNote && (
              <div className="mt-4 p-4 rounded-xl bg-[#F4F5F8] dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] max-w-2xl">
                <p className="text-xs font-semibold text-[#111118] dark:text-[#F3F4F6] mb-1">
                  {t.word.respectfulAttribution}
                </p>
                <p className="text-sm text-[#4B5160] dark:text-[#A9B0BE] leading-relaxed">
                  {entry.culturalNote}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Margin metadata column */}
        <aside className="lg:col-span-4 space-y-6 bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6">
          <dl className="divide-y divide-[#F0F1F4] dark:divide-[#1E1E2A] text-sm">
            <div className="pb-3.5">
              <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.regionOfOrigin}</dt>
              <dd className="font-medium text-[#111118] dark:text-[#F3F4F6] mt-0.5">{entry.region}</dd>
            </div>
            <div className="py-3.5">
              <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.firstKnownPeriod}</dt>
              <dd className="font-medium tabular-nums text-[#111118] dark:text-[#F3F4F6] mt-0.5">
                {entry.firstUsed}
              </dd>
            </div>
            <div className="py-3.5">
              <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.popularity}</dt>
              <dd className="font-medium capitalize text-[#111118] dark:text-[#F3F4F6] mt-0.5">
                {entry.popularity}
              </dd>
            </div>
            <div className="py-3.5">
              <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.tone}</dt>
              <dd className="text-[#111118] dark:text-[#F3F4F6] mt-0.5 capitalize">
                {entry.tones.join(' · ')}
              </dd>
            </div>
            <div className="py-3.5">
              <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.commonContexts}</dt>
              <dd className="text-[#111118] dark:text-[#F3F4F6] mt-0.5">
                {entry.contexts.join(' · ')}
              </dd>
            </div>
            {entry.synonyms.length > 0 && (
              <div className="py-3.5">
                <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.synonyms}</dt>
                <dd className="text-[#111118] dark:text-[#F3F4F6] mt-0.5">
                  {entry.synonyms.join(', ')}
                </dd>
              </div>
            )}
            <div className="pt-3.5">
              <dt className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.addedToArchive}</dt>
              <dd className="font-mono text-xs text-[#5B616E] dark:text-[#A0A6B4] mt-0.5 tabular-nums">
                {entry.addedAt}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() =>
              onNavigate({ view: 'community', tab: 'report', reportSlug: entry.slug })
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-amber-700 dark:hover:text-amber-400 border border-[#E5E7EB] dark:border-[#232331] rounded-lg transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.word.reportInaccurate}</span>
          </button>
        </aside>
      </div>

      {/* Related Slang */}
      {relatedEntries.length > 0 && (
        <section aria-labelledby="related-heading" className="pt-8 border-t border-[#E5E7EB] dark:border-[#222230]">
          <h2 id="related-heading" className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6] mb-5">
            {t.word.relatedExpressions}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedEntries.map((rel) => (
              <EntryCard
                key={rel.slug}
                entry={rel}
                isFavorite={favorites.includes(rel.slug)}
                onSelect={onSelectWord}
                onToggleFavorite={onToggleFavorite}
                variant="compact"
              />
            ))}
          </div>
        </section>
      )}

      {/* Previous / Next Word Navigation */}
      <nav
        aria-label="Adjacent dictionary entries"
        className="pt-8 border-t border-[#E5E7EB] dark:border-[#222230] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
      >
        {prevEntry ? (
          <button
            type="button"
            onClick={() => onSelectWord(prevEntry.slug)}
            className="text-start group inline-flex items-center gap-3 p-4 rounded-xl border border-[#E5E7EB] dark:border-[#232331] hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180 text-[#5B616E] group-hover:text-indigo-700 dark:group-hover:text-indigo-300 shrink-0" />
            <div>
              <span className="block text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.previousWord}</span>
              <span className="font-serif text-lg font-semibold text-[#111118] dark:text-[#F3F4F6]">
                {prevEntry.term}
              </span>
            </div>
          </button>
        ) : (
          <div />
        )}

        {nextEntry ? (
          <button
            type="button"
            onClick={() => onSelectWord(nextEntry.slug)}
            className="text-end group inline-flex items-center justify-end gap-3 p-4 rounded-xl border border-[#E5E7EB] dark:border-[#232331] hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
          >
            <div>
              <span className="block text-xs text-[#5B616E] dark:text-[#9CA3AF]">{t.word.nextWord}</span>
              <span className="font-serif text-lg font-semibold text-[#111118] dark:text-[#F3F4F6]">
                {nextEntry.term}
              </span>
            </div>
            <ArrowRight className="w-4 h-4 rtl:rotate-180 text-[#5B616E] group-hover:text-indigo-700 dark:group-hover:text-indigo-300 shrink-0" />
          </button>
        ) : (
          <div />
        )}
      </nav>
    </article>
  );
}
