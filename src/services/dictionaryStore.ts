import {
  CommunitySubmission,
  DefinitionReport,
  SlangEntry,
} from '../types/slang';
import { slugify } from '../utils/slug';

const KEYS = {
  favorites: 'slangify_favorites',
  searchHistory: 'slangify_search_history',
  recentlyViewed: 'slangify_recently_viewed',
  submissions: 'slangify_submissions',
  approvedEntries: 'slangify_approved_entries',
  reports: 'slangify_reports',
  quizBest: 'slangify_quiz_best',
  theme: 'slangify_theme',
} as const;

export function safeReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteJSON<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const INITIAL_SEED_SUBMISSIONS: CommunitySubmission[] = [
  {
    id: 'seed-sub-1',
    submittedAt: '2026-03-08',
    submittedBy: 'Mina R.',
    term: 'Brain rot',
    ipa: '/breɪn rɒt/',
    partOfSpeech: 'noun',
    definition: 'Playful term for the hazy mental state after scrolling too many absurd short-form videos or layered memes.',
    simpleExplanation: 'When your group chat is nothing but hyper-specific meme quotes and your brain feels mildly melted.',
    exampleSentence: 'I stayed up watching niche soup tier lists until pure brain rot kicked in.',
    origin: 'Recorded as early as 1854 by Henry David Thoreau in Walden, then revived online in 2023–2024 as Oxford’s 2024 Word of the Year.',
    originStatus: 'verified',
    country: 'International',
    categories: ['internet', 'gen-z', 'tiktok'],
    tones: ['funny', 'ironic', 'casual'],
    contexts: ['TikTok', 'Social media', 'Gen Z'],
    status: 'pending',
  },
];

export const INITIAL_SEED_REPORTS: DefinitionReport[] = [
  {
    id: 'seed-rep-1',
    entrySlug: 'simp',
    entryTerm: 'Simp',
    reason: 'wrong-origin',
    details: 'Suggest keeping the disputed note prominent so readers know the viral backronym is not historically verified.',
    reportedBy: 'Devon K.',
    reportedAt: '2026-03-07',
    status: 'open',
  },
];

export function loadFavorites(): string[] {
  return safeReadJSON<string[]>(KEYS.favorites, []);
}
export function saveFavorites(slugs: string[]): boolean {
  return safeWriteJSON(KEYS.favorites, Array.from(new Set(slugs)));
}

export function loadSearchHistory(): string[] {
  return safeReadJSON<string[]>(KEYS.searchHistory, []);
}
export function saveSearchHistory(terms: string[]): boolean {
  return safeWriteJSON(KEYS.searchHistory, terms.slice(0, 14));
}

export function loadRecentlyViewed(): string[] {
  return safeReadJSON<string[]>(KEYS.recentlyViewed, []);
}
export function saveRecentlyViewed(slugs: string[]): boolean {
  return safeWriteJSON(KEYS.recentlyViewed, slugs.slice(0, 16));
}

export function loadApprovedEntries(): SlangEntry[] {
  return safeReadJSON<SlangEntry[]>(KEYS.approvedEntries, []);
}
export function saveApprovedEntries(entries: SlangEntry[]): boolean {
  return safeWriteJSON(KEYS.approvedEntries, entries);
}

export function loadSubmissions(): CommunitySubmission[] {
  return safeReadJSON<CommunitySubmission[]>(KEYS.submissions, INITIAL_SEED_SUBMISSIONS);
}
export function saveSubmissions(submissions: CommunitySubmission[]): boolean {
  return safeWriteJSON(KEYS.submissions, submissions);
}

export function loadReports(): DefinitionReport[] {
  return safeReadJSON<DefinitionReport[]>(KEYS.reports, INITIAL_SEED_REPORTS);
}
export function saveReports(reports: DefinitionReport[]): boolean {
  return safeWriteJSON(KEYS.reports, reports);
}

export function loadQuizBest(): { bestPct: number; totalPlayed: number } {
  return safeReadJSON<{ bestPct: number; totalPlayed: number }>(KEYS.quizBest, {
    bestPct: 0,
    totalPlayed: 0,
  });
}
export function saveQuizBest(stats: { bestPct: number; totalPlayed: number }): boolean {
  return safeWriteJSON(KEYS.quizBest, stats);
}

export function loadTheme(): 'light' | 'dark' {
  try {
    return window.localStorage.getItem(KEYS.theme) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore storage quota errors
  }
}

export function submissionToEntry(sub: CommunitySubmission, existingSlugs: Set<string>): SlangEntry {
  const baseSlug = slugify(sub.term);
  let slug = baseSlug;
  let counter = 2;
  while (existingSlugs.has(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return {
    id: `comm-${sub.id}`,
    slug,
    term: sub.term.trim(),
    nativeScript: sub.nativeScript?.trim() || undefined,
    ipa: sub.ipa.trim() || 'IPA pending',
    partOfSpeech: sub.partOfSpeech,
    definition: sub.definition.trim(),
    simpleExplanation: sub.simpleExplanation.trim() || sub.definition.trim(),
    examples: [{ sentence: sub.exampleSentence.trim(), context: 'Community submission' }],
    origin: sub.origin.trim() || 'Community-contributed entry; origin pending further verification.',
    originStatus: sub.originStatus,
    originNote: 'Submitted by a community contributor and approved via local moderation.',
    country: sub.country.trim() || 'International',
    region: sub.country.trim() || 'Global',
    popularity: 'common',
    popularityScore: 68,
    firstUsed: 'Community contributed',
    addedAt: new Date().toISOString().slice(0, 10),
    relatedSlugs: [],
    synonyms: [],
    tones: sub.tones.length > 0 ? sub.tones : ['casual'],
    contexts: sub.contexts.length > 0 ? sub.contexts : ['Everyday conversation'],
    categories: sub.categories.length > 0 ? sub.categories : ['internet'],
    isCommunity: true,
  };
}
