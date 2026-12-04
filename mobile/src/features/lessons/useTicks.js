import { useState } from 'react';

/**
 * Checklist ticks for one experiment. Starts from `initial` (saved step indexes) and, when `onSave`
 * is given, saves the full sorted list after every change. A failed save puts the tick back and
 * sets `error`. Indexes past the last step (the teacher removed steps) are ignored.
 */
export function useTicks(experimentId, stepCount, initial = [], onSave) {
  const [list, setList] = useState(() => [...new Set(initial)]);
  const [error, setError] = useState('');
  const valid = list.filter((i) => i >= 0 && i < stepCount);
  const ticked = new Set(valid);

  const toggle = (index) => {
    const before = list;
    const next = new Set(valid);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    const sorted = [...next].sort((a, b) => a - b);
    setList(sorted);
    setError('');
    if (!onSave) return;
    Promise.resolve()
      .then(() => onSave(experimentId, sorted))
      .catch((err) => {
        setList(before);
        setError(err?.message || 'Something went wrong. Please try again.');
      });
  };

  return { ticked, toggle, error };
}
