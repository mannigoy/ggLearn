import { describe, expect, it } from 'vitest';
import { LEVEL_LABELS, levelClass } from './mastery.js';

describe('LEVEL_LABELS', () => {
  it('names all four levels', () => {
    expect(LEVEL_LABELS).toEqual({
      not_started: 'Not started',
      learning: 'Learning',
      getting_there: 'Getting there',
      mastered: 'Mastered'
    });
  });
});

describe('levelClass', () => {
  it('builds a class per level', () => {
    expect(levelClass('getting_there')).toBe('mastery-getting_there');
    expect(levelClass('mastered')).toBe('mastery-mastered');
  });

  it('treats an unknown level as not started', () => {
    expect(levelClass('weird')).toBe('mastery-not_started');
    expect(levelClass(undefined)).toBe('mastery-not_started');
  });
});

describe('dashboard helpers', () => {
  it('formats a percent, or a dash with no attempts', async () => {
    const { pct } = await import('./mastery.js');
    expect(pct(64)).toBe('64%');
    expect(pct(0)).toBe('0%');
    expect(pct(null)).toBe('–');
  });

  it('indexes whole rows by student uid', async () => {
    const { rowsByStudent } = await import('./mastery.js');
    const row = { studentUid: 's1', lessonsCompleted: 2 };
    expect(rowsByStudent([row])).toEqual({ s1: row });
    expect(rowsByStudent(undefined)).toEqual({});
  });

  it('names the topics needing help', async () => {
    const { needsHelpText } = await import('./mastery.js');
    expect(needsHelpText(['earth', 'physical'])).toBe('Needs help: Earth Science, Physical Science');
    expect(needsHelpText([])).toBe('');
    expect(needsHelpText(undefined)).toBe('');
  });
});
