import { jsonRequest } from './request.js';
export const listAuthors = (signal) => jsonRequest('/api/authors', { signal });
export const addAuthor = (author) => jsonRequest('/api/authors', { method: 'POST', body: author });
export const removeAuthor = (id) => jsonRequest(`/api/authors/${id}`, { method: 'DELETE' });
export const patchAuthor = (id, changes) => jsonRequest(`/api/authors/${id}`, { method: 'PATCH', body: changes });
