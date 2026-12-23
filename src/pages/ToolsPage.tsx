import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitCompare,
  HelpCircle,
  Languages,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { CategorySlug, SlangEntry, ToneLabel } from '../types/slang';
import { CATEGORIES } from '../data/categories';
import { ALL_TONES, COMPARE_PRESETS, TRANSLATOR_SAMPLES } from '../data/dictionary';
import { translateSlangText } from '../utils/translator';
import { calculateQuizSummary, generateQuizQuestions, QuizQuestion } from '../utils/quiz';
import { OriginStatusLabel } from '../components/OriginBadge';
import { useI18n } from '../i18n/i18nContext';

type ToolTab = 'translator' | 'quiz' | 'random' | 'compare';

interface ToolsPageProps {
  entries: SlangEntry[];
  activeTab: ToolTab;
  compareInitialLeft?: string;
  quizStats: { bestPct: number; totalPlayed: number };
  onChangeTab: (tab: ToolTab) => void;
  onSelectWord: (slug: string) => void;
  onQuizFinished: (percentage: number) => void;
}

const TOOL_TABS: Array<{ id: ToolTab; labelKey: 'translator' | 'quiz' | 'randomWord' | 'compare'; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'translator', labelKey: 'translator', icon: Languages },
  { id: 'quiz', labelKey: 'quiz', icon: HelpCircle },
  { id: 'random', labelKey: 'randomWord', icon: Shuffle },
  { id: 'compare', labelKey: 'compare', icon: GitCompare },
];

export function ToolsPage({
  entries,
  activeTab,
  compareInitialLeft,
  quizStats,
  onChangeTab,
  onSelectWord,
  onQuizFinished,
}: ToolsPageProps) {
  const { t } = useI18n();
  // Translator state
  const [sourceText, setSourceText] = useState(TRANSLATOR_SAMPLES[0]);
  const translation = useMemo(
    () => translateSlangText(sourceText, entries),
    [sourceText, entries]
  );

  // Quiz state
  const [quizCategory, setQuizCategory] = useState<CategorySlug | 'all'>('all');
  const [quizSeed, setQuizSeed] = useState(2026);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [quizDone, setQuizDone] = useState(false);

  const startQuiz = (cat: CategorySlug | 'all' = quizCategory, seed = Date.now()) => {
    setQuizSeed(seed);
    setQuestions(generateQuizQuestions(entries, { category: cat, count: 6, seed }));
    setQIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setQuizDone(false);
  };

  useEffect(() => {
    if (activeTab === 'quiz' && questions.length === 0) {
      startQuiz('all', quizSeed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const currentQuestion = questions[qIndex];
  const quizSummary = calculateQuizSummary(answers);

  const handleAnswer = (optionId: string, isCorrect: boolean) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionId);
    setAnswers((prev) => [...prev, isCorrect]);
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      const summary = calculateQuizSummary(answers);
      onQuizFinished(summary.percentage);
      setQuizDone(true);
    } else {
      setQIndex((prev) => prev + 1);
      setSelectedOption(null);
    }
  };

  // Random generator state
  const [randomCat, setRandomCat] = useState<CategorySlug | 'all'>('all');
  const [randomTone, setRandomTone] = useState<ToneLabel | 'all'>('all');
  const [randomEntry, setRandomEntry] = useState<SlangEntry | null>(() => entries[0] || null);

  const randomPool = useMemo(() => {
    return entries.filter((e) => {
      if (randomCat !== 'all' && !e.categories.includes(randomCat)) return false;
      if (randomTone !== 'all' && !e.tones.includes(randomTone)) return false;
      return true;
    });
  }, [entries, randomCat, randomTone]);

  const drawRandom = () => {
    if (randomPool.length === 0) {
      setRandomEntry(null);
      return;
    }
    if (randomPool.length === 1) {
      setRandomEntry(randomPool[0]);
      return;
    }
    let next = randomPool[Math.floor(Math.random() * randomPool.length)];
    let guard = 0;
    while (randomEntry && next.slug === randomEntry.slug && guard < 10) {
      next = randomPool[Math.floor(Math.random() * randomPool.length)];
      guard++;
    }
    setRandomEntry(next);
  };

  // Compare state
  const [leftSlug, setLeftSlug] = useState(compareInitialLeft || 'no-cap');
  const [rightSlug, setRightSlug] = useState(
    compareInitialLeft === 'fr' ? 'no-cap' : 'fr'
  );

  useEffect(() => {
    if (compareInitialLeft) {
      setLeftSlug(compareInitialLeft);
      if (compareInitialLeft === rightSlug) {
        const alt = entries.find((e) => e.slug !== compareInitialLeft);
        if (alt) setRightSlug(alt.slug);
      }
    }
  }, [compareInitialLeft, entries, rightSlug]);

  const leftEntry = entries.find((e) => e.slug === leftSlug) || entries[0];
  const rightEntry = entries.find((e) => e.slug === rightSlug) || entries[1] || entries[0];
  const sortedOptions = useMemo(
    () => [...entries].sort((a, b) => a.term.localeCompare(b.term)),
    [entries]
  );

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
          {t.tools.title}
        </h1>
        <p className="text-base text-[#5B616E] dark:text-[#A0A6B4] mt-2">
          {t.tools.subtitle}
        </p>
      </div>

      {/* Segmented tool tabs */}
      <div
        role="tablist"
        aria-label="SLANGIFY interactive tools"
        className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F2F6] dark:bg-[#14141E] rounded-xl w-fit"
      >
        {TOOL_TABS.map(({ id, labelKey, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#232334] text-[#111118] dark:text-[#F3F4F6] shadow-sm'
                  : 'text-[#5B616E] dark:text-[#9CA3AF] hover:text-[#111118] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.tools[labelKey]}</span>
            </button>
          );
        })}
      </div>

      {/* TRANSLATOR */}
      {activeTab === 'translator' && (
        <section aria-label="Slang translator" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5">
              <label htmlFor="slang-input" className="block text-xs font-semibold text-[#111118] dark:text-[#F3F4F6] mb-2">
                {t.tools.translatorLabel}
              </label>
              <textarea
                id="slang-input"
                rows={5}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Type or paste a sentence with internet, gaming, or regional slang..."
                className="w-full rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] p-3 text-sm text-[#111118] dark:text-[#F3F4F6] leading-relaxed focus:outline-none focus:border-indigo-600 dark:focus:border-indigo-400"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                <span>{entries.length} {t.utility.entries}</span>
                {sourceText && (
                  <button
                    type="button"
                    onClick={() => setSourceText('')}
                    className="hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                  >
                    {t.tools.clearText}
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">
                {t.tools.trySample}
              </p>
              <div className="space-y-2">
                {TRANSLATOR_SAMPLES.map((sample, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSourceText(sample)}
                    className="w-full text-start text-xs px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#232331] bg-white dark:bg-[#13131B] text-[#2D313A] dark:text-[#D1D5DB] hover:border-indigo-400 transition-colors cursor-pointer"
                  >
                    “{sample}”
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-semibold text-[#111118] dark:text-[#F3F4F6]">
                  {t.tools.plainEnglishGloss}
                </h2>
                <span className="text-xs text-[#5B616E] dark:text-[#9CA3AF] tabular-nums">
                  {translation.matches.length}{' '}
                  {translation.matches.length === 1 ? t.browse.expression : t.browse.expressions}
                </span>
              </div>

              {sourceText.trim() ? (
                <p className="text-base sm:text-lg leading-relaxed text-[#111118] dark:text-[#F3F4F6]">
                  {translation.matches.length === 0 ? (
                    <span className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                      No known slang phrases from the SLANGIFY lexicon were detected in this text. Try one of the sample sentences or check individual words in Search.
                    </span>
                  ) : (
                    translation.segments.map((seg, idx) =>
                      seg.type === 'slang' && seg.slug ? (
                        <button
                          key={`${seg.slug}-${idx}`}
                          type="button"
                          title={`Replaces “${seg.original}”`}
                          onClick={() => onSelectWord(seg.slug!)}
                          className="inline underline decoration-indigo-500/60 dark:decoration-indigo-400/70 decoration-2 underline-offset-4 text-indigo-800 dark:text-indigo-200 font-medium hover:text-indigo-600 dark:hover:text-indigo-100 cursor-pointer"
                        >
                          {seg.content}
                        </button>
                      ) : (
                        <span key={idx}>{seg.content}</span>
                      )
                    )
                  )}
                </p>
              ) : (
                <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                  Enter a sentence on the left to see its plain-English breakdown.
                </p>
              )}
            </div>

            {translation.matches.length > 0 && (
              <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl divide-y divide-[#F0F1F4] dark:divide-[#1E1E2A]">
                <div className="px-5 py-3 text-xs font-semibold text-[#5B616E] dark:text-[#9CA3AF]">
                  {t.tools.detectedExpressions}
                </div>
                {translation.matches.map((m, idx) => (
                  <div
                    key={`${m.entry.slug}-${idx}`}
                    className="px-5 py-4 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-serif text-base font-semibold text-[#111118] dark:text-[#F3F4F6]">
                          “{m.matchedText}”
                        </span>
                        <span className="font-mono text-[11px] text-[#5B616E] dark:text-[#9CA3AF]">
                          {m.entry.ipa}
                        </span>
                      </div>
                      <p className="text-sm text-[#374151] dark:text-[#D1D5DB] mt-1">
                        {m.entry.definition}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectWord(m.entry.slug)}
                      className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.tools.entryLink}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* QUIZ */}
      {activeTab === 'quiz' && (
        <section aria-label="Slang quiz" className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-4 sm:p-5">
            <label className="flex items-center gap-3 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
              <span>{t.browse.category}</span>
              <select
                value={quizCategory}
                onChange={(e) => {
                  const nextCat = e.target.value as CategorySlug | 'all';
                  setQuizCategory(nextCat);
                  startQuiz(nextCat, Date.now());
                }}
                className="px-3 py-1.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                <option value="all">{t.browse.allCategories}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-4 text-xs text-[#5B616E] dark:text-[#9CA3AF] tabular-nums">
              <span>
                Best: <strong className="text-[#111118] dark:text-[#F3F4F6]">{quizStats.bestPct}%</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Played: {quizStats.totalPlayed}</span>
              <button
                type="button"
                onClick={() => startQuiz(quizCategory, Date.now())}
                className="inline-flex items-center gap-1 font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          {quizDone ? (
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-8 text-center space-y-4">
              <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                Quiz complete
              </p>
              <h2 className="font-serif text-4xl font-semibold text-[#111118] dark:text-[#F3F4F6] tabular-nums">
                {quizSummary.correct} / {quizSummary.total} ({quizSummary.percentage}%)
              </h2>
              <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] max-w-md mx-auto">
                {quizSummary.percentage >= 80
                  ? 'Fluency level high — you clearly know your way around internet and global slang.'
                  : quizSummary.percentage >= 50
                  ? 'Solid intuition. Explore a few more regional categories to sharpen your streak.'
                  : 'Good warm-up! Every miss adds a new phrase to your mental dictionary.'}
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startQuiz(quizCategory, Date.now())}
                  className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white cursor-pointer"
                >
                  Play another round
                </button>
              </div>
            </div>
          ) : currentQuestion ? (
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs text-[#5B616E] dark:text-[#9CA3AF] tabular-nums">
                <span>
                  Question {qIndex + 1} of {questions.length}
                </span>
                <span>
                  Score: {answers.filter(Boolean).length}
                </span>
              </div>

              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                  {currentQuestion.prompt}
                </h2>
                <p className="font-mono text-xs text-[#5B616E] dark:text-[#9CA3AF] mt-2">
                  {currentQuestion.entry.ipa} · {currentQuestion.entry.region}
                </p>
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((opt) => {
                  const picked = selectedOption === opt.id;
                  const revealed = selectedOption !== null;
                  let style =
                    'border-[#E5E7EB] dark:border-[#2A2A3B] hover:border-indigo-400 dark:hover:border-indigo-500 text-[#111118] dark:text-[#F3F4F6]';
                  if (revealed) {
                    if (opt.isCorrect) {
                      style =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-200';
                    } else if (picked) {
                      style =
                        'border-rose-500 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200';
                    } else {
                      style =
                        'border-[#E5E7EB] dark:border-[#232331] opacity-60 text-[#5B616E] dark:text-[#9CA3AF]';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={revealed}
                      onClick={() => handleAnswer(opt.id, opt.isCorrect)}
                      className={`w-full text-left p-4 rounded-xl border text-sm leading-relaxed flex items-start justify-between gap-3 transition-colors ${
                        revealed ? 'cursor-default' : 'cursor-pointer'
                      } ${style}`}
                    >
                      <span>{opt.label}</span>
                      {revealed && opt.isCorrect && (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {revealed && picked && !opt.isCorrect && (
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="pt-4 border-t border-[#F0F1F4] dark:border-[#1E1E2A] space-y-4">
                  <p className="text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectWord(currentQuestion.entry.slug)}
                      className="text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                    >
                      Open full entry for {currentQuestion.entry.term}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white cursor-pointer"
                    >
                      <span>{qIndex + 1 >= questions.length ? 'See results' : 'Next question'}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-8 text-center">
              <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4]">
                Not enough entries in this category to start a quiz.
              </p>
            </div>
          )}
        </section>
      )}

      {/* RANDOM SLANG GENERATOR */}
      {activeTab === 'random' && (
        <section aria-label="Random slang generator" className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-end gap-4 bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-5">
            <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
              <span>{t.browse.category}</span>
              <select
                value={randomCat}
                onChange={(e) => setRandomCat(e.target.value as CategorySlug | 'all')}
                className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                <option value="all">{t.browse.allCategories}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
              <span>{t.browse.tone}</span>
              <select
                value={randomTone}
                onChange={(e) => setRandomTone(e.target.value as ToneLabel | 'all')}
                className="px-3 py-2 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-[#FAFAFC] dark:bg-[#0F0F16] text-[#111118] dark:text-[#F3F4F6]"
              >
                <option value="all">{t.browse.anyTone}</option>
                {ALL_TONES.map((tn) => (
                  <option key={tn} value={tn}>
                    {tn.charAt(0).toUpperCase() + tn.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={drawRandom}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white cursor-pointer"
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
              <span>{t.tools.generateWord}</span>
            </button>
          </div>

          {randomEntry ? (
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5B616E] dark:text-[#9CA3AF]">
                <span>{randomEntry.country}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{randomEntry.popularity}</span>
                <span aria-hidden="true">·</span>
                <OriginStatusLabel status={randomEntry.originStatus} compact />
              </div>

              <div>
                <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-[#111118] dark:text-[#F3F4F6]">
                  {randomEntry.term}
                  {randomEntry.nativeScript && (
                    <span className="ml-3 font-sans text-2xl font-normal text-[#5B616E] dark:text-[#9CA3AF]">
                      {randomEntry.nativeScript}
                    </span>
                  )}
                </h2>
                <p className="font-mono text-sm text-[#5B616E] dark:text-[#9CA3AF] mt-2">
                  {randomEntry.ipa} · <span className="font-sans italic">{randomEntry.partOfSpeech}</span>
                </p>
              </div>

              <p className="text-lg text-[#1F232B] dark:text-[#E5E7EB] leading-relaxed">
                {randomEntry.definition}
              </p>
              <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] leading-relaxed">
                {randomEntry.simpleExplanation}
              </p>

              {randomEntry.examples[0] && (
                <p className="font-serif italic text-base text-[#2D313A] dark:text-[#D1D5DB] pt-4 border-t border-[#F0F1F4] dark:border-[#1E1E2A]">
                  “{randomEntry.examples[0].sentence}”
                </p>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectWord(randomEntry.slug)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  <span>Read full entry</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl p-8 text-center text-sm text-[#5B616E] dark:text-[#A0A6B4]">
              No entries match that combination of category and tone. Try broadening one filter.
            </div>
          )}
        </section>
      )}

      {/* COMPARE TWO EXPRESSIONS */}
      {activeTab === 'compare' && leftEntry && rightEntry && (
        <section aria-label="Compare two slang expressions" className="space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#5B616E] dark:text-[#9CA3AF] font-medium me-1">{t.tools.quickPairs}</span>
            {COMPARE_PRESETS.map(([a, b, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setLeftSlug(a);
                  setRightSlug(b);
                }}
                className={`px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  leftSlug === a && rightSlug === b
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200'
                    : 'border-[#E5E7EB] dark:border-[#232331] text-[#374151] dark:text-[#D1D5DB] hover:border-indigo-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
              <span>{t.tools.firstExpression}</span>
              <select
                value={leftEntry.slug}
                onChange={(e) => setLeftSlug(e.target.value)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B] text-[#111118] dark:text-[#F3F4F6]"
              >
                {sortedOptions.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.term} {e.nativeScript ? `(${e.nativeScript})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-[#5B616E] dark:text-[#A0A6B4]">
              <span>{t.tools.secondExpression}</span>
              <select
                value={rightEntry.slug}
                onChange={(e) => setRightSlug(e.target.value)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] bg-white dark:bg-[#13131B] text-[#111118] dark:text-[#F3F4F6]"
              >
                {sortedOptions.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.term} {e.nativeScript ? `(${e.nativeScript})` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="overflow-x-auto bg-white dark:bg-[#13131B] border border-[#E5E7EB] dark:border-[#232331] rounded-xl">
            <table className="w-full text-start border-collapse text-sm min-w-[600px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#232331]">
                  <th className="py-4 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF] w-40">
                    {t.tools.attribute}
                  </th>
                  <th className="py-4 px-5 w-1/2">
                    <button
                      type="button"
                      onClick={() => onSelectWord(leftEntry.slug)}
                      className="font-serif text-xl font-semibold text-[#111118] dark:text-[#F3F4F6] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                    >
                      {leftEntry.term}
                    </button>
                  </th>
                  <th className="py-4 px-5 w-1/2">
                    <button
                      type="button"
                      onClick={() => onSelectWord(rightEntry.slug)}
                      className="font-serif text-xl font-semibold text-[#111118] dark:text-[#F3F4F6] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                    >
                      {rightEntry.term}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1F4] dark:divide-[#1E1E2A]">
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">Pronunciation</td>
                  <td className="py-3.5 px-5 font-mono text-xs">{leftEntry.ipa}</td>
                  <td className="py-3.5 px-5 font-mono text-xs">{rightEntry.ipa}</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">Definition</td>
                  <td className="py-3.5 px-5 leading-relaxed">{leftEntry.definition}</td>
                  <td className="py-3.5 px-5 leading-relaxed">{rightEntry.definition}</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">Region</td>
                  <td className="py-3.5 px-5">{leftEntry.region}</td>
                  <td className="py-3.5 px-5">{rightEntry.region}</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">First used</td>
                  <td className="py-3.5 px-5 tabular-nums">{leftEntry.firstUsed}</td>
                  <td className="py-3.5 px-5 tabular-nums">{rightEntry.firstUsed}</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">Origin status</td>
                  <td className="py-3.5 px-5"><OriginStatusLabel status={leftEntry.originStatus} /></td>
                  <td className="py-3.5 px-5"><OriginStatusLabel status={rightEntry.originStatus} /></td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">Tone</td>
                  <td className="py-3.5 px-5 capitalize">{leftEntry.tones.join(' · ')}</td>
                  <td className="py-3.5 px-5 capitalize">{rightEntry.tones.join(' · ')}</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-xs font-medium text-[#5B616E] dark:text-[#9CA3AF]">Example</td>
                  <td className="py-3.5 px-5 font-serif italic">“{leftEntry.examples[0]?.sentence}”</td>
                  <td className="py-3.5 px-5 font-serif italic">“{rightEntry.examples[0]?.sentence}”</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
