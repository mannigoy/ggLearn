import { apiFetch } from './api.js';

/** Admins only: platform-wide science stats. */
export const getAnalytics = () => apiFetch('/admin/analytics');
