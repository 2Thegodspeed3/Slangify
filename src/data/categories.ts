import { CategoryMeta, CategorySlug } from '../types/slang';

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: 'gen-z',
    name: 'Gen Z Slang',
    shortName: 'Gen Z',
    description: 'High-velocity vocabulary shaped by digital natives across short-form video, group chats, and school hallways.',
    culturalNote: 'Many terms labeled "Gen Z slang" originated in AAVE, ballroom culture, or regional speech before reaching mainstream youth use.',
    regionLabel: 'Global',
  },
  {
    slug: 'tiktok',
    name: 'TikTok Slang',
    shortName: 'TikTok',
    description: 'Phrases, audio memes, and euphemisms popularized by short-form video algorithms and comment sections.',
    culturalNote: 'Includes "algospeak" substitutions created to work around automated content moderation.',
    regionLabel: 'Global',
  },
  {
    slug: 'internet',
    name: 'Internet Slang',
    shortName: 'Internet',
    description: 'Cross-platform expressions born on forums, imageboards, Twitter/X, Reddit, and early web communities.',
    culturalNote: 'Spans from late-1990s BBS culture to modern irony-layered meme dialects.',
    regionLabel: 'Global',
  },
  {
    slug: 'gaming',
    name: 'Gaming Slang',
    shortName: 'Gaming',
    description: 'Competitive callouts, RPG mechanics turned metaphors, and live-streaming phrases used in lobbies worldwide.',
    culturalNote: 'Many gaming terms migrate into everyday workplace and social conversation.',
    regionLabel: 'Global',
  },
  {
    slug: 'dating',
    name: 'Dating & Relationships',
    shortName: 'Dating',
    description: 'Terms describing attraction, emotional boundaries, flirting, and modern app-based romance.',
    culturalNote: 'Reflects shifting norms around communication, accountability, and digital intimacy.',
    regionLabel: 'Global',
  },
  {
    slug: 'texting',
    name: 'Texting & Chat Abbreviations',
    shortName: 'Texting',
    description: 'Compact acronyms, initialisms, and tone shorthands built for rapid messaging.',
    culturalNote: 'Punctuation and capitalization often carry as much tone as the letters themselves.',
    regionLabel: 'Global',
  },
  {
    slug: 'american',
    name: 'American Slang',
    shortName: 'American',
    description: 'Regional and national colloquialisms rooted in US cities, suburbs, campus life, and broadcast culture.',
    culturalNote: 'American slang is regionally diverse; entries distinguish specific US origins rather than treating the US as monolithic.',
    regionLabel: 'United States',
  },
  {
    slug: 'british',
    name: 'British Slang',
    shortName: 'British',
    description: 'Expressions from London MLE, northern England, Scotland, and UK youth and pub culture.',
    culturalNote: 'UK slang carries strong regional and class markers; London MLE in particular blends Caribbean, West African, and Cockney roots.',
    regionLabel: 'United Kingdom',
  },
  {
    slug: 'australian',
    name: 'Australian Slang',
    shortName: 'Australian',
    description: 'Clipped hypocoristics, dry understatement, and everyday Aussie expressions from coast to outback.',
    culturalNote: 'Australian English frequently shortens words and adds -o, -ie, or -za endings to signal warmth and informality.',
    regionLabel: 'Australia',
  },
  {
    slug: 'music-hip-hop',
    name: 'Music & Hip-Hop Slang',
    shortName: 'Music & Hip-Hop',
    description: 'Lexicon forged in rap verses, studio sessions, fandom culture, and club scenes.',
    culturalNote: 'Hip-hop remains one of the primary engines driving global English vocabulary innovation.',
    regionLabel: 'Global / US',
  },
  {
    slug: 'aave',
    name: 'African American Vernacular English (AAVE)',
    shortName: 'AAVE',
    description: 'Rule-governed expressions originating in Black American communities that deeply influence global English.',
    culturalNote: 'AAVE is a full linguistic variety with its own grammar and history, not merely transient internet slang. We credit it explicitly.',
    regionLabel: 'United States',
  },
  {
    slug: 'korean',
    name: 'Korean Internet Slang',
    shortName: 'Korean',
    description: 'Hangul abbreviations, consonant shorthand, and buzzwords from Korean forums, K-pop, and messaging apps.',
    culturalNote: 'Romanizations accompany Hangul script; meanings often hinge on syllable compression.',
    regionLabel: 'South Korea',
  },
  {
    slug: 'japanese',
    name: 'Japanese Internet Slang',
    shortName: 'Japanese',
    description: 'Kanji abbreviations, anime/gaming shorthand, and colloquialisms from Japanese social platforms.',
    culturalNote: 'Includes original script, romaji, and notes on formality and generational nuance.',
    regionLabel: 'Japan',
  },
  {
    slug: 'filipino',
    name: 'Filipino Slang',
    shortName: 'Filipino',
    description: 'Creative Taglish inversions, swardspeak influences, and everyday expressions from the Philippines.',
    culturalNote: 'Filipino slang blends Tagalog, English, Spanish, and regional languages with playful syllable reversal.',
    regionLabel: 'Philippines',
  },
  {
    slug: 'cambodian',
    name: 'Cambodian Slang',
    shortName: 'Cambodian',
    description: 'Contemporary Khmer colloquialisms, street expressions, and online youth slang from Cambodia.',
    culturalNote: 'Presented with Khmer script and practical phonetic romanization to honor original pronunciation.',
    regionLabel: 'Cambodia',
  },
  {
    slug: 'lgbtq',
    name: 'LGBTQ+ Internet Slang',
    shortName: 'LGBTQ+',
    description: 'Expressive vocabulary rooted in Black and Brown ballroom culture, drag performance, and queer online spaces.',
    culturalNote: 'Many widely used pop-culture expressions began in 1970s–1980s Harlem ballroom houses and should be credited respectfully.',
    regionLabel: 'Global',
  },
];

export const CATEGORY_MAP: Record<CategorySlug, CategoryMeta> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.slug] = cat;
    return acc;
  },
  {} as Record<CategorySlug, CategoryMeta>
);

export const POPULAR_SEARCH_TERMS = [
  'no cap',
  'rizz',
  'delulu',
  'bussin',
  'sus',
  'peng',
  'lodi',
  'kob seri',
];
