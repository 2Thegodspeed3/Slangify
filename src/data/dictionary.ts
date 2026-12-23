import { SlangEntry } from '../types/slang';
import { ENTRIES_PART_1 } from './entriesPart1';
import { ENTRIES_PART_2 } from './entriesPart2';
import { ENTRIES_PART_3 } from './entriesPart3';

export const SEED_ENTRIES: SlangEntry[] = [
  ...ENTRIES_PART_1,
  ...ENTRIES_PART_2,
  ...ENTRIES_PART_3,
];

export const ALL_TONES = [
  'casual',
  'funny',
  'playful',
  'emphatic',
  'celebratory',
  'affectionate',
  'sarcastic',
  'ironic',
  'critical',
  'vulgar',
  'offensive',
] as const;

export const ALL_POPULARITY = [
  'ubiquitous',
  'trending',
  'common',
  'niche',
] as const;

export const COMPARE_PRESETS: Array<[string, string, string]> = [
  ['no-cap', 'fr', 'No cap vs FR'],
  ['rizz', 'aura', 'Rizz vs Aura'],
  ['salty', 'pressed', 'Salty vs Pressed'],
  ['bussin', 'peng', 'Bussin vs Peng'],
  ['sus', 'sketchy', 'Sus vs Sketchy'],
  ['slay', 'ate', 'Slay vs Ate'],
  ['kkk-kr', 'kusa', 'ㅋㅋㅋ vs 草'],
  ['lodi', 'aidol', 'Lodi vs Aidol'],
];

export const TRANSLATOR_SAMPLES = [
  'No cap, that new album slaps fr. The production is bussin and lowkey hits different.',
  'I was being delulu thinking he had unspoken rizz, ngl he totally ghosted me smh.',
  'Go touch grass before you get tilted and drop another mid hot take, bruv.',
  'That rooftop café in Phnom Penh is kob seri and super loy, 100% passed the vibe check.',
  'Sana all getting paid leave—I am cooked after finals, sending werpa to my lodi!',
];
