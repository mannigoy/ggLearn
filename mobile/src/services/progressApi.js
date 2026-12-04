import { apiFetch } from '../lib/api.js';

const lesson = (id) => `/lessons/${encodeURIComponent(id)}`;

/** The signed-in student's ticks and completion for a lesson, plus the quizzes still to pass. */
export const myLessonProgress = (lessonId) => apiFetch(`${lesson(lessonId)}/progress/me`);
/** Replaces the ticked steps (indexes) of one experiment. */
export const saveTicks = (lessonId, experimentId, steps) =>
  apiFetch(`${lesson(lessonId)}/progress/me/ticks`, { method: 'PUT', body: { experimentId, steps } });
export const completeLesson = (lessonId) => apiFetch(`${lesson(lessonId)}/complete`, { method: 'POST' });
