import { useRef, useState } from 'react';

/**
 * Checklist ticks for one experiment. Starts from `initial` (saved step indexes) and, when `onSave`
 * is given, saves the full sorted list after every change. Saves go one at a time and only the
 * newest waiting list is sent, so the server never ends on an older list. A failed save goes back to
 * the list the server last confirmed, drops anything still waiting, and sets `error`.
 * Indexes past the last step (the teacher removed steps) are ignored.
 */
export function useTicks(experimentId, stepCount, initial = [], onSave) {
  const [list, setList] = useState(() => [...new Set(initial)]);
  const [error, setError] = useState('');
  const confirmed = useRef(list);
  const waiting = useRef(null);
  const sending = useRef(false);
  const valid = list.filter((i) => i >= 0 && i < stepCount);
  const ticked = new Set(valid);

  const flush = async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (waiting.current) {
        const next = waiting.current;
        waiting.current = null;
        try {
          await onSave(experimentId, next);
          confirmed.current = next;
        } catch (err) {
          waiting.current = null;
          setList(confirmed.current);
          setError(err?.message || 'Something went wrong. Please try again.');
          return;
        }
      }
    } finally {
      sending.current = false;
    }
  };

  const toggle = (index) => {
    const next = new Set(valid);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    const sorted = [...next].sort((a, b) => a - b);
    setList(sorted);
    setError('');
    if (!onSave) return;
    waiting.current = sorted;
    flush();
  };

  return { ticked, toggle, error };
}
