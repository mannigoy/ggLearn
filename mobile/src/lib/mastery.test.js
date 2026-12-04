import { tokens } from '../theme/tokens';
import { LEVEL_LABELS, bestOf, levelColor } from './mastery.js';

describe('LEVEL_LABELS', () => {
  it('names all four levels', () => {
    expect(LEVEL_LABELS).toEqual({
      not_started: 'Not started',
      learning: 'Learning',
      getting_there: 'Getting there',
      mastered: 'Mastered',
    });
  });
});

describe('levelColor', () => {
  it('maps each level to a theme colour', () => {
    expect(levelColor('mastered')).toBe(tokens.colors.mint);
    expect(levelColor('getting_there')).toBe(tokens.colors.sun);
    expect(levelColor('learning')).toBe(tokens.colors.coral);
    expect(levelColor('not_started')).toBe(tokens.colors.muted);
  });

  it('treats an unknown level as not started', () => {
    expect(levelColor('weird')).toBe(tokens.colors.muted);
  });
});

describe('bestOf', () => {
  it('is null with no attempts', () => {
    expect(bestOf([])).toBeNull();
    expect(bestOf(undefined)).toBeNull();
  });

  it('compares by ratio, not raw score', () => {
    expect(bestOf([{ score: 3, total: 4 }, { score: 2, total: 2 }])).toEqual({ score: 2, total: 2 });
  });

  it('skips attempts with no total', () => {
    expect(bestOf([{ score: 1, total: 0 }, { score: 1, total: 3 }])).toEqual({ score: 1, total: 3 });
  });
});
