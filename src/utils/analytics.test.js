import { describe, expect, it } from 'vitest';
import { statTiles } from './analytics.js';

describe('statTiles', () => {
  it('turns the totals into labelled tiles', () => {
    expect(statTiles({ students: 12, lessonsCompleted: 40, attempts: 75, accuracy: 68 })).toEqual([
      { label: 'Students', value: '12' },
      { label: 'Lessons completed', value: '40' },
      { label: 'Quiz attempts', value: '75' },
      { label: 'Quiz accuracy', value: '68%' }
    ]);
  });

  it('shows a dash for accuracy before anyone has taken a quiz', () => {
    expect(statTiles({ students: 0, lessonsCompleted: 0, attempts: 0, accuracy: null })[3].value).toBe('–');
  });
});
