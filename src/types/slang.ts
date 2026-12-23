export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'interjection'
  | 'phrase'
  | 'abbreviation'
  | 'suffix'
  | 'prefix';

export type PopularityLevel = 'ubiquitous' | 'trending' | 'common' | 'niche';

export type OriginStatus = 'verified' | 'disputed' | 'uncertain';

export type ToneLabel =
  | 'casual'
  | 'funny'
  | 'sarcastic'
  | 'emphatic'
  | 'affectionate'
  | 'ironic'
  | 'critical'
  | 'celebratory'
  | 'vulgar'
  | 'offensive'
  | 'playful';

export type ContextLabel =
  | 'TikTok'
  | 'Gen Z'
  | 'Gaming'
  | 'Music'
  | 'Texting'
  | 'Everyday conversation'
  | 'Social media'
  | 'Streaming'
  | 'Forums'
  | 'Dating'
  | 'Pop culture'
  | 'Ballroom & queer culture';

export type CategorySlug =
  | 'gen-z'
  | 'tiktok'
  | 'internet'
  | 'gaming'
  | 'dating'
  | 'texting'
  | 'american'
  | 'british'
  | 'australian'
  | 'music-hip-hop'
  | 'aave'
  | 'korean'
  | 'japanese'
  | 'filipino'
  | 'cambodian'
  | 'lgbtq';

export interface SlangExample {
  sentence: string;
  context?: string;
}

export interface SlangEntry {
  id: string;
  slug: string;
  term: string;
  nativeScript?: string;
  ipa: string;
  pronunciationNote?: string;
  partOfSpeech: PartOfSpeech;
  definition: string;
  simpleExplanation: string;
  examples: SlangExample[];
  origin: string;
  originStatus: OriginStatus;
  originNote?: string;
  country: string;
  region: string;
  popularity: PopularityLevel;
  popularityScore: number; // 1-100 internal sort weight
  firstUsed: string;
  addedAt: string; // ISO date YYYY-MM-DD
  relatedSlugs: string[];
  synonyms: string[];
  tones: ToneLabel[];
  contexts: ContextLabel[];
  categories: CategorySlug[];
  culturalNote?: string;
  isCommunity?: boolean;
}

export interface CategoryMeta {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  culturalNote: string;
  regionLabel: string;
}

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface CommunitySubmission {
  id: string;
  submittedAt: string;
  submittedBy: string;
  term: string;
  ipa: string;
  nativeScript?: string;
  partOfSpeech: PartOfSpeech;
  definition: string;
  simpleExplanation: string;
  exampleSentence: string;
  origin: string;
  originStatus: OriginStatus;
  country: string;
  categories: CategorySlug[];
  tones: ToneLabel[];
  contexts: ContextLabel[];
  status: SubmissionStatus;
  moderationNote?: string;
  publishedSlug?: string;
}

export interface DefinitionReport {
  id: string;
  entrySlug: string;
  entryTerm: string;
  reason: 'inaccurate-definition' | 'wrong-origin' | 'offensive-label' | 'typo' | 'other';
  details: string;
  suggestedCorrection?: string;
  reportedBy: string;
  reportedAt: string;
  status: 'open' | 'resolved' | 'dismissed';
  moderationNote?: string;
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'browse'; query?: string; category?: CategorySlug }
  | { view: 'categories' }
  | { view: 'category'; slug: CategorySlug }
  | { view: 'word'; slug: string }
  | { view: 'tools'; tab?: 'translator' | 'quiz' | 'random' | 'compare' }
  | { view: 'saved' }
  | { view: 'community'; tab?: 'submit' | 'moderation' | 'report'; reportSlug?: string };
