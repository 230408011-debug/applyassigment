import express from 'express';
import cors from 'cors';
import Book from './models/Book.js';
import authors from './routes/authors.js';
import books from './routes/books.js';
import { translateDatabaseError } from './lib/errors.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', exposedHeaders: ['X-Total-Count', 'Location'] }));
  app.use(express.json());
  app.use('/api/authors', authors);
  app.use('/api/books', books);
  app.get('/api/stats', async (req, res) => {
    const [summary, groups] = await Promise.all([
      Book.aggregate([{ $group: { _id: null, total: { $sum: 1 }, read: { $sum: { $cond: ['$read', 1, 0] } }, averageRating: { $avg: '$rating' } } }]),
      Book.aggregate([{ $group: { _id: '$genre', count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
    ]);
    const totals = summary[0] || { total: 0, read: 0, averageRating: null };
    res.json({ total: totals.total, read: totals.read, unread: totals.total - totals.read, averageRating: totals.averageRating, byGenre: Object.fromEntries(groups.map((item) => [item._id, item.count])) });
  });
  // Retained from Assignment 9 to demonstrate the generic async error response.
  app.get('/api/crash', async () => { throw new Error('Deliberate lab error'); });
  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
    if (error.status === 413) return res.status(413).json({ error: 'JSON body is too large' });
    const translated = translateDatabaseError(error);
    if (translated) return res.status(translated.status).json(translated.body);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
