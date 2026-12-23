import { SlangEntry } from '../types/slang';

export interface TranslationMatch {
  entry: SlangEntry;
  matchedText: string;
  replacement: string;
  startIndex: number;
  endIndex: number;
}

export interface TranslationSegment {
  type: 'text' | 'slang';
  content: string;
  original?: string;
  slug?: string;
}

export interface TranslationResult {
  original: string;
  plainEnglish: string;
  segments: TranslationSegment[];
  matches: TranslationMatch[];
}

function getAliasPairs(entries: SlangEntry[]): Array<{ alias: string; entry: SlangEntry }> {
  const pairs: Array<{ alias: string; entry: SlangEntry }> = [];
  const seen = new Set<string>();

  const pushAlias = (raw: string, entry: SlangEntry) => {
    const alias = raw.trim();
    const key = alias.toLowerCase();
    if (!alias || seen.has(key)) return;
    if (alias.length === 1 && !['草'].includes(alias)) return;
    seen.add(key);
    pairs.push({ alias, entry });
  };

  for (const entry of entries) {
    const base = entry.term.replace(/\s*\([^)]*\)/g, '').trim();
    pushAlias(base, entry);

    if (base.includes(' / ')) {
      for (const part of base.split(' / ')) {
        pushAlias(part, entry);
      }
    }

    const parenMatch = entry.term.match(/\(([^)]+)\)/);
    if (parenMatch && parenMatch[1].length >= 2 && parenMatch[1].length <= 16) {
      const inner = parenMatch[1].trim();
      if (!inner.includes(' ')) {
        pushAlias(inner, entry);
      }
    }

    if (entry.nativeScript) {
      pushAlias(entry.nativeScript, entry);
    }

    if (entry.slug === 'ghosting') pushAlias('ghosted', entry);
    if (entry.slug === 'shadowban') pushAlias('shadowbanned', entry);
    if (entry.slug === 'ratio') pushAlias('ratioed', entry);
    if (entry.slug === 'stan') pushAlias('stanned', entry);
    if (entry.slug === 'slay') pushAlias('slayed', entry);
    if (entry.slug === 'nerf') pushAlias('nerfed', entry);
    if (entry.slug === 'buff') pushAlias('buffed', entry);
    if (entry.slug === 'cap') pushAlias('capping', entry);
    if (entry.slug === 'sana-all') pushAlias('sana all', entry);
  }

  pairs.sort((a, b) => b.alias.length - a.alias.length);
  return pairs;
}

function conciseGloss(entry: SlangEntry): string {
  // Prefer crisp natural synonyms for smoother sentence readability when appropriate
  const shortOverrides: Record<string, string> = {
    'no-cap': 'honestly',
    fr: 'for real',
    ngl: 'not going to lie',
    tbh: 'to be honest',
    smh: 'disappointed',
    slaps: 'is awesome',
    bussin: 'amazing',
    lowkey: 'quietly',
    'hits-different': 'feels extra special',
    delulu: 'unrealistically optimistic',
    rizz: 'charisma',
    ghosting: 'cut off contact with',
    cooked: 'in big trouble',
    bruv: 'friend',
    'kob-seri': 'top-tier',
    loy: 'stylish',
    'sana-all': 'wish everyone got that',
    werpa: 'encouragement',
    lodi: 'role model',
  };
  if (shortOverrides[entry.slug]) return shortOverrides[entry.slug];

  const firstClause = entry.definition
    .split(/[;—]/)[0]
    .replace(/\([^)]*\)/g, '')
    .replace(/^short for\s+/i, '')
    .replace(/['"“”]/g, '')
    .trim()
    .replace(/\.$/, '');
  return firstClause.charAt(0).toLowerCase() + firstClause.slice(1);
}

function isWordBoundaryChar(ch: string | undefined): boolean {
  if (!ch) return true;
  return !/[a-zA-Z0-9]/.test(ch);
}

export function translateSlangText(input: string, entries: SlangEntry[]): TranslationResult {
  const original = input;
  if (!original.trim()) {
    return { original, plainEnglish: '', segments: [], matches: [] };
  }

  const aliases = getAliasPairs(entries);
  const lower = original.toLowerCase();
  const occupied = new Array<boolean>(original.length).fill(false);
  const matches: TranslationMatch[] = [];

  for (const { alias, entry } of aliases) {
    const aliasLower = alias.toLowerCase();
    const isAscii = /^[\x00-\x7F]+$/.test(alias);
    let searchFrom = 0;

    while (searchFrom < lower.length) {
      const idx = lower.indexOf(aliasLower, searchFrom);
      if (idx === -1) break;
      const endIdx = idx + aliasLower.length;

      let validBoundary = true;
      if (isAscii) {
        validBoundary =
          isWordBoundaryChar(original[idx - 1]) && isWordBoundaryChar(original[endIdx]);
      }

      let overlaps = false;
      for (let i = idx; i < endIdx; i++) {
        if (occupied[i]) {
          overlaps = true;
          break;
        }
      }

      if (validBoundary && !overlaps) {
        for (let i = idx; i < endIdx; i++) occupied[i] = true;
        matches.push({
          entry,
          matchedText: original.slice(idx, endIdx),
          replacement: conciseGloss(entry),
          startIndex: idx,
          endIndex: endIdx,
        });
      }

      searchFrom = endIdx;
    }
  }

  matches.sort((a, b) => a.startIndex - b.startIndex);

  let plainEnglish = '';
  const segments: TranslationSegment[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.startIndex > cursor) {
      const textChunk = original.slice(cursor, match.startIndex);
      plainEnglish += textChunk;
      segments.push({ type: 'text', content: textChunk });
    }
    const isAtSentenceStart =
      match.startIndex === 0 || /[.!?]\s+$/.test(original.slice(0, match.startIndex));
    const displayGloss = isAtSentenceStart
      ? match.replacement.charAt(0).toUpperCase() + match.replacement.slice(1)
      : match.replacement;

    plainEnglish += `[${match.replacement}]`;
    segments.push({
      type: 'slang',
      content: displayGloss,
      original: match.matchedText,
      slug: match.entry.slug,
    });
    cursor = match.endIndex;
  }

  if (cursor < original.length) {
    const tail = original.slice(cursor);
    plainEnglish += tail;
    segments.push({ type: 'text', content: tail });
  }

  return { original, plainEnglish, segments, matches };
}
