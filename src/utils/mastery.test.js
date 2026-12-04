import { describe, expect, it } from 'vitest';
import { LEVEL_LABELS, levelClass, masteryByStudent } from './mastery.js';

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

describe('masteryByStudent', () => {
  it('indexes topics by student uid', () => {
    const rows = [{ studentUid: 's1', studentName: 'Ana', topics: [{ topic: 'life', level: 'mastered' }] }];
    expect(masteryByStudent(rows)).toEqual({ s1: [{ topic: 'life', level: 'mastered' }] });
  });

  it('is empty when mastery has not loaded', () => {
    expect(masteryByStudent(null)).toEqual({});
  });
});
