import { TOPICS } from '../constants/index.js';

export const LEVEL_LABELS = {
  not_started: 'Not started',
  learning: 'Learning',
  getting_there: 'Getting there',
  mastered: 'Mastered'
};

/** CSS class for a mastery level; unknown levels look like not started. */
export const levelClass = (level) => `mastery-${LEVEL_LABELS[level] ? level : 'not_started'}`;

/** `{ studentUid: row }`, so a roster row can find its dashboard numbers. */
export const rowsByStudent = (rows) => Object.fromEntries((rows ?? []).map((r) => [r.studentUid, r]));

/** A whole-number percent, or a dash when the student has no attempts of that kind. */
export const pct = (n) => (n == null ? '–' : `${n}%`);

/** "Needs help: Earth Science, Physical Science", or '' when nothing needs help. */
export const needsHelpText = (topics) =>
  topics?.length ? `Needs help: ${topics.map((t) => TOPICS[t] || t).join(', ')}` : '';
