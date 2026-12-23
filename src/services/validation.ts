/**
 * Shared validation bounds synchronized verbatim with firebase-blueprint.json
 * and firestore.rules.
 */
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  idMax: 128,
  slugMax: 100,
  labelMax: 80,
  termMax: 80,
  nativeScriptMax: 80,
  ipaMax: 80,
  definitionMin: 3,
  definitionMax: 600,
  explanationMin: 3,
  explanationMax: 600,
  exampleMin: 3,
  exampleMax: 400,
  originMax: 800,
  originNoteMax: 400,
  countryMin: 2,
  countryMax: 80,
  regionMin: 2,
  regionMax: 80,
  detailsMin: 3,
  detailsMax: 800,
  correctionMax: 600,
  moderationNoteMax: 400,
  listMax: 5,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sommakara684@gmail.com';
