import { genres } from '../models/Book.js';
import { badRequest } from './errors.js';
import { objectId } from './input.js';

export function bookQuery(originalUrl) {
  const params = new URL(originalUrl, 'http://localhost').searchParams;
  const allowed = ['genre', 'read', 'author', 'tag', 'q', 'sort', 'order', 'limit', 'page'];
  for (const key of params.keys()) {
    if (!allowed.includes(key)) throw badRequest(`Unknown query parameter: ${key}`);
    if (params.getAll(key).length !== 1) throw badRequest(`Repeated query parameter: ${key}`);
  }
  const filter = {};
  if (params.has('genre')) {
    if (!genres.includes(params.get('genre'))) throw badRequest('Invalid genre');
    filter.genre = params.get('genre');
  }
  if (params.has('read')) {
    if (!['true', 'false'].includes(params.get('read'))) throw badRequest('read must be true or false');
    filter.read = params.get('read') === 'true';
  }
  if (params.has('author')) filter.author = objectId(params.get('author'));
  if (params.has('tag')) {
    const tag = params.get('tag').trim().toLowerCase();
    if (!tag || tag.length > 20) throw badRequest('tag must contain 1 to 20 characters');
    filter.tags = tag;
  }
  if (params.has('q')) {
    const literal = params.get('q').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: literal, $options: 'i' };
  }
  const sort = params.get('sort') ?? 'createdAt';
  const order = params.get('order') ?? 'asc';
  if (!['title', 'year', 'rating', 'createdAt'].includes(sort)) throw badRequest('Invalid sort');
  if (!['asc', 'desc'].includes(order)) throw badRequest('Invalid order');
  function positiveInteger(name, fallback, maximum) {
    if (!params.has(name)) return fallback;
    const raw = params.get(name);
    const value = Number(raw);
    if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(value) || value > maximum) throw badRequest(`Invalid ${name}`);
    return value;
  }
  const limit = positiveInteger('limit', 10, 50);
  const page = positiveInteger('page', 1, Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger((page - 1) * limit)) throw badRequest('page is too large');
  return { filter, sort: { [sort]: order === 'asc' ? 1 : -1, _id: 1 }, limit, skip: (page - 1) * limit };
}
