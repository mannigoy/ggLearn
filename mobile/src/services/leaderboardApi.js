import { apiFetch } from '../lib/api.js';

/** `{ grade: '3' }` or `{ topic: 'life' }`. */
export const getLeaderboard = ({ grade, topic }) =>
  apiFetch(grade ? `/leaderboard?grade=${encodeURIComponent(grade)}` : `/leaderboard?topic=${encodeURIComponent(topic)}`);
