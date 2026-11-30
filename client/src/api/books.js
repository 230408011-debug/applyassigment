import { request, jsonRequest } from './request.js';

export async function listBooks(filters, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== '') query.set(key, value);
  const { data, headers } = await request(`/api/books?${query}`, { signal });
  return { items: data, total: Number(headers.get('X-Total-Count') || 0) };
}
export const getStats = (signal) => jsonRequest('/api/stats', { signal });
export const addBook = (book) => jsonRequest('/api/books', { method: 'POST', body: book });
export const replaceBook = (id, book) => jsonRequest(`/api/books/${id}`, { method: 'PUT', body: book });
export const patchBook = (id, changes) => jsonRequest(`/api/books/${id}`, { method: 'PATCH', body: changes });
export const removeBook = (id) => jsonRequest(`/api/books/${id}`, { method: 'DELETE' });
