import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  LogIn,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  CategorySlug,
  CommunitySubmission,
  DefinitionReport,
  OriginStatus,
  PartOfSpeech,
  SlangEntry,
  ToneLabel,
} from '../types/slang';
import { CATEGORIES } from '../data/categories';
import { ALL_TONES } from '../data/dictionary';
import { OriginStatusLabel } from '../components/OriginBadge';
import { useI18n } from '../i18n/i18nContext';
import { useAuth } from '../services/authContext';
import { LIMITS } from '../services/validation';
import type {
  CreateReportInput,
  CreateSubmissionInput,
} from '../services/firestoreModeration';

type CommunityTab = 'submit' | 'moderation' | 'report';

interface CommunityPageProps {
  entries: SlangEntry[];
  activeTab: CommunityTab;
  reportInitialSlug?: string;
  submissions: CommunitySubmission[];
  reports: DefinitionReport[];
  onChangeTab: (tab: CommunityTab) => void;
  onSubmitWord: (sub: Omit<CreateSubmissionInput, 'authorUid'>) => Promise<void>;
  onSubmitReport: (rep: Omit<CreateReportInput, 'reporterUid'>) => Promise<void>;
  onSelectWord: (slug: string) => void;
}

const DESK_IMAGE = '/src/assets/images/community_studio_desk_1797675776717.jpg';

const POS_OPTIONS: PartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'interjection',
  'phrase',
  'abbreviation',
];

export function CommunityPage({
  entries,
  activeTab,
  reportInitialSlug,
  submissions,
  reports,
  onChangeTab,
  onSubmitWord,
  onSubmitReport,
  onSelectWord,
}: CommunityPageProps) {
  const { t } = useI18n();
  const { user, authReady, isAdmin, authError, signInWithGoogle, signOutUser } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  // Suggest Word form state
  const [term, setTerm] = useState('');
  const [nativeScript, setNativeScript] = useState('');
  const [ipa, setIpa] = useState('');
  const [pos, setPos] = useState<PartOfSpeech>('phrase');
  const [definition, setDefinition] = useState('');
  const [simpleExplanation, setSimpleExplanation] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');
  const [origin, setOrigin] = useState('');
  const [originStatus, setOriginStatus] = useState<OriginStatus>('uncertain');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState<CategorySlug>('internet');
  const [tone, setTone] = useState<ToneLabel>('casual');
  const [submittedBy, setSubmittedBy] = useState('');
  const [submittingWord, setSubmittingWord] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Report form state
  const [reportSlug, setReportSlug] = useState(reportInitialSlug || entries[0]?.slug || '');
  const [reason, setReason] = useState<DefinitionReport['reason']>('inaccurate-definition');
  const [reportDetails, setReportDetails] = useState('');
  const [suggestedCorrection, setSuggestedCorrection] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportSuccess, setReportSuccess] = useState('');

  useEffect(() => {
    if (reportInitialSlug) setReportSlug(reportInitialSlug);
  }, [reportInitialSlug]);

  useEffect(() => {
    if (user?.displayName) {
      setSubmittedBy((prev) => prev || user.displayName || '');
      setReportedBy((prev) => prev || user.displayName || '');
    }
  }, [user]);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => a.term.localeCompare(b.term)),
    [entries]
  );

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const openReportCount = reports.filter((r) => r.status === 'open').length;

  const handleSubmitNewWord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccess('');
    if (!user || !user.emailVerified) {
      setFormError('Please sign in with a verified Google account to submit a word to the moderation queue.');
      return;
    }
    const cleanTerm = term.trim();
    const cleanDef = definition.trim();
    const cleanEx = exampleSentence.trim();
    const cleanCountry = country.trim();
    if (!cleanTerm || cleanDef.length < LIMITS.definitionMin || cleanEx.length < LIMITS.exampleMin || cleanCountry.length < LIMITS.countryMin) {
      setFormError('Please fill in the slang term, definition (3+ chars), example sentence (3+ chars), and country/region (2+ chars).');
      return;
    }

    setFormError('');
    setSubmittingWord(true);
    try {
      await onSubmitWord({
        term: cleanTerm,
        nativeScript: nativeScript.trim() || undefined,
        ipa: ipa.trim(),
        partOfSpeech: pos,
        definition: cleanDef,
        simpleExplanation: simpleExplanation.trim() || cleanDef,
        exampleSentence: cleanEx,
        origin: origin.trim(),
        originStatus,
        country: cleanCountry,
        categories: [category],
        tones: [tone],
        contexts: ['Everyday conversation', 'Social media'],
        submittedBy: submittedBy.trim() || user.displayName || 'Community contributor',
      });
      setFormSuccess(`“${cleanTerm}” was sent to the live moderation queue for admin review.`);
      setTerm('');
      setNativeScript('');
      setIpa('');
      setDefinition('');
      setSimpleExplanation('');
      setExampleSentence('');
      setOrigin('');
      setCountry('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save your submission. Please try again.');
    } finally {
      setSubmittingWord(false);
    }
  };

  const handleSubmitReportForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSuccess('');
    if (!user || !user.emailVerified) {
      setReportError('Please sign in with a verified Google account to file an accuracy report.');
      return;
    }
    const target = entries.find((item) => item.slug === reportSlug);
    const cleanDetails = reportDetails.trim();
    if (!target || cleanDetails.length < LIMITS.detailsMin) {
      setReportError('Select a slang entry and describe what needs correcting (3+ characters).');
      return;
    }
    setReportError('');
    setSubmittingReport(true);
    try {
      await onSubmitReport({
        entrySlug: target.slug,
        entryTerm: target.term,
        reason,
        details: cleanDetails,
        suggestedCorrection: suggestedCorrection.trim() || undefined,
        reportedBy: reportedBy.trim() || user.displayName || 'Community reader',
      });
      setReportSuccess(`Report for “${target.term}” was sent to the live moderation queue.`);
      setReportDetails('');
      setSuggestedCorrection('');
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Could not submit report. Please try again.');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
            {t.community.title}
          </h1>
          <p className="text-base text-[#5B616E] dark:text-[#A0A6B4] mt-3 leading-relaxed max-w-2xl">
            {t.community.subtitle}
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#8E95A5] mt-2">
            Submissions and reports sync directly to the shared cloud queue and are reviewed on the separate SLANGIFY Admin site before publishing.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#232331] bg-[#ECEEF2] dark:bg-[#171722]">
            {!imgFailed ? (
              <img
                src={DESK_IMAGE}
                alt="Sunlit editorial desk with open notebook, ceramic coffee cup, and headphones"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-[#171722] text-sm text-[#5B616E]">
                Community Desk
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Account bar for verified Firestore writes */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E5E7EB] dark:border-[#232331] bg-white dark:bg-[#13131B] rounded-xl px-5 py-3.5">
        {!authReady ? (
          <p className="text-xs text-[#5B616E] dark:text-[#A0A6B4]">Checking account status...</p>
        ) : user ? (
          <>
            <div className="text-sm text-[#2D313A] dark:text-[#D1D5DB]">
              Signed in as{' '}
              <span className="font-semibold text-[#111118] dark:text-[#F3F4F6]">
                {user.displayName || user.email}
              </span>
              {isAdmin && (
                <span className="ml-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  Admin access
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && (
                <a
                  href="/admin.html"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                >
                  <span>Open Admin Site</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1D1D29] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="text-sm text-[#4B5160] dark:text-[#A9B0BE]">
              Sign in with Google to submit new slang words, file reports, and track review status.
            </div>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>
          </>
        )}
      </div>

      {authError && (
        <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
          {authError}
        </p>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Community sections"
        className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F2F6] dark:bg-[#14141E] rounded-xl w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'submit'}
          onClick={() => onChangeTab('submit')}
          className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'submit'
              ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
              : 'text-[#5B616E] dark:text-[#9CA3AF] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
          }`}
        >
          {t.community.tabSubmit}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'moderation'}
          onClick={() => onChangeTab('moderation')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'moderation'
              ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
              : 'text-[#5B616E] dark:text-[#9CA3AF] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            {isAdmin ? t.community.tabModeration : 'My status'} ({pendingCount + openReportCount})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'report'}
          onClick={() => onChangeTab('report')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'report'
              ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
              : 'text-[#5B616E] dark:text-[#9CA3AF] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
          }`}
        >
          <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.community.tabReport}</span>
        </button>
      </div>

      {/* SUBMIT FORM */}
      {activeTab === 'submit' && (
        <form
          onSubmit={(e) => void handleSubmitNewWord(e)}
          noValidate
          className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 sm:p-8 max-w-3xl space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Slang word or phrase *</span>
              <input
                type="text"
                maxLength={LIMITS.termMax}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="e.g. Crash out"
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Native script (optional)</span>
              <input
                type="text"
                maxLength={LIMITS.nativeScriptMax}
                value={nativeScript}
                onChange={(e) => setNativeScript(e.target.value)}
                placeholder="e.g. 한글, 漢字, ខ្មែរ"
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>IPA / Pronunciation</span>
              <input
                type="text"
                maxLength={LIMITS.ipaMax}
                value={ipa}
                onChange={(e) => setIpa(e.target.value)}
                placeholder="/kræʃ aʊt/"
                className="px-3 py-2.5 text-sm font-mono rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Part of speech</span>
              <select
                value={pos}
                onChange={(e) => setPos(e.target.value as PartOfSpeech)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                {POS_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Country / Region *</span>
              <input
                type="text"
                maxLength={LIMITS.countryMax}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. United States"
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Clear definition *</span>
            <textarea
              rows={2}
              maxLength={LIMITS.definitionMax}
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              placeholder="Write a concise, accurate dictionary definition."
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Simple everyday explanation</span>
            <input
              type="text"
              maxLength={LIMITS.explanationMax}
              value={simpleExplanation}
              onChange={(e) => setSimpleExplanation(e.target.value)}
              placeholder="How would you explain this to someone hearing it for the first time?"
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Natural example sentence *</span>
            <input
              type="text"
              maxLength={LIMITS.exampleMax}
              value={exampleSentence}
              onChange={(e) => setExampleSentence(e.target.value)}
              placeholder="Show how people actually use it in conversation."
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategorySlug)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Tone</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ToneLabel)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                {ALL_TONES.map((tn) => (
                  <option key={tn} value={tn}>
                    {tn.charAt(0).toUpperCase() + tn.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Origin confidence</span>
              <select
                value={originStatus}
                onChange={(e) => setOriginStatus(e.target.value as OriginStatus)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                <option value="verified">Verified</option>
                <option value="disputed">Disputed</option>
                <option value="uncertain">Uncertain</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Origin & background</span>
              <input
                type="text"
                maxLength={LIMITS.originMax}
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Where did this expression first appear?"
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              <span>Display attribution name</span>
              <input
                type="text"
                maxLength={LIMITS.labelMax}
                value={submittedBy}
                onChange={(e) => setSubmittedBy(e.target.value)}
                placeholder="e.g. Alex P."
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              />
            </label>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
              {formError}
            </p>
          )}
          {formSuccess && (
            <div role="status" className="flex items-start gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formSuccess}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={submittingWord}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 disabled:opacity-60 text-white cursor-pointer"
            >
              {submittingWord ? 'Submitting...' : t.community.submitForReview}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('moderation')}
              className="text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
            >
              View queue status
            </button>
          </div>
        </form>
      )}

      {/* MODERATION / STATUS TAB */}
      {activeTab === 'moderation' && (
        <div className="space-y-8">
          <div className="border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <h2 className="font-serif text-xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                Dedicated Admin Moderation Site
              </h2>
              <p className="text-sm text-[#4B5160] dark:text-[#A9B0BE] leading-relaxed">
                Approvals, rejections, report resolution, editing published community words, and admin permissions are managed on the standalone <strong>SLANGIFY Admin</strong> website connected to this same database.
              </p>
            </div>
            <a
              href="/admin.html"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white whitespace-nowrap shrink-0"
            >
              <span>Open Admin Site</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          {!user ? (
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 text-sm text-[#5B616E] dark:text-[#A0A6B4]">
              Sign in with Google above to see the status of your submitted words and accuracy reports.
            </div>
          ) : (
            <>
              <section className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                  {isAdmin ? 'Recent submissions (all users)' : 'Your word submissions'}
                </h2>
                {submissions.length === 0 ? (
                  <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                    No word submissions found yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {submissions.map((sub) => (
                      <article
                        key={sub.id}
                        className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 sm:p-6 space-y-3"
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
                            <span>{sub.submittedBy}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{sub.submittedAt}</span>
                            <span aria-hidden="true">·</span>
                            <OriginStatusLabel status={sub.originStatus} compact />
                          </div>
                          <span>{sub.country}</span>
                        </div>

                        <div>
                          <h3 className="font-serif text-xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                            {sub.term}{' '}
                            {sub.nativeScript && (
                              <span className="font-sans text-base font-normal text-[#5B616E]">
                                {sub.nativeScript}
                              </span>
                            )}
                          </h3>
                          <p className="text-sm text-[#374151] dark:text-[#D1D5DB] mt-1">
                            {sub.definition}
                          </p>
                          <p className="text-xs italic text-[#5B616E] dark:text-[#9CA3AF] mt-2">
                            “{sub.exampleSentence}”
                          </p>
                        </div>

                        {(sub.publishedSlug || sub.moderationNote) && (
                          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
                            {sub.status === 'approved' && sub.publishedSlug && (
                              <button
                                type="button"
                                onClick={() => onSelectWord(sub.publishedSlug!)}
                                className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                              >
                                Published — view live entry
                              </button>
                            )}
                            {sub.moderationNote && (
                              <span className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                                Moderator note: {sub.moderationNote}
                              </span>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-4 pt-6 border-t border-[#E5E7EB] dark:border-[#222230]">
                <h2 className="font-serif text-2xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                  {isAdmin ? 'Recent accuracy reports' : 'Your accuracy reports'}
                </h2>
                {reports.length === 0 ? (
                  <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                    No reports filed yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {reports.map((rep) => (
                      <article
                        key={rep.id}
                        className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                          <span>
                            <strong className="text-[#111118] dark:text-[#F3F4F6] capitalize">
                              {rep.status}
                            </strong>{' '}
                            · {rep.reason.replace(/-/g, ' ')} · by {rep.reportedBy}
                          </span>
                          <span className="tabular-nums">{rep.reportedAt}</span>
                        </div>
                        <p className="text-sm text-[#111118] dark:text-[#F3F4F6]">
                          Entry:{' '}
                          <button
                            type="button"
                            onClick={() => onSelectWord(rep.entrySlug)}
                            className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                          >
                            {rep.entryTerm}
                          </button>
                        </p>
                        <p className="text-sm text-[#4B5160] dark:text-[#A9B0BE]">{rep.details}</p>
                        {rep.suggestedCorrection && (
                          <p className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                            Suggested correction: {rep.suggestedCorrection}
                          </p>
                        )}
                        {rep.moderationNote && (
                          <p className="text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                            Moderator note: {rep.moderationNote}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* REPORT FORM */}
      {activeTab === 'report' && (
        <form
          onSubmit={(e) => void handleSubmitReportForm(e)}
          noValidate
          className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Which entry needs review?</span>
            <select
              value={reportSlug}
              onChange={(e) => setReportSlug(e.target.value)}
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              {sortedEntries.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.term}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Issue type</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as DefinitionReport['reason'])}
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            >
              <option value="inaccurate-definition">Inaccurate definition</option>
              <option value="wrong-origin">Wrong or missing cultural origin</option>
              <option value="offensive-label">Missing tone/sensitivity warning</option>
              <option value="typo">Pronunciation or spelling typo</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>What should be updated? *</span>
            <textarea
              rows={3}
              maxLength={LIMITS.detailsMax}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Explain the inaccuracy or share reliable context."
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Suggested correction (optional)</span>
            <input
              type="text"
              maxLength={LIMITS.correctionMax}
              value={suggestedCorrection}
              onChange={(e) => setSuggestedCorrection(e.target.value)}
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB]">
            <span>Your display name (optional)</span>
            <input
              type="text"
              maxLength={LIMITS.labelMax}
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
            />
          </label>

          {reportError && (
            <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
              {reportError}
            </p>
          )}
          {reportSuccess && (
            <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {reportSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={submittingReport}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 disabled:opacity-60 text-white cursor-pointer"
          >
            {submittingReport ? 'Sending...' : t.community.submitReport}
          </button>
        </form>
      )}
    </div>
  );
}
