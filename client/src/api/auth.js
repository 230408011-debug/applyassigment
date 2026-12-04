import { jsonRequest } from './request.js';
export const login = (credentials) => jsonRequest('/api/auth/login', { method: 'POST', body: credentials });
export const register = (credentials) => jsonRequest('/api/auth/register', { method: 'POST', body: credentials });
export const me = (signal) => jsonRequest('/api/me', { signal });
