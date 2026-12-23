import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_ENTRIES } from '../data/dictionary';
import { CATEGORIES } from '../data/categories';
import {
  filterAndSearchEntries,
  getAutocompleteSuggestions,
  getDidYouMeanSuggestions,
  levenshtein,
} from './search';
import { translateSlangText } from './translator';
import { calculateQuizSummary, generateQuizQuestions } from './quiz';
import { buildHash, getWordOfTheDay, parseHash, slugify } from './slug';
import { getLanguageMeta, isValidLanguageCode, LANGUAGES, TRANSLATIONS } from '../i18n';

test('dictionary integrity: >= 100 unique entries and all 16 categories populated', () => {
  assert.ok(
    SEED_ENTRIES.length >= 100,
    `Expected at least 100 entries, found ${SEED_ENTRIES.length}`
  );
  const slugs = new Set<string>();
  const ids = new Set<string>();
  for (const entry of SEED_ENTRIES) {
    assert.ok(entry.term.trim().length > 0);
    assert.ok(entry.definition.trim().length > 0);
    assert.ok(entry.examples.length >= 1);
    assert.equal(slugs.has(entry.slug), false, `Duplicate slug: ${entry.slug}`);
    assert.equal(ids.has(entry.id), false, `Duplicate id: ${entry.id}`);
    slugs.add(entry.slug);
    ids.add(entry.id);
  }
  assert.equal(CATEGORIES.length, 16);
  for (const cat of CATEGORIES) {
    const count = SEED_ENTRIES.filter((e) => e.categories.includes(cat.slug)).length;
    assert.ok(count >= 5, `Category ${cat.slug} has too few entries (${count})`);
  }
});

test('fuzzy search ranks exact matches first and recovers typos', () => {
  assert.equal(levenshtein('bussn', 'bussin'), 1);

  const exact = filterAndSearchEntries(SEED_ENTRIES, { query: 'no cap' });
  assert.equal(exact[0]?.slug, 'no-cap');

  const fuzzy = getAutocompleteSuggestions(SEED_ENTRIES, 'bussn', 5);
  assert.ok(fuzzy.some((e) => e.slug === 'bussin'));

  const didYouMean = getDidYouMeanSuggestions(SEED_ENTRIES, 'situashunship', 3);
  assert.equal(didYouMean[0]?.slug, 'situationship');
});

test('multi-facet filtering respects category, tone, and originStatus', () => {
  const cambodian = filterAndSearchEntries(SEED_ENTRIES, { category: 'cambodian' });
  assert.ok(cambodian.length >= 7);
  assert.ok(cambodian.every((e) => e.categories.includes('cambodian')));

  const disputed = filterAndSearchEntries(SEED_ENTRIES, { originStatus: 'disputed' });
  assert.ok(disputed.length >= 1);
  assert.ok(disputed.every((e) => e.originStatus === 'disputed'));
});

test('translator matches longest phrases first without overlap', () => {
  const result = translateSlangText('No cap, that track slaps fr!', SEED_ENTRIES);
  const matchedSlugs = result.matches.map((m) => m.entry.slug);
  assert.deepEqual(matchedSlugs, ['no-cap', 'slaps', 'fr']);
  assert.equal(matchedSlugs.includes('cap'), false);
  assert.ok(result.plainEnglish.includes('['));
  assert.ok(result.plainEnglish.endsWith('!'));
});

test('quiz generator produces unique options with one correct answer and accurate summary', () => {
  const questions = generateQuizQuestions(SEED_ENTRIES, {
    category: 'all',
    count: 6,
    seed: 42,
  });
  assert.equal(questions.length, 6);
  for (const q of questions) {
    assert.equal(q.options.length, 4);
    assert.equal(q.options.filter((o) => o.isCorrect).length, 1);
    const ids = new Set(q.options.map((o) => o.id));
    assert.equal(ids.size, 4);
  }
  const summary = calculateQuizSummary([true, true, false, true]);
  assert.deepEqual(summary, { correct: 3, total: 4, percentage: 75 });
});

test('hash routing and word of the day stay deterministic', () => {
  assert.equal(slugify("No Cap! (2026)"), 'no-cap-2026');
  const route = { view: 'word' as const, slug: 'kob-seri' };
  assert.deepEqual(parseHash(buildHash(route)), route);

  const browseRoute = { view: 'browse' as const, query: 'rizz', category: 'gen-z' as const };
  assert.deepEqual(parseHash(buildHash(browseRoute)), browseRoute);

  const w1 = getWordOfTheDay(SEED_ENTRIES, new Date('2026-12-19T00:00:00Z'));
  const w2 = getWordOfTheDay(SEED_ENTRIES, new Date('2026-12-19T23:59:00Z'));
  assert.equal(w1.slug, w2.slug);
});

test('i18n includes 16 valid languages with Khmer and RTL Arabic', () => {
  assert.equal(LANGUAGES.length, 16);
  const codes = new Set(LANGUAGES.map((l) => l.code));
  assert.equal(codes.size, 16);

  assert.equal(isValidLanguageCode('km'), true);
  assert.equal(isValidLanguageCode('xx'), false);

  const kmMeta = getLanguageMeta('km');
  assert.equal(kmMeta.nativeName, 'ភាសាខ្មែរ');
  assert.equal(kmMeta.dir, 'ltr');

  const arMeta = getLanguageMeta('ar');
  assert.equal(arMeta.dir, 'rtl');

  for (const lang of LANGUAGES) {
    const bundle = TRANSLATIONS[lang.code];
    assert.ok(bundle, `Missing translation bundle for ${lang.code}`);
    assert.ok(bundle.nav.discover.trim().length > 0, `${lang.code} missing nav.discover`);
    assert.ok(bundle.home.heroTitle.trim().length > 0, `${lang.code} missing home.heroTitle`);
    assert.ok(bundle.home.searchButton.trim().length > 0, `${lang.code} missing home.searchButton`);
    assert.ok(bundle.footer.languageNote.trim().length > 0, `${lang.code} missing footer.languageNote`);
  }

  assert.notEqual(TRANSLATIONS.km.home.heroTitle, TRANSLATIONS.en.home.heroTitle);
  assert.notEqual(TRANSLATIONS.ar.home.heroTitle, TRANSLATIONS.en.home.heroTitle);
});
