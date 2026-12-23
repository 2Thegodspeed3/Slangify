import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppRoute, CommunitySubmission, DefinitionReport, SlangEntry } from './types/slang';
import { SEED_ENTRIES } from './data/dictionary';
import { buildHash, parseHash } from './utils/slug';
import {
  loadFavorites,
  loadQuizBest,
  loadRecentlyViewed,
  loadSearchHistory,
  loadTheme,
  saveFavorites,
  saveQuizBest,
  saveRecentlyViewed,
  saveSearchHistory,
  saveTheme,
} from './services/dictionaryStore';
import { useAuth } from './services/authContext';
import {
  createReport,
  createSubmission,
  publishedWordToSlangEntry,
  subscribeAllReports,
  subscribeAllSubmissions,
  subscribeMyReports,
  subscribeMySubmissions,
  subscribePublishedWords,
  type CreateReportInput,
  type CreateSubmissionInput,
} from './services/firestoreModeration';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { BrowsePage } from './pages/BrowsePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { WordDetailPage } from './pages/WordDetailPage';
import { ToolsPage } from './pages/ToolsPage';
import { SavedPage } from './pages/SavedPage';
import { CommunityPage } from './pages/CommunityPage';

export default function App() {
  const { user, authReady, isAdmin } = useAuth();

  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHash(window.location.hash) : { view: 'home' }
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' ? loadTheme() : 'light'
  );
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => loadRecentlyViewed());
  const [cloudEntries, setCloudEntries] = useState<SlangEntry[]>([]);
  const [submissions, setSubmissions] = useState<CommunitySubmission[]>([]);
  const [reports, setReports] = useState<DefinitionReport[]>([]);
  const [quizStats, setQuizStats] = useState(() => loadQuizBest());
  const [compareSeedSlug, setCompareSeedSlug] = useState<string | undefined>(undefined);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const allEntries = useMemo(() => {
    const seedSlugs = new Set(SEED_ENTRIES.map((e) => e.slug));
    const uniqueCloud = cloudEntries.filter((e) => !seedSlugs.has(e.slug));
    return [...uniqueCloud, ...SEED_ENTRIES];
  }, [cloudEntries]);

  // Publicly readable approved community words from Firestore
  useEffect(() => {
    const unsub = subscribePublishedWords(
      (words) => setCloudEntries(words.map(publishedWordToSlangEntry)),
      (err) => console.warn('Could not subscribe to publishedWords:', err.message)
    );
    return () => unsub();
  }, []);

  // Signed-in contributor/admin subscriptions (gated on authReady)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setSubmissions([]);
      setReports([]);
      return;
    }

    const unsubSubs = isAdmin
      ? subscribeAllSubmissions(
          (list) => setSubmissions(list),
          (err) => console.warn('Could not load submissions:', err.message)
        )
      : subscribeMySubmissions(
          user.uid,
          (list) => setSubmissions(list),
          (err) => console.warn('Could not load your submissions:', err.message)
        );

    const unsubReps = isAdmin
      ? subscribeAllReports(
          (list) => setReports(list),
          (err) => console.warn('Could not load reports:', err.message)
        )
      : subscribeMyReports(
          user.uid,
          (list) => setReports(list),
          (err) => console.warn('Could not load your reports:', err.message)
        );

    return () => {
      unsubSubs();
      unsubReps();
    };
  }, [authReady, user, isAdmin]);

  // Sync theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  // Sync browser hash navigation
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep page title descriptive across views (WordDetailPage sets its own word title)
  useEffect(() => {
    if (route.view === 'word') return;
    const titles: Record<string, string> = {
      home: 'SLANGIFY — Global Internet Slang Dictionary & Lexicon',
      browse: 'Search Dictionary | SLANGIFY',
      categories: 'Browse 16 Cultural Categories | SLANGIFY',
      category: 'Category Collection | SLANGIFY',
      tools: 'Slang Translator, Quiz & Compare Tools | SLANGIFY',
      saved: 'Saved Words & History | SLANGIFY',
      community: 'Community Submissions & Moderation | SLANGIFY',
    };
    document.title = titles[route.view] || titles.home;
  }, [route.view]);

  // Global "/" search focus shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (e.key === '/' && !isEditing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        } else {
          navigate({ view: 'browse' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const nextHash = buildHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const recordSearch = useCallback((raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 14);
      saveSearchHistory(next);
      return next;
    });
  }, []);

  const handleSubmitSearch = useCallback(
    (query: string) => {
      if (query.trim()) recordSearch(query.trim());
      navigate({ view: 'browse', query: query.trim() || undefined });
    },
    [navigate, recordSearch]
  );

  const handleSelectWord = useCallback(
    (slug: string) => {
      setRecentlyViewed((prev) => {
        const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 16);
        saveRecentlyViewed(next);
        return next;
      });
      navigate({ view: 'word', slug });
    },
    [navigate]
  );

  const handleToggleFavorite = useCallback((slug: string) => {
    setFavorites((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : [slug, ...prev];
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleCompareWith = useCallback(
    (slug: string) => {
      setCompareSeedSlug(slug);
      navigate({ view: 'tools', tab: 'compare' });
    },
    [navigate]
  );

  const handleQuizFinished = useCallback((percentage: number) => {
    setQuizStats((prev) => {
      const next = {
        bestPct: Math.max(prev.bestPct, percentage),
        totalPlayed: prev.totalPlayed + 1,
      };
      saveQuizBest(next);
      return next;
    });
  }, []);

  const handleSubmitWord = useCallback(
    async (payload: Omit<CreateSubmissionInput, 'authorUid'>) => {
      if (!user) throw new Error('Please sign in with Google before submitting.');
      await createSubmission({ ...payload, authorUid: user.uid });
    },
    [user]
  );

  const handleSubmitReport = useCallback(
    async (payload: Omit<CreateReportInput, 'reporterUid'>) => {
      if (!user) throw new Error('Please sign in with Google before filing a report.');
      await createReport({ ...payload, reporterUid: user.uid });
    },
    [user]
  );

  const pendingModCount =
    submissions.filter((s) => s.status === 'pending').length +
    reports.filter((r) => r.status === 'open').length;

  return (
    <Layout
      route={route}
      onNavigate={navigate}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      totalEntries={allEntries.length}
      favoritesCount={favorites.length}
      pendingCount={pendingModCount}
    >
      {route.view === 'home' && (
        <HomePage
          entries={allEntries}
          favorites={favorites}
          searchHistory={searchHistory}
          recentlyViewed={recentlyViewed}
          onNavigate={navigate}
          onSelectWord={handleSelectWord}
          onSubmitSearch={handleSubmitSearch}
          onToggleFavorite={handleToggleFavorite}
          searchInputRef={searchInputRef}
        />
      )}

      {route.view === 'browse' && (
        <BrowsePage
          entries={allEntries}
          favorites={favorites}
          searchHistory={searchHistory}
          initialQuery={route.query}
          initialCategory={route.category}
          onNavigate={navigate}
          onSelectWord={handleSelectWord}
          onRecordSearch={recordSearch}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {route.view === 'categories' && (
        <CategoriesPage
          entries={allEntries}
          favorites={favorites}
          onNavigate={navigate}
          onSelectWord={handleSelectWord}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {route.view === 'category' && (
        <CategoriesPage
          entries={allEntries}
          favorites={favorites}
          activeSlug={route.slug}
          onNavigate={navigate}
          onSelectWord={handleSelectWord}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {route.view === 'word' && (
        <WordDetailPage
          slug={route.slug}
          entries={allEntries}
          favorites={favorites}
          onNavigate={navigate}
          onSelectWord={handleSelectWord}
          onToggleFavorite={handleToggleFavorite}
          onCompareWith={handleCompareWith}
        />
      )}

      {route.view === 'tools' && (
        <ToolsPage
          entries={allEntries}
          activeTab={route.tab || 'translator'}
          compareInitialLeft={compareSeedSlug}
          quizStats={quizStats}
          onChangeTab={(tab) => navigate({ view: 'tools', tab })}
          onSelectWord={handleSelectWord}
          onQuizFinished={handleQuizFinished}
        />
      )}

      {route.view === 'saved' && (
        <SavedPage
          entries={allEntries}
          favorites={favorites}
          recentlyViewed={recentlyViewed}
          searchHistory={searchHistory}
          onNavigate={navigate}
          onSelectWord={handleSelectWord}
          onToggleFavorite={handleToggleFavorite}
          onSubmitSearch={handleSubmitSearch}
          onClearHistory={() => {
            setSearchHistory([]);
            saveSearchHistory([]);
          }}
          onClearViewed={() => {
            setRecentlyViewed([]);
            saveRecentlyViewed([]);
          }}
        />
      )}

      {route.view === 'community' && (
        <CommunityPage
          entries={allEntries}
          activeTab={route.tab || 'submit'}
          reportInitialSlug={route.reportSlug}
          submissions={submissions}
          reports={reports}
          onChangeTab={(tab) => navigate({ view: 'community', tab })}
          onSubmitWord={handleSubmitWord}
          onSubmitReport={handleSubmitReport}
          onSelectWord={handleSelectWord}
        />
      )}
    </Layout>
  );
}
