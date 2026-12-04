export const LEVEL_LABELS = {
  not_started: 'Not started',
  learning: 'Learning',
  getting_there: 'Getting there',
  mastered: 'Mastered'
};

/** CSS class for a mastery level; unknown levels look like not started. */
export const levelClass = (level) => `mastery-${LEVEL_LABELS[level] ? level : 'not_started'}`;

/** `{ studentUid: topics[] }` from the course mastery response, so roster rows can look theirs up. */
export const masteryByStudent = (rows) =>
  Object.fromEntries((rows ?? []).map((r) => [r.studentUid, r.topics]));
