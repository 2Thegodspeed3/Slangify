import { AppRoute, CategorySlug, SlangEntry } from '../types/slang';
import { CATEGORY_MAP } from '../data/categories';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'entry';
}

export function getWordOfTheDay(entries: SlangEntry[], date: Date = new Date()): SlangEntry {
  if (entries.length === 0) {
    throw new Error('Cannot pick Word of the Day from an empty dictionary');
  }
  const dayKey =
    date.getUTCFullYear() * 372 + (date.getUTCMonth() + 1) * 31 + date.getUTCDate();
  const curated = entries.filter((e) => e.popularityScore >= 75);
  const pool = curated.length >= 10 ? curated : entries;
  return pool[Math.abs(dayKey) % pool.length];
}

export function buildHash(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'browse': {
      const params = new URLSearchParams();
      if (route.query) params.set('q', route.query);
      if (route.category) params.set('cat', route.category);
      const qs = params.toString();
      return qs ? `#/browse?${qs}` : '#/browse';
    }
    case 'categories':
      return '#/categories';
    case 'category':
      return `#/category/${encodeURIComponent(route.slug)}`;
    case 'word':
      return `#/word/${encodeURIComponent(route.slug)}`;
    case 'tools':
      return route.tab ? `#/tools/${route.tab}` : '#/tools/translator';
    case 'saved':
      return '#/saved';
    case 'community': {
      const tab = route.tab || 'submit';
      if (tab === 'report' && route.reportSlug) {
        return `#/community/report?word=${encodeURIComponent(route.reportSlug)}`;
      }
      return `#/community/${tab}`;
    }
  }
}

export function parseHash(rawHash: string): AppRoute {
  const cleaned = rawHash.replace(/^#\/?/, '');
  if (!cleaned) return { view: 'home' };

  const [pathPart, queryPart = ''] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart);

  const head = segments[0];
  if (head === 'browse') {
    const query = params.get('q') || undefined;
    const cat = params.get('cat') as CategorySlug | null;
    return {
      view: 'browse',
      query,
      category: cat && CATEGORY_MAP[cat] ? cat : undefined,
    };
  }
  if (head === 'categories') return { view: 'categories' };
  if (head === 'category' && segments[1]) {
    const slug = decodeURIComponent(segments[1]) as CategorySlug;
    if (CATEGORY_MAP[slug]) return { view: 'category', slug };
    return { view: 'categories' };
  }
  if (head === 'word' && segments[1]) {
    return { view: 'word', slug: decodeURIComponent(segments[1]) };
  }
  if (head === 'tools') {
    const tab = segments[1];
    if (tab === 'quiz' || tab === 'random' || tab === 'compare' || tab === 'translator') {
      return { view: 'tools', tab };
    }
    return { view: 'tools', tab: 'translator' };
  }
  if (head === 'saved') return { view: 'saved' };
  if (head === 'community') {
    const tab = segments[1];
    if (tab === 'moderation') return { view: 'community', tab: 'moderation' };
    if (tab === 'report') {
      return {
        view: 'community',
        tab: 'report',
        reportSlug: params.get('word') || undefined,
      };
    }
    return { view: 'community', tab: 'submit' };
  }
  return { view: 'home' };
}
