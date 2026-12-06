import { apiFetch } from './api.js';

/** Staff only: each enrolled student's per-topic mastery from this course's quizzes. */
export const courseMastery = (courseId) => apiFetch(`/courses/${encodeURIComponent(courseId)}/mastery`);
