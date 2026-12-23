import {
  CategorySlug,
  OriginStatus,
  PopularityLevel,
  SlangEntry,
  ToneLabel,
} from '../types/slang';

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7af\u1780-\u17ff\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;

  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);

  for (let j = 0; j <= t.length; j++) prev[j] = j;

  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

export interface SearchFilterOptions {
  query?: string;
  category?: CategorySlug | 'all';
  country?: string | 'all';
  popularity?: PopularityLevel | 'all';
  tone?: ToneLabel | 'all';
  originStatus?: OriginStatus | 'all';
  sortBy?: 'relevance' | 'alphabetical' | 'popularity' | 'recent';
}

export interface ScoredEntry {
  entry: SlangEntry;
  score: number;
  matchReason: 'exact' | 'prefix' | 'fuzzy' | 'definition' | 'synonym' | 'origin' | 'none';
}

function getSearchableHeadwords(entry: SlangEntry): string[] {
  const base = normalizeText(entry.term);
  const withoutParens = normalizeText(entry.term.replace(/\([^)]*\)/g, ' '));
  const native = entry.nativeScript ? normalizeText(entry.nativeScript) : '';
  return [base, withoutParens, native].filter(Boolean);
}

export function scoreEntry(entry: SlangEntry, rawQuery: string): ScoredEntry {
  const query = normalizeText(rawQuery);
  if (!query) {
    return { entry, score: entry.popularityScore, matchReason: 'none' };
  }

  const headwords = getSearchableHeadwords(entry);
  for (const hw of headwords) {
    if (hw === query) {
      return { entry, score: 1000 + entry.popularityScore, matchReason: 'exact' };
    }
  }
  for (const hw of headwords) {
    if (hw.startsWith(query)) {
      return { entry, score: 750 + entry.popularityScore, matchReason: 'prefix' };
    }
  }
  for (const hw of headwords) {
    if (hw.includes(query)) {
      return { entry, score: 620 + entry.popularityScore, matchReason: 'prefix' };
    }
  }

  // Exact synonym match
  const normalizedSynonyms = entry.synonyms.map(normalizeText);
  if (normalizedSynonyms.some((s) => s === query || s.startsWith(query) || s.includes(query))) {
    return { entry, score: 500 + entry.popularityScore, matchReason: 'synonym' };
  }

  // Fuzzy match against term tokens / headwords
  const maxAllowed = query.length <= 3 ? 1 : query.length <= 6 ? 2 : 3;
  let bestDist = Infinity;
  for (const hw of headwords) {
    const d = levenshtein(query, hw);
    if (d < bestDist) bestDist = d;
    for (const token of hw.split(' ')) {
      if (token.length >= 2) {
        const td = levenshtein(query, token);
        if (td < bestDist) bestDist = td;
      }
    }
  }
  if (bestDist <= maxAllowed) {
    return {
      entry,
      score: 420 - bestDist * 65 + entry.popularityScore * 0.5,
      matchReason: 'fuzzy',
    };
  }

  // Definition & simple explanation substring match
  const defText = normalizeText(`${entry.definition} ${entry.simpleExplanation}`);
  if (defText.includes(query)) {
    return { entry, score: 260 + entry.popularityScore * 0.4, matchReason: 'definition' };
  }

  // Multi-word token match in definition/origin
  const queryTokens = query.split(' ').filter((t) => t.length >= 2);
  if (queryTokens.length > 0) {
    const fullHaystack = normalizeText(
      `${entry.term} ${entry.definition} ${entry.simpleExplanation} ${entry.origin} ${entry.synonyms.join(' ')} ${entry.country} ${entry.contexts.join(' ')}`
    );
    const hits = queryTokens.filter((t) => fullHaystack.includes(t)).length;
    if (hits === queryTokens.length) {
      return { entry, score: 210 + hits * 20, matchReason: 'origin' };
    }
    if (queryTokens.length >= 2 && hits >= Math.ceil(queryTokens.length * 0.6)) {
      return { entry, score: 120 + hits * 15, matchReason: 'origin' };
    }
  }

  return { entry, score: 0, matchReason: 'none' };
}

export function filterAndSearchEntries(
  entries: SlangEntry[],
  options: SearchFilterOptions
): SlangEntry[] {
  const {
    query = '',
    category = 'all',
    country = 'all',
    popularity = 'all',
    tone = 'all',
    originStatus = 'all',
    sortBy = query.trim() ? 'relevance' : 'popularity',
  } = options;

  const filtered = entries.filter((entry) => {
    if (category !== 'all' && !entry.categories.includes(category)) return false;
    if (country !== 'all' && entry.country !== country) return false;
    if (popularity !== 'all' && entry.popularity !== popularity) return false;
    if (tone !== 'all' && !entry.tones.includes(tone)) return false;
    if (originStatus !== 'all' && entry.originStatus !== originStatus) return false;
    return true;
  });

  const trimmed = query.trim();
  const scored = trimmed
    ? filtered.map((entry) => scoreEntry(entry, trimmed)).filter((s) => s.score > 0)
    : filtered.map((entry) => ({ entry, score: entry.popularityScore, matchReason: 'none' as const }));

  scored.sort((a, b) => {
    if (sortBy === 'alphabetical') {
      return a.entry.term.localeCompare(b.entry.term);
    }
    if (sortBy === 'recent') {
      return b.entry.addedAt.localeCompare(a.entry.addedAt) || b.entry.popularityScore - a.entry.popularityScore;
    }
    if (sortBy === 'popularity') {
      return b.entry.popularityScore - a.entry.popularityScore || a.entry.term.localeCompare(b.entry.term);
    }
    return b.score - a.score || b.entry.popularityScore - a.entry.popularityScore;
  });

  return scored.map((s) => s.entry);
}

export function getAutocompleteSuggestions(
  entries: SlangEntry[],
  query: string,
  limit = 6
): SlangEntry[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  return filterAndSearchEntries(entries, { query: trimmed, sortBy: 'relevance' }).slice(0, limit);
}

export function getDidYouMeanSuggestions(
  entries: SlangEntry[],
  query: string,
  limit = 5
): SlangEntry[] {
  const normalized = normalizeText(query);
  if (!normalized) return [];

  return entries
    .map((entry) => {
      const candidates = getSearchableHeadwords(entry);
      let best = Infinity;
      for (const c of candidates) {
        best = Math.min(best, levenshtein(normalized, c));
        for (const tok of c.split(' ')) {
          if (tok.length >= 2) {
            best = Math.min(best, levenshtein(normalized, tok));
          }
        }
      }
      return { entry, dist: best };
    })
    .filter((item) => item.dist <= Math.max(4, Math.floor(normalized.length * 0.75)))
    .sort((a, b) => a.dist - b.dist || b.entry.popularityScore - a.entry.popularityScore)
    .slice(0, limit)
    .map((item) => item.entry);
}
