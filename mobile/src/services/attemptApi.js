import { apiFetch } from '../lib/api.js';

/** Sends a student's answers ({ questionId: choice }); the server marks them. */
export const submitAttempt = (quizId, answers) =>
  apiFetch(`/quizzes/${encodeURIComponent(quizId)}/attempts`, { method: 'POST', body: { answers } });
export const myAttempts = (quizId) => apiFetch(`/quizzes/${encodeURIComponent(quizId)}/attempts/me`);
