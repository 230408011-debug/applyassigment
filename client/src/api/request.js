import { readSession } from './session.js';
const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
let token = readSession()?.token || '';
let unauthorizedHandler = null;
export function setToken(value) { token = value || ''; }
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => { if (unauthorizedHandler === handler) unauthorizedHandler = null; };
}
export async function request(path, { body, ...options } = {}) {
  const sentToken = token;
  const headers = { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}) };
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    if (response.status === 401 && sentToken && sentToken === token) unauthorizedHandler?.();
    const details = Array.isArray(data?.details) ? data.details : [];
    const error = new Error([data?.error || `Request failed with status ${response.status}`, ...details].join('\n'));
    error.status = response.status; error.details = details; throw error;
  }
  const data = response.status === 204 ? null : await response.json();
  return { data, headers: response.headers };
}
export async function jsonRequest(path, options) { return (await request(path, options)).data; }
