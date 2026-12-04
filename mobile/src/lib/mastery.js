import { tokens } from '../theme/tokens';

export const LEVEL_LABELS = {
  not_started: 'Not started',
  learning: 'Learning',
  getting_there: 'Getting there',
  mastered: 'Mastered',
};

const LEVEL_COLORS = {
  mastered: tokens.colors.mint,
  getting_there: tokens.colors.sun,
  learning: tokens.colors.coral,
};

export const levelColor = (level) => LEVEL_COLORS[level] || tokens.colors.muted;

/** The best attempt by score/total, as { score, total }, or null when there is none. */
export function bestOf(attempts) {
  let best = null;
  for (const a of attempts || []) {
    if (!(a.total > 0)) continue;
    if (!best || a.score * best.total > best.score * a.total) best = { score: a.score, total: a.total };
  }
  return best;
}
