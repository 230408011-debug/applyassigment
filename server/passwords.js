import { badRequest } from './lib/errors.js';
export function credentials(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.email !== 'string' || typeof body.password !== 'string') throw badRequest('email and password must be strings');
  return { email: body.email.trim().toLowerCase(), password: body.password };
}
export function validatePassword(password) {
  if (typeof password !== 'string' || [...password].length < 8 || Buffer.byteLength(password, 'utf8') > 72) throw badRequest('password must have at least 8 characters and at most 72 UTF-8 bytes');
}
