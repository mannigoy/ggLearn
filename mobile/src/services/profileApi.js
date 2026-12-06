import { apiFetch } from '../lib/api.js';

export const getMe = () => apiFetch('/me');
export const registerMe = (body) => apiFetch('/me', { method: 'POST', body });
export const renameMe = (body) => apiFetch('/me', { method: 'PATCH', body });
/** Students only: K or 1 to 6. */
export const setMyGrade = (gradeLevel) => apiFetch('/me/grade', { method: 'PUT', body: { gradeLevel } });
