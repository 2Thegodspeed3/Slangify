export type LanguageCode =
  | 'en'
  | 'km'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'ru'
  | 'ar'
  | 'hi'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'vi'
  | 'th'
  | 'tl';

export interface LanguageMeta {
  code: LanguageCode;
  name: string; // English name
  nativeName: string; // Endonym shown in picker
  dir: 'ltr' | 'rtl';
}

export interface TranslationBundle {
  nav: {
    discover: string;
    categories: string;
    tools: string;
    saved: string;
    community: string;
    submitWord: string;
  };
  utility: {
    entries: string;
    culturalCategories: string;
    browseFullLexicon: string;
    savedCount: string;
    pendingReview: string;
    pressToSearch: string;
    toSearch: string;
    dark: string;
    light: string;
    language: string;
  };
  home: {
    kicker: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    searchButton: string;
    trending: string;
    recentlySearched: string;
    wotdHeading: string;
    todaySelection: string;
    previousDay: string;
    today: string;
    randomWord: string;
    openFullEntry: string;
    tryTranslator: string;
    exampleWild: string;
    originContext: string;
    firstNoted: string;
    trendingHeading: string;
    trendingSubtitle: string;
    browseAll: string;
    categoriesHeading: string;
    categoriesSubtitle: string;
    exploreAllCategories: string;
    recentlyAddedHeading: string;
    recentlyAddedSubtitle: string;
    suggestWord: string;
    continueReading: string;
    viewSavedHistory: string;
  };
  card: {
    readEntry: string;
    verified: string;
    verifiedOrigin: string;
    disputed: string;
    disputedOrigin: string;
    uncertain: string;
    uncertainOrigin: string;
  };
  browse: {
    title: string;
    subtitle: string;
    category: string;
    allCategories: string;
    countryRegion: string;
    allRegions: string;
    popularity: string;
    anyLevel: string;
    tone: string;
    anyTone: string;
    originConfidence: string;
    allOrigins: string;
    sortBy: string;
    relevance: string;
    alphabetical: string;
    recent: string;
    showing: string;
    expression: string;
    expressions: string;
    resetFilters: string;
    noResultsTitle: string;
    noResultsBody: string;
    didYouMean: string;
    showAll: string;
    suggestMissing: string;
  };
  categories: {
    title: string;
    subtitle: string;
    allCategories: string;
    culturalNote: string;
    allTones: string;
    exploreCollection: string;
  };
  word: {
    backToDictionary: string;
    listen: string;
    saveWord: string;
    saved: string;
    copyDefinition: string;
    copiedDefinition: string;
    share: string;
    linkCopied: string;
    compare: string;
    definition: string;
    everydayEnglish: string;
    usageExamples: string;
    originBackground: string;
    respectfulAttribution: string;
    regionOfOrigin: string;
    firstKnownPeriod: string;
    popularity: string;
    tone: string;
    commonContexts: string;
    synonyms: string;
    addedToArchive: string;
    reportInaccurate: string;
    relatedExpressions: string;
    previousWord: string;
    nextWord: string;
  };
  tools: {
    title: string;
    subtitle: string;
    translator: string;
    quiz: string;
    randomWord: string;
    compare: string;
    translatorLabel: string;
    clearText: string;
    trySample: string;
    plainEnglishGloss: string;
    detectedExpressions: string;
    entryLink: string;
    generateWord: string;
    quickPairs: string;
    firstExpression: string;
    secondExpression: string;
    attribute: string;
  };
  saved: {
    title: string;
    subtitle: string;
    exportJson: string;
    bookmarkedWords: string;
    noBookmarksTitle: string;
    noBookmarksBody: string;
    exploreDictionary: string;
    recentlyViewed: string;
    searchHistory: string;
    clear: string;
  };
  community: {
    title: string;
    subtitle: string;
    previewNote: string;
    tabSubmit: string;
    tabModeration: string;
    tabReport: string;
    submitForReview: string;
    approvePublish: string;
    reject: string;
    submitReport: string;
  };
  footer: {
    tagline: string;
    explore: string;
    toolsMore: string;
    storageNotice: string;
    storageBody: string;
    languageNote: string;
    attributionFooter: string;
  };
}
