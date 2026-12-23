import { CategorySlug, SlangEntry } from '../types/slang';

export interface QuizQuestion {
  id: string;
  entry: SlangEntry;
  prompt: string;
  options: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
  }>;
  explanation: string;
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = Math.abs(seed) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateQuizQuestions(
  entries: SlangEntry[],
  options: {
    category?: CategorySlug | 'all';
    count?: number;
    seed?: number;
  } = {}
): QuizQuestion[] {
  const { category = 'all', count = 8, seed = Date.now() } = options;
  const filtered =
    category === 'all'
      ? entries
      : entries.filter((e) => e.categories.includes(category));

  if (filtered.length === 0) return [];

  const pool = deterministicShuffle(filtered, seed);
  const selected = pool.slice(0, Math.min(count, pool.length));

  return selected.map((entry, idx) => {
    const distractorCandidates = entries.filter(
      (e) =>
        e.slug !== entry.slug &&
        e.definition.toLowerCase() !== entry.definition.toLowerCase()
    );
    const sameCategoryFirst = deterministicShuffle(
      distractorCandidates.filter((e) =>
        e.categories.some((c) => entry.categories.includes(c))
      ),
      seed + idx * 31
    );
    const fallbackOthers = deterministicShuffle(
      distractorCandidates.filter(
        (e) => !e.categories.some((c) => entry.categories.includes(c))
      ),
      seed + idx * 97
    );
    const distractors = [...sameCategoryFirst, ...fallbackOthers].slice(0, 3);

    const choices = deterministicShuffle(
      [
        { id: entry.slug, label: entry.definition, isCorrect: true },
        ...distractors.map((d) => ({
          id: d.slug,
          label: d.definition,
          isCorrect: false,
        })),
      ],
      seed + idx * 17
    );

    return {
      id: `q-${entry.slug}-${idx}`,
      entry,
      prompt: `What does "${entry.term}"${entry.nativeScript ? ` (${entry.nativeScript})` : ''} mean?`,
      options: choices,
      explanation: `${entry.simpleExplanation} Origin: ${entry.origin}`,
    };
  });
}

export function calculateQuizSummary(answers: boolean[]): {
  correct: number;
  total: number;
  percentage: number;
} {
  const total = answers.length;
  const correct = answers.filter(Boolean).length;
  const percentage = total === 0 ? 0 : Math.round((correct / total) * 100);
  return { correct, total, percentage };
}
