import { apiFetch } from '../lib/api.js';

export const listQuizzes = (lessonId) => apiFetch(`/lessons/${encodeURIComponent(lessonId)}/quizzes`);
export const getQuiz = (id) => apiFetch(`/quizzes/${encodeURIComponent(id)}`);
export const createQuiz = (lessonId, body) =>
  apiFetch(`/lessons/${encodeURIComponent(lessonId)}/quizzes`, { method: 'POST', body });
export const updateQuiz = (id, body) => apiFetch(`/quizzes/${encodeURIComponent(id)}`, { method: 'PUT', body });
export const deleteQuiz = (id) => apiFetch(`/quizzes/${encodeURIComponent(id)}`, { method: 'DELETE' });
/** The GG Learn (system-made) quizzes, one per topic. */
export const listSystemQuizzes = () => apiFetch('/system-quizzes');
