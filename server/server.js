import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import Book from './models/Book.js';
import Author from './models/Author.js';
import User from './models/User.js';
import { fields } from './lib/input.js';
import { bookQuery } from './lib/query.js';
import { badRequest, translateDatabaseError } from './lib/errors.js';
import { credentials, validatePassword } from './passwords.js';
import { authConfig } from './auth-config.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { requestLogger } from './middleware/requestLogger.js';
import { validateId } from './middleware/validateId.js';
const dummyHashPromise = bcrypt.hash(randomBytes(32).toString('hex'), 12);
const writable = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];
async function validateAuthor(book) {
  await book.validate();
  if (!await Author.exists({ _id: book.author })) throw badRequest('author must be the id of an existing author');
}
const missingBook = (res) => res.status(404).json({ error: 'Book not found' });
const missingAuthor = (res) => res.status(404).json({ error: 'Author not found' });
export function createApp({ logRequests = true } = {}) {
  const app = express();
  if (logRequests) app.use(requestLogger);
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', exposedHeaders: ['X-Total-Count', 'Location', 'WWW-Authenticate'] }));
  app.use(express.json());

  app.post('/api/auth/register', async (req, res) => {
    const { email, password } = credentials(req.body); validatePassword(password);
    // No request field can select a role, id or passwordHash.
    const user = new User({ email, passwordHash: await bcrypt.hash(password, 12), role: 'user' });
    await user.save();
    res.status(201).json(user);
  });
  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = credentials(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    const matches = await bcrypt.compare(password, user?.passwordHash || await dummyHashPromise);
    if (!user || !matches || Buffer.byteLength(password, 'utf8') > 72) return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Invalid email or password' });
    const config = authConfig();
    const token = jwt.sign({ sub: user.id, role: user.role }, config.secret, { algorithm: 'HS256', expiresIn: config.expiresIn });
    res.json({ token, user });
  });
  // Prefix protection also covers future routes registered below these lines.
  app.use(['/api/me', '/api/books', '/api/stats', '/api/authors'], requireAuth);
  app.get('/api/me', (req, res) => res.json(req.user));

  app.get('/api/authors', async (req, res) => res.json(await Author.find().sort({ name: 1, _id: 1 })));
  app.get('/api/authors/:id', validateId, async (req, res) => {
    const author = await Author.findById(req.params.id);
    if (!author) return missingAuthor(res);
    res.json(author);
  });
  app.post('/api/authors', async (req, res) => {
    const author = new Author(fields(req.body, ['name', 'born'])); await author.save();
    res.location(`/api/authors/${author.id}`).status(201).json(author);
  });
  app.patch('/api/authors/:id', validateId, requireRole('admin'), async (req, res) => {
    const changes = fields(req.body, ['name', 'born']); const author = await Author.findById(req.params.id);
    if (!author) return missingAuthor(res);
    author.set(changes); await author.save(); res.json(author);
  });
  app.delete('/api/authors/:id', validateId, requireRole('admin'), async (req, res) => {
    const author = await Author.findById(req.params.id); if (!author) return missingAuthor(res);
    // Shared authors can be referenced by any user, not only the administrator.
    if (await Book.exists({ author: author._id })) return res.status(409).json({ error: 'This author still has books. Delete or reassign them first.' });
    await author.deleteOne(); res.status(204).end();
  });

  app.get('/api/books', async (req, res) => {
    const { filter, sort, limit, skip } = bookQuery(req.originalUrl);
    const own = { ...filter, owner: req.user._id };
    const [books, total] = await Promise.all([
      Book.find(own).sort(sort).skip(skip).limit(limit).populate('author', 'name').exec(),
      Book.countDocuments(own).exec()
    ]);
    res.set('X-Total-Count', String(total)).json(books);
  });
  app.get('/api/books/:id', validateId, async (req, res) => {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id }).populate('author', 'name');
    if (!book) return missingBook(res); res.json(book);
  });
  app.post('/api/books', async (req, res) => {
    const book = new Book({ ...fields(req.body, writable), owner: req.user._id });
    await validateAuthor(book); await book.save(); await book.populate('author', 'name');
    res.location(`/api/books/${book.id}`).status(201).json(book);
  });
  app.put('/api/books/:id', validateId, async (req, res) => {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) return missingBook(res);
    const replacement = new Book({ ...fields(req.body, writable), owner: req.user._id }); await validateAuthor(replacement);
    for (const key of writable) book.set(key, replacement.get(key));
    await book.save(); await book.populate('author', 'name'); res.json(book);
  });
  app.patch('/api/books/:id', validateId, async (req, res) => {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) return missingBook(res);
    book.set(fields(req.body, writable)); await validateAuthor(book); await book.save(); await book.populate('author', 'name'); res.json(book);
  });
  app.delete('/api/books/:id', validateId, async (req, res) => {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id }); if (!book) return missingBook(res);
    await book.deleteOne(); res.status(204).end();
  });
  app.get('/api/stats', async (req, res) => {
    const match = { $match: { owner: req.user._id } };
    const [summary, groups] = await Promise.all([
      Book.aggregate([match, { $group: { _id: null, total: { $sum: 1 }, read: { $sum: { $cond: ['$read', 1, 0] } }, averageRating: { $avg: '$rating' } } }]),
      Book.aggregate([match, { $group: { _id: '$genre', count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
    ]);
    const totals = summary[0] || { total: 0, read: 0, averageRating: null };
    res.json({ total: totals.total, read: totals.read, unread: totals.total - totals.read, averageRating: totals.averageRating, byGenre: Object.fromEntries(groups.map((item) => [item._id, item.count])) });
  });
  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
    if (error.status === 413) return res.status(413).json({ error: 'JSON body is too large' });
    const translated = translateDatabaseError(error); if (translated) return res.status(translated.status).json(translated.body);
    // Do not dump database documents, hashes, tokens or request bodies.
    console.error('Unhandled server error:', error.name || 'Error');
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
