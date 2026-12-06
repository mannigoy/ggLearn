import { pct } from './mastery.js';

/** The four platform totals as `{ label, value }` tiles. */
export const statTiles = (stats) => [
  { label: 'Students', value: String(stats.students) },
  { label: 'Lessons completed', value: String(stats.lessonsCompleted) },
  { label: 'Quiz attempts', value: String(stats.attempts) },
  { label: 'Quiz accuracy', value: pct(stats.accuracy) }
];
