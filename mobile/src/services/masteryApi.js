import { apiFetch } from '../lib/api.js';

export const myMastery = () => apiFetch('/me/mastery');
export const courseMastery = (courseId) => apiFetch(`/courses/${encodeURIComponent(courseId)}/mastery`);
