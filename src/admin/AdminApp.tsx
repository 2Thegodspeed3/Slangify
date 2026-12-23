import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Flag,
  LogIn,
  LogOut,
  Moon,
  Pencil,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  OriginStatus,
  PartOfSpeech,
  PopularityLevel,
  SubmissionStatus,
} from '../types/slang';
import { slugify } from '../utils/slug';
import { loadTheme, saveTheme } from '../services/dictionaryStore';
import { useAuth } from '../services/authContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, ID_PATTERN, LIMITS } from '../services/validation';
import {
  addAdminRecord,
  approveSubmissionAtomic,
  deletePublishedWord,
  deleteReport,
  deleteSubmission,
  rejectSubmission,
  removeAdminRecord,
  resolveReport,
  subscribeAdmins,
  subscribeAllReports,
  subscribeAllSubmissions,
  subscribePublishedWords,
  updatePublishedWord,
  type AdminRecord,
  type CloudPublishedWord,
  type CloudReport,
  type CloudSubmission,
} from '../services/firestoreModeration';
import { OriginStatusLabel } from '../components/OriginBadge';

type AdminTab = 'submissions' | 'reports' | 'published' | 'admins';

const POS_OPTIONS: PartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'interjection',
  'phrase',
  'abbreviation',
];

const POPULARITY_OPTIONS: PopularityLevel[] = ['ubiquitous', 'trending', 'common', 'niche'];

export function AdminApp() {
  const {
    user,
    authReady,
    isAdmin,
    isBootstrappedOwner,
    checkingAdmin,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useAuth();

  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' ? loadTheme() : 'light'
  );
  const [tab, setTab] = useState<AdminTab>('submissions');
  const [search, setSearch] = useState('');
  const [subFilter, setSubFilter] = useState<'all' | SubmissionStatus>('pending');
  const [repFilter, setRepFilter] = useState<'all' | 'open' | 'resolved' | 'dismissed'>('open');

  const [submissions, setSubmissions] = useState<CloudSubmission[]>([]);
  const [reports, setReports] = useState<CloudReport[]>([]);
  const [published, setPublished] = useState<CloudPublishedWord[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);

  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Approval inline panel state
  const [approving, setApproving] = useState<CloudSubmission | null>(null);
  const [approveSlug, setApproveSlug] = useState('');
  const [approveIpa, setApproveIpa] = useState('');
  const [approveRegion, setApproveRegion] = useState('');
  const [approvePop, setApprovePop] = useState<PopularityLevel>('common');
  const [approveScore, setApproveScore] = useState(68);
  const [approveFirstUsed, setApproveFirstUsed] = useState('Community contributed');
  const [approveOriginNote, setApproveOriginNote] = useState('');
  const [approveModNote, setApproveModNote] = useState('');

  // Reject inline note state
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  // Report moderation note state
  const [reportNoteId, setReportNoteId] = useState<string | null>(null);
  const [reportNoteText, setReportNoteText] = useState('');

  // Edit published word state
  const [editingWord, setEditingWord] = useState<CloudPublishedWord | null>(null);
  const [editForm, setEditForm] = useState({
    term: '',
    ipa: '',
    partOfSpeech: 'phrase' as PartOfSpeech,
    definition: '',
    simpleExplanation: '',
    exampleSentence: '',
    origin: '',
    originStatus: 'uncertain' as OriginStatus,
    originNote: '',
    country: '',
    region: '',
    popularity: 'common' as PopularityLevel,
    popularityScore: 68,
    firstUsed: '',
  });

  // Add admin state
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');

  // Inline delete confirm ID (no window.confirm)
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Live Firestore subscriptions (strictly gated on authReady && isAdmin)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setSubmissions([]);
      setReports([]);
      setPublished([]);
      setAdmins([]);
      return;
    }

    const u1 = subscribeAllSubmissions(setSubmissions, (err) =>
      setToast({ kind: 'err', text: `Submissions sync error: ${err.message}` })
    );
    const u2 = subscribeAllReports(setReports, (err) =>
      setToast({ kind: 'err', text: `Reports sync error: ${err.message}` })
    );
    const u3 = subscribePublishedWords(setPublished, (err) =>
      setToast({ kind: 'err', text: `Published words sync error: ${err.message}` })
    );
    const u4 = subscribeAdmins(setAdmins, (err) =>
      setToast({ kind: 'err', text: `Admins list sync error: ${err.message}` })
    );

    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [authReady, user, isAdmin]);

  const notifyOk = (text: string) => setToast({ kind: 'ok', text });
  const notifyErr = (err: unknown) =>
    setToast({
      kind: 'err',
      text: err instanceof Error ? err.message : 'Operation failed.',
    });

  const filteredSubmissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (subFilter !== 'all' && s.status !== subFilter) return false;
      if (!q) return true;
      return (
        s.term.toLowerCase().includes(q) ||
        s.definition.toLowerCase().includes(q) ||
        s.submittedBy.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q)
      );
    });
  }, [submissions, subFilter, search]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (repFilter !== 'all' && r.status !== repFilter) return false;
      if (!q) return true;
      return (
        r.entryTerm.toLowerCase().includes(q) ||
        r.details.toLowerCase().includes(q) ||
        r.reportedBy.toLowerCase().includes(q)
      );
    });
  }, [reports, repFilter, search]);

  const filteredPublished = useMemo(() => {
    const q = search.trim().toLowerCase();
    return published.filter((w) => {
      if (!q) return true;
      return (
        w.term.toLowerCase().includes(q) ||
        w.slug.toLowerCase().includes(q) ||
        w.definition.toLowerCase().includes(q) ||
        w.country.toLowerCase().includes(q)
      );
    });
  }, [published, search]);

  const pendingSubCount = submissions.filter((s) => s.status === 'pending').length;
  const openRepCount = reports.filter((r) => r.status === 'open').length;

  const openApprovePanel = (sub: CloudSubmission) => {
    const usedSlugs = new Set(published.map((w) => w.slug));
    const base = slugify(sub.term);
    let candidate = base;
    let n = 2;
    while (usedSlugs.has(candidate)) {
      candidate = `${base}-${n++}`;
    }
    setApproving(sub);
    setRejectingId(null);
    setApproveSlug(candidate);
    setApproveIpa(sub.ipa || `/${sub.term.toLowerCase()}/`);
    setApproveRegion(sub.country || 'Global');
    setApprovePop('common');
    setApproveScore(68);
    setApproveFirstUsed('Community contributed');
    setApproveOriginNote('Approved via SLANGIFY Admin portal.');
    setApproveModNote('');
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approving || !user) return;
    if (!approveSlug.trim() || !approveIpa.trim()) {
      notifyErr(new Error('Slug and IPA pronunciation are required before publishing.'));
      return;
    }
    setBusyId(approving.id);
    try {
      const slug = await approveSubmissionAtomic(approving, {
        slug: approveSlug.trim(),
        ipa: approveIpa.trim(),
        region: approveRegion.trim() || approving.country || 'Global',
        popularity: approvePop,
        popularityScore: approveScore,
        firstUsed: approveFirstUsed.trim() || 'Community contributed',
        originNote: approveOriginNote.trim(),
        moderationNote: approveModNote.trim(),
        adminUid: user.uid,
      });
      setApproving(null);
      notifyOk(`Approved and published “${approving.term}” at /#/word/${slug}.`);
    } catch (err) {
      notifyErr(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (id: string) => {
    setBusyId(id);
    try {
      await rejectSubmission(id, rejectNote.trim());
      setRejectingId(null);
      setRejectNote('');
      notifyOk('Submission marked as rejected.');
    } catch (err) {
      notifyErr(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleReportDecision = async (id: string, status: 'resolved' | 'dismissed') => {
    setBusyId(id);
    try {
      await resolveReport(id, status, reportNoteId === id ? reportNoteText.trim() : undefined);
      setReportNoteId(null);
      setReportNoteText('');
      notifyOk(`Report marked as ${status}.`);
    } catch (err) {
      notifyErr(err);
    } finally {
      setBusyId(null);
    }
  };

  const openEditWord = (word: CloudPublishedWord) => {
    setEditingWord(word);
    setEditForm({
      term: word.term,
      ipa: word.ipa,
      partOfSpeech: word.partOfSpeech,
      definition: word.definition,
      simpleExplanation: word.simpleExplanation,
      exampleSentence: word.exampleSentence,
      origin: word.origin,
      originStatus: word.originStatus,
      originNote: word.originNote || '',
      country: word.country,
      region: word.region,
      popularity: word.popularity,
      popularityScore: word.popularityScore,
      firstUsed: word.firstUsed,
    });
  };

  const handleSaveWordEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWord) return;
    setBusyId(editingWord.slug);
    try {
      await updatePublishedWord(editingWord.slug, {
        ...editForm,
        nativeScript: editingWord.nativeScript,
        categories: editingWord.categories,
        tones: editingWord.tones,
        contexts: editingWord.contexts,
      });
      setEditingWord(null);
      notifyOk(`Updated “${editForm.term}”.`);
    } catch (err) {
      notifyErr(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const uid = newAdminUid.trim();
    if (!uid || !ID_PATTERN.test(uid)) {
      notifyErr(new Error('Enter a valid Firebase Auth UID (letters, numbers, _, -).'));
      return;
    }
    setBusyId('add-admin');
    try {
      await addAdminRecord(uid, newAdminLabel.trim() || 'Moderator', user.uid);
      setNewAdminUid('');
      setNewAdminLabel('');
      notifyOk(`Granted admin access to UID ${uid}.`);
    } catch (err) {
      notifyErr(err);
    } finally {
      setBusyId(null);
    }
  };

  const copyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      notifyErr(new Error('Could not copy automatically. Select the UID text manually.'));
    }
  };

  // --- Shared minimal sign-in shell ---
  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] dark:bg-[#0B0B10] text-[#5B616E] dark:text-[#A0A6B4] text-sm">
        Verifying admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-[#0B0B10] text-[#111118] dark:text-[#F3F4F6]">
        <header className="border-b border-[#E5E7EB] dark:border-[#222230] px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
            <span className="font-bold tracking-tight text-base">SLANGIFY Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-lg text-[#5B616E] dark:text-[#A0A6B4] hover:bg-[#ECEEF2] dark:hover:bg-[#1B1B26] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300"
            >
              <span>Public dictionary</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-2xl p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Separate Moderation Portal
              </p>
              <h1 className="font-serif text-3xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                Sign in to moderate
              </h1>
              <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] leading-relaxed">
                Review community slang submissions, resolve accuracy reports, edit published words, and manage moderator access.
              </p>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Continue with Google</span>
            </button>

            <p className="text-xs text-[#6B7280] dark:text-[#8E95A5] leading-relaxed pt-2 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
              Only the owner account ({BOOTSTRAPPED_ADMIN_EMAIL}) and UIDs approved in the Admins list can access the moderation queue.
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-[#0B0B10] text-[#111118] dark:text-[#F3F4F6]">
        <header className="border-b border-[#E5E7EB] dark:border-[#222230] px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
            <span className="font-bold tracking-tight text-base">SLANGIFY Admin</span>
          </div>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-lg bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-2xl p-8 space-y-5">
            <h1 className="font-serif text-2xl font-semibold">Admin access required</h1>
            <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] leading-relaxed">
              You are signed in as <strong>{user.email}</strong>, which is not currently listed as a SLANGIFY moderator.
            </p>
            <div className="rounded-xl bg-[#F4F5F8] dark:bg-[#0F0F16] border border-[#E5E7EB] dark:border-[#232331] p-4 space-y-2">
              <p className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">
                Share this Firebase UID with an existing admin to request access:
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs font-mono break-all text-[#111118] dark:text-[#F3F4F6]">
                  {user.uid}
                </code>
                <button
                  type="button"
                  onClick={() => void copyUid()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#171722] cursor-pointer shrink-0"
                >
                  {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUid ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
              >
                Switch account
              </button>
              <a
                href="/"
                className="text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300"
              >
                Return to public dictionary
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-[#0B0B10] text-[#111118] dark:text-[#F3F4F6]">
      {/* Strict 3-zone header */}
      <header className="sticky top-0 z-40 bg-[#FAFAFC]/95 dark:bg-[#0B0B10]/95 backdrop-blur-sm border-b border-[#E5E7EB] dark:border-[#222230]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <ShieldCheck className="w-5 h-5 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
            <span className="font-bold tracking-tight text-base whitespace-nowrap">
              SLANGIFY Admin
            </span>
          </div>

          <nav aria-label="Admin sections" className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setTab('submissions')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                tab === 'submissions'
                  ? 'border-indigo-700 dark:border-indigo-400 text-[#111118] dark:text-[#F3F4F6]'
                  : 'border-transparent text-[#5B616E] dark:text-[#A0A6B4] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
              }`}
            >
              Submissions ({pendingSubCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                tab === 'reports'
                  ? 'border-indigo-700 dark:border-indigo-400 text-[#111118] dark:text-[#F3F4F6]'
                  : 'border-transparent text-[#5B616E] dark:text-[#A0A6B4] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
              }`}
            >
              Reports ({openRepCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('published')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                tab === 'published'
                  ? 'border-indigo-700 dark:border-indigo-400 text-[#111118] dark:text-[#F3F4F6]'
                  : 'border-transparent text-[#5B616E] dark:text-[#A0A6B4] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
              }`}
            >
              Published ({published.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('admins')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                tab === 'admins'
                  ? 'border-indigo-700 dark:border-indigo-400 text-[#111118] dark:text-[#F3F4F6]'
                  : 'border-transparent text-[#5B616E] dark:text-[#A0A6B4] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
              }`}
            >
              Admins
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap"
            >
              <span>Public site</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-lg text-[#5B616E] dark:text-[#A0A6B4] hover:bg-[#ECEEF2] dark:hover:bg-[#1B1B26] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] hover:bg-[#ECEEF2] dark:hover:bg-[#1B1B26] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile tabs */}
      <div className="md:hidden border-b border-[#E5E7EB] dark:border-[#222230] bg-white dark:bg-[#0F0F16] px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {(['submissions', 'reports', 'published', 'admins'] as AdminTab[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize whitespace-nowrap cursor-pointer ${
              tab === id
                ? 'bg-indigo-700 text-white'
                : 'text-[#5B616E] dark:text-[#A0A6B4] hover:bg-[#F3F4F6] dark:hover:bg-[#1D1D29]'
            }`}
          >
            {id}
          </button>
        ))}
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Heading + flat unboxed KPI summary */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E7EB] dark:border-[#222230]">
          <div className="space-y-1">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
              Moderation Desk
            </h1>
            <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
              Signed in as {user.email} {isBootstrappedOwner ? '(Owner)' : '(Admin)'}
            </p>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10">
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#8E95A5]">Pending words</dt>
              <dd className="text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {pendingSubCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#8E95A5]">Open reports</dt>
              <dd className="text-2xl font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                {openRepCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#8E95A5]">Published live</dt>
              <dd className="text-2xl font-semibold tabular-nums text-[#111118] dark:text-[#F3F4F6]">
                {published.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B7280] dark:text-[#8E95A5]">Extra admins</dt>
              <dd className="text-2xl font-semibold tabular-nums text-[#111118] dark:text-[#F3F4F6]">
                {admins.length}
              </dd>
            </div>
          </dl>
        </div>

        {/* Inline toast banner */}
        {toast && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-sm font-medium border ${
              toast.kind === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Filter & search bar (for submissions / reports / published) */}
        {tab !== 'admins' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative w-full sm:max-w-sm">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${tab}...`}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B] text-[#111118] dark:text-[#F3F4F6]"
              />
            </div>

            {tab === 'submissions' && (
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F2F6] dark:bg-[#14141E] rounded-xl w-fit">
                {(['pending', 'approved', 'rejected', 'all'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSubFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                      subFilter === status
                        ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
                        : 'text-[#5B616E] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            )}

            {tab === 'reports' && (
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F2F6] dark:bg-[#14141E] rounded-xl w-fit">
                {(['open', 'resolved', 'dismissed', 'all'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setRepFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                      repFilter === status
                        ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
                        : 'text-[#5B616E] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: SUBMISSIONS */}
        {tab === 'submissions' && (
          <section className="space-y-4">
            {filteredSubmissions.length === 0 ? (
              <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-10 text-center text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                No submissions match this filter.
              </div>
            ) : (
              filteredSubmissions.map((sub) => (
                <article
                  key={sub.id}
                  className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span
                        className={`font-semibold capitalize ${
                          sub.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : sub.status === 'rejected'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {sub.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>by {sub.submittedBy}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{sub.submittedAt}</span>
                      <span aria-hidden="true">·</span>
                      <OriginStatusLabel status={sub.originStatus} compact />
                    </div>
                    <span>{sub.country} · {sub.partOfSpeech}</span>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                      {sub.term}{' '}
                      {sub.nativeScript && (
                        <span className="font-sans text-lg font-normal text-[#5B616E]">
                          {sub.nativeScript}
                        </span>
                      )}
                    </h2>
                    {sub.ipa && (
                      <p className="text-xs font-mono text-[#6B7280] dark:text-[#8E95A5]">
                        {sub.ipa}
                      </p>
                    )}
                    <p className="text-sm text-[#2D313A] dark:text-[#E5E7EB] leading-relaxed">
                      {sub.definition}
                    </p>
                    <p className="text-xs text-[#5B616E] dark:text-[#A0A6B4]">
                      Simple meaning: {sub.simpleExplanation}
                    </p>
                    <p className="text-sm italic text-[#4B5160] dark:text-[#A9B0BE]">
                      “{sub.exampleSentence}”
                    </p>
                    {sub.origin && (
                      <p className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                        Origin: {sub.origin}
                      </p>
                    )}
                    <p className="text-xs text-[#6B7280] dark:text-[#8E95A5]">
                      Categories: {sub.categories.join(', ')} · Tones: {sub.tones.join(', ')}
                    </p>
                  </div>

                  {/* Approve & Publish inline editor */}
                  {approving?.id === sub.id && (
                    <form
                      onSubmit={(e) => void handleConfirmApprove(e)}
                      className="rounded-xl bg-[#F4F5F8] dark:bg-[#0F0F16] border border-[#E5E7EB] dark:border-[#232331] p-4 space-y-4"
                    >
                      <p className="text-xs font-semibold text-[#111118] dark:text-[#F3F4F6]">
                        Confirm publish settings (atomically creates public entry)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>URL Slug *</span>
                          <input
                            type="text"
                            value={approveSlug}
                            onChange={(e) => setApproveSlug(e.target.value)}
                            maxLength={LIMITS.slugMax}
                            className="px-2.5 py-1.5 text-sm font-mono rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>IPA *</span>
                          <input
                            type="text"
                            value={approveIpa}
                            onChange={(e) => setApproveIpa(e.target.value)}
                            maxLength={LIMITS.ipaMax}
                            className="px-2.5 py-1.5 text-sm font-mono rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Region</span>
                          <input
                            type="text"
                            value={approveRegion}
                            onChange={(e) => setApproveRegion(e.target.value)}
                            maxLength={LIMITS.regionMax}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Popularity</span>
                          <select
                            value={approvePop}
                            onChange={(e) => setApprovePop(e.target.value as PopularityLevel)}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          >
                            {POPULARITY_OPTIONS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Popularity score (1-100)</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={approveScore}
                            onChange={(e) => setApproveScore(Number(e.target.value))}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>First used</span>
                          <input
                            type="text"
                            value={approveFirstUsed}
                            onChange={(e) => setApproveFirstUsed(e.target.value)}
                            maxLength={80}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Origin note (shown publicly)</span>
                          <input
                            type="text"
                            value={approveOriginNote}
                            onChange={(e) => setApproveOriginNote(e.target.value)}
                            maxLength={LIMITS.originNoteMax}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Moderator note to contributor (optional)</span>
                          <input
                            type="text"
                            value={approveModNote}
                            onChange={(e) => setApproveModNote(e.target.value)}
                            maxLength={LIMITS.moderationNoteMax}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="submit"
                          disabled={busyId === sub.id}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{busyId === sub.id ? 'Publishing...' : 'Publish to SLANGIFY'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setApproving(null)}
                          className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Reject inline note */}
                  {rejectingId === sub.id && (
                    <div className="rounded-xl bg-[#F4F5F8] dark:bg-[#0F0F16] border border-[#E5E7EB] dark:border-[#232331] p-4 space-y-3">
                      <label className="flex flex-col gap-1 text-xs font-medium">
                        <span>Rejection reason (visible to contributor)</span>
                        <input
                          type="text"
                          value={rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          placeholder="e.g. Needs clearer definition or natural example sentence."
                          maxLength={LIMITS.moderationNoteMax}
                          className="px-2.5 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B]"
                        />
                      </label>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={busyId === sub.id}
                          onClick={() => void handleConfirmReject(sub.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-700 hover:bg-rose-800 text-white cursor-pointer"
                        >
                          Confirm reject
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectingId(null)}
                          className="text-xs text-[#5B616E] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
                    <div className="flex flex-wrap items-center gap-3">
                      {sub.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => openApprovePanel(sub)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Approve & Publish</span>
                        </button>
                      )}
                      {sub.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(sub.id);
                            setApproving(null);
                            setRejectNote('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] hover:border-rose-400 hover:text-rose-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      )}
                      {sub.status === 'approved' && sub.publishedSlug && (
                        <a
                          href={`/#/word/${encodeURIComponent(sub.publishedSlug)}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline"
                        >
                          <span>View live entry</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                      {sub.moderationNote && (
                        <span className="text-xs text-[#6B7280] dark:text-[#8E95A5]">
                          Note: {sub.moderationNote}
                        </span>
                      )}
                    </div>

                    {confirmDeleteKey === `sub:${sub.id}` ? (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            setBusyId(sub.id);
                            try {
                              await deleteSubmission(sub.id);
                              setConfirmDeleteKey(null);
                              notifyOk('Submission deleted.');
                            } catch (err) {
                              notifyErr(err);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="text-[#6B7280] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`sub:${sub.id}`)}
                        aria-label={`Delete submission ${sub.term}`}
                        className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB 2: REPORTS */}
        {tab === 'reports' && (
          <section className="space-y-4">
            {filteredReports.length === 0 ? (
              <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-10 text-center text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                No accuracy reports match this filter.
              </div>
            ) : (
              filteredReports.map((rep) => (
                <article
                  key={rep.id}
                  className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span
                        className={`font-semibold capitalize ${
                          rep.status === 'resolved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : rep.status === 'dismissed'
                            ? 'text-[#6B7280]'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rep.reason.replace(/-/g, ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>by {rep.reportedBy}</span>
                    </div>
                    <span className="tabular-nums">{rep.reportedAt}</span>
                  </div>

                  <p className="text-sm">
                    Entry:{' '}
                    <a
                      href={`/#/word/${encodeURIComponent(rep.entrySlug)}`}
                      className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                    >
                      {rep.entryTerm}
                    </a>
                  </p>
                  <p className="text-sm text-[#374151] dark:text-[#D1D5DB]">{rep.details}</p>
                  {rep.suggestedCorrection && (
                    <p className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                      Suggested correction: {rep.suggestedCorrection}
                    </p>
                  )}

                  {rep.status === 'open' && reportNoteId === rep.id && (
                    <input
                      type="text"
                      value={reportNoteText}
                      onChange={(e) => setReportNoteText(e.target.value)}
                      placeholder="Optional moderator note..."
                      maxLength={LIMITS.moderationNoteMax}
                      className="w-full max-w-md px-3 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
                    <div className="flex flex-wrap items-center gap-3">
                      {rep.status === 'open' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() => void handleReportDecision(rep.id, 'resolved')}
                            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Mark resolved
                          </button>
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() => void handleReportDecision(rep.id, 'dismissed')}
                            className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF] hover:underline cursor-pointer"
                          >
                            Dismiss
                          </button>
                          {reportNoteId !== rep.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setReportNoteId(rep.id);
                                setReportNoteText('');
                              }}
                              className="text-xs text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                            >
                              Add note
                            </button>
                          )}
                        </>
                      )}
                      {rep.moderationNote && (
                        <span className="text-xs text-[#6B7280] dark:text-[#8E95A5]">
                          Note: {rep.moderationNote}
                        </span>
                      )}
                    </div>

                    {confirmDeleteKey === `rep:${rep.id}` ? (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            setBusyId(rep.id);
                            try {
                              await deleteReport(rep.id);
                              setConfirmDeleteKey(null);
                              notifyOk('Report deleted.');
                            } catch (err) {
                              notifyErr(err);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="text-[#6B7280] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`rep:${rep.id}`)}
                        aria-label={`Delete report for ${rep.entryTerm}`}
                        className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB 3: PUBLISHED COMMUNITY WORDS */}
        {tab === 'published' && (
          <section className="space-y-4">
            {filteredPublished.length === 0 ? (
              <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-10 text-center text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                No approved community words published yet. Approve a submission from the Submissions tab to publish it live on SLANGIFY.
              </div>
            ) : (
              filteredPublished.map((word) => (
                <article
                  key={word.slug}
                  className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 sm:p-6 space-y-3"
                >
                  {editingWord?.slug === word.slug ? (
                    <form onSubmit={(e) => void handleSaveWordEdit(e)} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Term</span>
                          <input
                            type="text"
                            value={editForm.term}
                            onChange={(e) => setEditForm((f) => ({ ...f, term: e.target.value }))}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>IPA</span>
                          <input
                            type="text"
                            value={editForm.ipa}
                            onChange={(e) => setEditForm((f) => ({ ...f, ipa: e.target.value }))}
                            className="px-2.5 py-1.5 text-sm font-mono rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Part of speech</span>
                          <select
                            value={editForm.partOfSpeech}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, partOfSpeech: e.target.value as PartOfSpeech }))
                            }
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                          >
                            {POS_OPTIONS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label className="flex flex-col gap-1 text-xs font-medium">
                        <span>Definition</span>
                        <textarea
                          rows={2}
                          value={editForm.definition}
                          onChange={(e) => setEditForm((f) => ({ ...f, definition: e.target.value }))}
                          className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs font-medium">
                        <span>Example sentence</span>
                        <input
                          type="text"
                          value={editForm.exampleSentence}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, exampleSentence: e.target.value }))
                          }
                          className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                        />
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Origin status</span>
                          <select
                            value={editForm.originStatus}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, originStatus: e.target.value as OriginStatus }))
                            }
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                          >
                            <option value="verified">Verified</option>
                            <option value="disputed">Disputed</option>
                            <option value="uncertain">Uncertain</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Popularity</span>
                          <select
                            value={editForm.popularity}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, popularity: e.target.value as PopularityLevel }))
                            }
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                          >
                            {POPULARITY_OPTIONS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium">
                          <span>Score (1-100)</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={editForm.popularityScore}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, popularityScore: Number(e.target.value) }))
                            }
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                          />
                        </label>
                      </div>
                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={busyId === word.slug}
                          className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
                        >
                          Save changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingWord(null)}
                          className="text-xs text-[#5B616E] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <span className="font-mono">/{word.slug}</span>
                          <span aria-hidden="true">·</span>
                          <span>{word.popularity}</span>
                          <span aria-hidden="true">·</span>
                          <OriginStatusLabel status={word.originStatus} compact />
                        </div>
                        <span className="tabular-nums">Added {word.addedAt}</span>
                      </div>
                      <div>
                        <h2 className="font-serif text-xl font-semibold">
                          {word.term}{' '}
                          <span className="text-xs font-mono font-normal text-[#6B7280]">
                            {word.ipa}
                          </span>
                        </h2>
                        <p className="text-sm text-[#374151] dark:text-[#D1D5DB] mt-1">
                          {word.definition}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
                        <div className="flex items-center gap-4">
                          <a
                            href={`/#/word/${encodeURIComponent(word.slug)}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline"
                          >
                            <span>View on SLANGIFY</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => openEditWord(word)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:text-indigo-700 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        </div>

                        {confirmDeleteKey === `pub:${word.slug}` ? (
                          <div className="flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={async () => {
                                setBusyId(word.slug);
                                try {
                                  await deletePublishedWord(word.slug);
                                  setConfirmDeleteKey(null);
                                  notifyOk(`Removed “${word.term}” from public dictionary.`);
                                } catch (err) {
                                  notifyErr(err);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              Confirm remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="text-[#6B7280] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`pub:${word.slug}`)}
                            className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Unpublish</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB 4: ADMIN ACCESS */}
        {tab === 'admins' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={(e) => void handleAddAdmin(e)}
              className="lg:col-span-5 bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 space-y-4 h-fit"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
                <h2 className="font-serif text-xl font-semibold">Grant admin access</h2>
              </div>
              <p className="text-xs text-[#5B616E] dark:text-[#A0A6B4] leading-relaxed">
                Ask the moderator to open <strong>/admin.html</strong>, sign in with Google, and copy their Firebase UID shown on the access screen.
              </p>
              <label className="flex flex-col gap-1 text-xs font-medium">
                <span>Firebase Auth UID *</span>
                <input
                  type="text"
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  maxLength={LIMITS.idMax}
                  placeholder="Paste UID here"
                  className="px-3 py-2 text-sm font-mono rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium">
                <span>Display label</span>
                <input
                  type="text"
                  value={newAdminLabel}
                  onChange={(e) => setNewAdminLabel(e.target.value)}
                  maxLength={LIMITS.labelMax}
                  placeholder="e.g. Dara (Moderator)"
                  className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16]"
                />
              </label>
              <button
                type="submit"
                disabled={busyId === 'add-admin'}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer"
              >
                {busyId === 'add-admin' ? 'Adding...' : 'Add administrator'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Owner (Bootstrapped)</p>
                  <p className="text-xs font-mono text-[#6B7280] dark:text-[#8E95A5]">
                    {BOOTSTRAPPED_ADMIN_EMAIL}
                  </p>
                </div>
                <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  Always enabled
                </span>
              </div>

              {admins.length === 0 ? (
                <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] px-1">
                  No additional moderators added yet.
                </p>
              ) : (
                admins.map((admin) => (
                  <div
                    key={admin.uid}
                    className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{admin.label}</p>
                      <p className="text-xs font-mono text-[#6B7280] dark:text-[#8E95A5] break-all">
                        {admin.uid}
                      </p>
                    </div>
                    {confirmDeleteKey === `adm:${admin.uid}` ? (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await removeAdminRecord(admin.uid);
                              setConfirmDeleteKey(null);
                              notifyOk(`Revoked admin access for ${admin.label}.`);
                            } catch (err) {
                              notifyErr(err);
                            }
                          }}
                          className="font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          Confirm revoke
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="text-[#6B7280] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`adm:${admin.uid}`)}
                        className="text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
