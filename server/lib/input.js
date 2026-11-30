import mongoose from 'mongoose';
import { badRequest } from './errors.js';

export function objectId(value) {
  if (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value)) throw badRequest('Invalid ObjectId');
  return value;
}

export function bodyObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Send a JSON object');
  return body;
}

// Field selection leaves all value rules to the schemas and ignores client ids.
export function fields(body, allowed) {
  bodyObject(body);
  return Object.fromEntries(allowed.filter((key) => Object.hasOwn(body, key)).map((key) => [key, body[key]]));
}
