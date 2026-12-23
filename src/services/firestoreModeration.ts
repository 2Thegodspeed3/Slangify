import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  CategorySlug,
  CommunitySubmission,
  ContextLabel,
  DefinitionReport,
  OriginStatus,
  PartOfSpeech,
  PopularityLevel,
  SlangEntry,
  SubmissionStatus,
  ToneLabel,
} from '../types/slang';
import { slugify } from '../utils/slug';
import { db, handleFirestoreError, OperationType } from './firebase';
import { ID_PATTERN, LIMITS } from './validation';

export interface CloudSubmission extends CommunitySubmission {
  authorUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CloudReport extends DefinitionReport {
  reporterUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CloudPublishedWord {
  slug: string;
  term: string;
  nativeScript?: string;
  ipa: string;
  partOfSpeech: PartOfSpeech;
  definition: string;
  simpleExplanation: string;
  exampleSentence: string;
  origin: string;
  originStatus: OriginStatus;
  originNote?: string;
  country: string;
  region: string;
  popularity: PopularityLevel;
  popularityScore: number;
  firstUsed: string;
  addedAt: string;
  categories: CategorySlug[];
  tones: ToneLabel[];
  contexts: ContextLabel[];
  approvedFromId: string;
  approvedByUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdminRecord {
  uid: string;
  label: string;
  addedByUid: string;
  createdAtMs: number;
}

export interface CreateSubmissionInput {
  authorUid: string;
  submittedBy: string;
  term: string;
  nativeScript?: string;
  ipa: string;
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
}

export interface CreateReportInput {
  reporterUid: string;
  reportedBy: string;
  entrySlug: string;
  entryTerm: string;
  reason: DefinitionReport['reason'];
  details: string;
  suggestedCorrection?: string;
}

export interface ApproveSubmissionOptions {
  slug: string;
  ipa: string;
  region: string;
  popularity: PopularityLevel;
  popularityScore: number;
  firstUsed: string;
  originNote?: string;
  moderationNote?: string;
  adminUid: string;
}

export interface UpdatePublishedWordPatch {
  term: string;
  nativeScript?: string;
  ipa: string;
  partOfSpeech: PartOfSpeech;
  definition: string;
  simpleExplanation: string;
  exampleSentence: string;
  origin: string;
  originStatus: OriginStatus;
  originNote?: string;
  country: string;
  region: string;
  popularity: PopularityLevel;
  popularityScore: number;
  firstUsed: string;
  categories: CategorySlug[];
  tones: ToneLabel[];
  contexts: ContextLabel[];
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function msToIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function sanitizeId(raw: string, maxLen: number): string {
  const cleaned = slugify(raw).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, maxLen);
  return cleaned && ID_PATTERN.test(cleaned) ? cleaned : 'entry';
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function normalizeList<T extends string>(items: T[], fallback: T): T[] {
  const unique = Array.from(new Set(items.map((x) => x.trim()).filter(Boolean))) as T[];
  return (unique.length > 0 ? unique : [fallback]).slice(0, LIMITS.listMax);
}

function mapSubmissionDoc(id: string, data: Record<string, unknown>): CloudSubmission {
  const createdAtMs = toMs(data.createdAt);
  const updatedAtMs = toMs(data.updatedAt);
  return {
    id,
    authorUid: String(data.authorUid || ''),
    submittedBy: String(data.submittedBy || 'Community contributor'),
    submittedAt: msToIsoDate(createdAtMs),
    term: String(data.term || ''),
    nativeScript: typeof data.nativeScript === 'string' && data.nativeScript ? data.nativeScript : undefined,
    ipa: String(data.ipa || ''),
    partOfSpeech: (data.partOfSpeech as PartOfSpeech) || 'phrase',
    definition: String(data.definition || ''),
    simpleExplanation: String(data.simpleExplanation || ''),
    exampleSentence: String(data.exampleSentence || ''),
    origin: String(data.origin || ''),
    originStatus: (data.originStatus as OriginStatus) || 'uncertain',
    country: String(data.country || 'International'),
    categories: Array.isArray(data.categories) ? (data.categories as CategorySlug[]) : ['internet'],
    tones: Array.isArray(data.tones) ? (data.tones as ToneLabel[]) : ['casual'],
    contexts: Array.isArray(data.contexts) ? (data.contexts as ContextLabel[]) : ['Everyday conversation'],
    status: (data.status as SubmissionStatus) || 'pending',
    moderationNote: typeof data.moderationNote === 'string' ? data.moderationNote : undefined,
    publishedSlug: typeof data.publishedSlug === 'string' ? data.publishedSlug : undefined,
    createdAtMs,
    updatedAtMs,
  };
}

function mapReportDoc(id: string, data: Record<string, unknown>): CloudReport {
  const createdAtMs = toMs(data.createdAt);
  const updatedAtMs = toMs(data.updatedAt);
  return {
    id,
    reporterUid: String(data.reporterUid || ''),
    reportedBy: String(data.reportedBy || 'Reader'),
    reportedAt: msToIsoDate(createdAtMs),
    entrySlug: String(data.entrySlug || ''),
    entryTerm: String(data.entryTerm || ''),
    reason: (data.reason as DefinitionReport['reason']) || 'other',
    details: String(data.details || ''),
    suggestedCorrection:
      typeof data.suggestedCorrection === 'string' && data.suggestedCorrection
        ? data.suggestedCorrection
        : undefined,
    status: (data.status as DefinitionReport['status']) || 'open',
    moderationNote: typeof data.moderationNote === 'string' ? data.moderationNote : undefined,
    createdAtMs,
    updatedAtMs,
  };
}

function mapPublishedDoc(id: string, data: Record<string, unknown>): CloudPublishedWord {
  return {
    slug: String(data.slug || id),
    term: String(data.term || ''),
    nativeScript: typeof data.nativeScript === 'string' && data.nativeScript ? data.nativeScript : undefined,
    ipa: String(data.ipa || ''),
    partOfSpeech: (data.partOfSpeech as PartOfSpeech) || 'phrase',
    definition: String(data.definition || ''),
    simpleExplanation: String(data.simpleExplanation || ''),
    exampleSentence: String(data.exampleSentence || ''),
    origin: String(data.origin || ''),
    originStatus: (data.originStatus as OriginStatus) || 'uncertain',
    originNote: typeof data.originNote === 'string' && data.originNote ? data.originNote : undefined,
    country: String(data.country || 'International'),
    region: String(data.region || 'Global'),
    popularity: (data.popularity as PopularityLevel) || 'common',
    popularityScore: typeof data.popularityScore === 'number' ? data.popularityScore : 68,
    firstUsed: String(data.firstUsed || 'Community contributed'),
    addedAt: String(data.addedAt || msToIsoDate(Date.now())),
    categories: Array.isArray(data.categories) ? (data.categories as CategorySlug[]) : ['internet'],
    tones: Array.isArray(data.tones) ? (data.tones as ToneLabel[]) : ['casual'],
    contexts: Array.isArray(data.contexts) ? (data.contexts as ContextLabel[]) : ['Everyday conversation'],
    approvedFromId: String(data.approvedFromId || ''),
    approvedByUid: String(data.approvedByUid || ''),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export function publishedWordToSlangEntry(docData: CloudPublishedWord): SlangEntry {
  return {
    id: `cloud-${docData.slug}`,
    slug: docData.slug,
    term: docData.term,
    nativeScript: docData.nativeScript,
    ipa: docData.ipa,
    partOfSpeech: docData.partOfSpeech,
    definition: docData.definition,
    simpleExplanation: docData.simpleExplanation,
    examples: [{ sentence: docData.exampleSentence, context: 'Community verified' }],
    origin: docData.origin || 'Community-contributed entry; origin pending further verification.',
    originStatus: docData.originStatus,
    originNote: docData.originNote || 'Approved by SLANGIFY moderation.',
    country: docData.country,
    region: docData.region,
    popularity: docData.popularity,
    popularityScore: docData.popularityScore,
    firstUsed: docData.firstUsed,
    addedAt: docData.addedAt,
    relatedSlugs: [],
    synonyms: [],
    tones: docData.tones,
    contexts: docData.contexts,
    categories: docData.categories,
    isCommunity: true,
  };
}

export async function fetchPublishedWords(): Promise<CloudPublishedWord[]> {
  try {
    const q = query(collection(db, 'publishedWords'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPublishedDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || b.createdAtMs - a.createdAtMs);
  } catch (err) {
    console.warn('Unable to load community published words:', err);
    return [];
  }
}

export function subscribePublishedWords(
  onData: (words: CloudPublishedWord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'publishedWords'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapPublishedDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'publishedWords');
    }
  );
}

export function subscribeMySubmissions(
  authorUid: string,
  onData: (subs: CloudSubmission[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'submissions'),
    where('authorUid', '==', authorUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapSubmissionDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'submissions');
    }
  );
}

export function subscribeMyReports(
  reporterUid: string,
  onData: (reps: CloudReport[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reports'),
    where('reporterUid', '==', reporterUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'reports');
    }
  );
}

export function subscribeAllSubmissions(
  onData: (subs: CloudSubmission[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'submissions'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapSubmissionDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'submissions');
    }
  );
}

export function subscribeAllReports(
  onData: (reps: CloudReport[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'reports'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'reports');
    }
  );
}

export function subscribeAdmins(
  onData: (admins: AdminRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'admins'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            uid: String(data.uid || d.id),
            label: String(data.label || 'Admin'),
            addedByUid: String(data.addedByUid || ''),
            createdAtMs: toMs(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'admins');
    }
  );
}

export async function createSubmission(input: CreateSubmissionInput): Promise<string> {
  try {
    const payload: Record<string, unknown> = {
      authorUid: input.authorUid,
      submittedBy: clampString(input.submittedBy || 'Community contributor', LIMITS.labelMax),
      term: clampString(input.term, LIMITS.termMax),
      ipa: clampString(input.ipa, LIMITS.ipaMax),
      partOfSpeech: input.partOfSpeech,
      definition: clampString(input.definition, LIMITS.definitionMax),
      simpleExplanation: clampString(input.simpleExplanation || input.definition, LIMITS.explanationMax),
      exampleSentence: clampString(input.exampleSentence, LIMITS.exampleMax),
      origin: clampString(input.origin, LIMITS.originMax),
      originStatus: input.originStatus,
      country: clampString(input.country, LIMITS.countryMax),
      categories: normalizeList(input.categories, 'internet'),
      tones: normalizeList(input.tones, 'casual'),
      contexts: normalizeList(input.contexts, 'Everyday conversation'),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const nativeTrim = input.nativeScript?.trim();
    if (nativeTrim) {
      payload.nativeScript = clampString(nativeTrim, LIMITS.nativeScriptMax);
    }
    const ref = await addDoc(collection(db, 'submissions'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'submissions');
  }
}

export async function createReport(input: CreateReportInput): Promise<string> {
  try {
    const payload: Record<string, unknown> = {
      reporterUid: input.reporterUid,
      reportedBy: clampString(input.reportedBy || 'Reader', LIMITS.labelMax),
      entrySlug: sanitizeId(input.entrySlug, LIMITS.slugMax),
      entryTerm: clampString(input.entryTerm, LIMITS.termMax),
      reason: input.reason,
      details: clampString(input.details, LIMITS.detailsMax),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const corrTrim = input.suggestedCorrection?.trim();
    if (corrTrim) {
      payload.suggestedCorrection = clampString(corrTrim, LIMITS.correctionMax);
    }
    const ref = await addDoc(collection(db, 'reports'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'reports');
  }
}

export async function approveSubmissionAtomic(
  submission: CloudSubmission,
  options: ApproveSubmissionOptions
): Promise<string> {
  const cleanSlug = sanitizeId(options.slug || submission.term, LIMITS.slugMax);
  const ipaVal = clampString(options.ipa || submission.ipa || `/${submission.term.toLowerCase()}/`, LIMITS.ipaMax);
  const regionVal = clampString(options.region || submission.country || 'Global', LIMITS.regionMax);
  const scoreVal = Math.max(1, Math.min(100, Math.round(options.popularityScore || 68)));
  const firstUsedVal = clampString(options.firstUsed || 'Community contributed', 80);

  const publishedPayload: Record<string, unknown> = {
    slug: cleanSlug,
    term: clampString(submission.term, LIMITS.termMax),
    ipa: ipaVal.length >= 1 ? ipaVal : 'IPA pending',
    partOfSpeech: submission.partOfSpeech,
    definition: clampString(submission.definition, LIMITS.definitionMax),
    simpleExplanation: clampString(submission.simpleExplanation || submission.definition, LIMITS.explanationMax),
    exampleSentence: clampString(submission.exampleSentence, LIMITS.exampleMax),
    origin: clampString(submission.origin, LIMITS.originMax),
    originStatus: submission.originStatus,
    country: clampString(submission.country, LIMITS.countryMax),
    region: regionVal.length >= 2 ? regionVal : 'Global',
    popularity: options.popularity,
    popularityScore: scoreVal,
    firstUsed: firstUsedVal.length >= 1 ? firstUsedVal : 'Community contributed',
    addedAt: msToIsoDate(Date.now()),
    categories: normalizeList(submission.categories, 'internet'),
    tones: normalizeList(submission.tones, 'casual'),
    contexts: normalizeList(submission.contexts, 'Everyday conversation'),
    approvedFromId: submission.id,
    approvedByUid: options.adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (submission.nativeScript?.trim()) {
    publishedPayload.nativeScript = clampString(submission.nativeScript, LIMITS.nativeScriptMax);
  }
  const noteTrim = options.originNote?.trim();
  if (noteTrim) {
    publishedPayload.originNote = clampString(noteTrim, LIMITS.originNoteMax);
  }

  const subUpdate: Record<string, unknown> = {
    status: 'approved',
    publishedSlug: cleanSlug,
    updatedAt: serverTimestamp(),
  };
  const modNoteTrim = options.moderationNote?.trim();
  if (modNoteTrim) {
    subUpdate.moderationNote = clampString(modNoteTrim, LIMITS.moderationNoteMax);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'publishedWords', cleanSlug), publishedPayload);
    batch.update(doc(db, 'submissions', submission.id), subUpdate);
    await batch.commit();
    return cleanSlug;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `submissions/${submission.id} -> publishedWords/${cleanSlug}`);
  }
}

export async function rejectSubmission(
  submissionId: string,
  moderationNote?: string
): Promise<void> {
  const patch: Record<string, unknown> = {
    status: 'rejected',
    updatedAt: serverTimestamp(),
  };
  const trimmed = moderationNote?.trim();
  if (trimmed) {
    patch.moderationNote = clampString(trimmed, LIMITS.moderationNoteMax);
  }
  try {
    await updateDoc(doc(db, 'submissions', submissionId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
  }
}

export async function deleteSubmission(submissionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'submissions', submissionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `submissions/${submissionId}`);
  }
}

export async function resolveReport(
  reportId: string,
  status: 'resolved' | 'dismissed',
  moderationNote?: string
): Promise<void> {
  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  const trimmed = moderationNote?.trim();
  if (trimmed) {
    patch.moderationNote = clampString(trimmed, LIMITS.moderationNoteMax);
  }
  try {
    await updateDoc(doc(db, 'reports', reportId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function deleteReport(reportId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reports/${reportId}`);
  }
}

export async function updatePublishedWord(
  slug: string,
  patch: UpdatePublishedWordPatch
): Promise<void> {
  const payload: Record<string, unknown> = {
    term: clampString(patch.term, LIMITS.termMax),
    ipa: clampString(patch.ipa || 'IPA pending', LIMITS.ipaMax),
    partOfSpeech: patch.partOfSpeech,
    definition: clampString(patch.definition, LIMITS.definitionMax),
    simpleExplanation: clampString(patch.simpleExplanation || patch.definition, LIMITS.explanationMax),
    exampleSentence: clampString(patch.exampleSentence, LIMITS.exampleMax),
    origin: clampString(patch.origin, LIMITS.originMax),
    originStatus: patch.originStatus,
    country: clampString(patch.country, LIMITS.countryMax),
    region: clampString(patch.region || patch.country || 'Global', LIMITS.regionMax),
    popularity: patch.popularity,
    popularityScore: Math.max(1, Math.min(100, Math.round(patch.popularityScore))),
    firstUsed: clampString(patch.firstUsed || 'Community contributed', 80),
    categories: normalizeList(patch.categories, 'internet'),
    tones: normalizeList(patch.tones, 'casual'),
    contexts: normalizeList(patch.contexts, 'Everyday conversation'),
    updatedAt: serverTimestamp(),
  };
  if (patch.nativeScript?.trim()) {
    payload.nativeScript = clampString(patch.nativeScript, LIMITS.nativeScriptMax);
  }
  if (patch.originNote?.trim()) {
    payload.originNote = clampString(patch.originNote, LIMITS.originNoteMax);
  }

  try {
    await updateDoc(doc(db, 'publishedWords', slug), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `publishedWords/${slug}`);
  }
}

export async function deletePublishedWord(slug: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'publishedWords', slug));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `publishedWords/${slug}`);
  }
}

export async function addAdminRecord(
  uid: string,
  label: string,
  addedByUid: string
): Promise<void> {
  const cleanUid = uid.trim();
  if (!ID_PATTERN.test(cleanUid) || cleanUid.length > LIMITS.idMax) {
    throw new Error('Invalid Firebase UID format (letters, numbers, hyphens, and underscores only).');
  }
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      label: clampString(label || 'Moderator', LIMITS.labelMax),
      addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function removeAdminRecord(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
  }
}
