import { Router } from 'express';
import Book from '../models/Book.js';
import Author from '../models/Author.js';
import { fields, objectId } from '../lib/input.js';
import { badRequest } from '../lib/errors.js';
import { bookQuery } from '../lib/query.js';

const router = Router();
const writable = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];
async function validateAuthor(book) {
  await book.validate();
  if (!await Author.exists({ _id: book.author })) throw badRequest('author must be the id of an existing author');
}
router.get('/', async (req, res) => {
  const { filter, sort, limit, skip } = bookQuery(req.originalUrl);
  const [books, total] = await Promise.all([
    Book.find(filter).sort(sort).skip(skip).limit(limit).populate('author', 'name').exec(),
    Book.countDocuments(filter).exec()
  ]);
  res.set('X-Total-Count', String(total)).json(books);
});
router.get('/:id', async (req, res) => {
  const book = await Book.findById(objectId(req.params.id)).populate('author', 'name');
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});
router.post('/', async (req, res) => {
  const book = new Book(fields(req.body, writable));
  await validateAuthor(book);
  await book.save();
  await book.populate('author', 'name');
  res.location(`/api/books/${book.id}`).status(201).json(book);
});
router.put('/:id', async (req, res) => {
  const id = objectId(req.params.id);
  const input = fields(req.body, writable);
  const book = await Book.findById(id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  // A fresh schema document applies defaults to omitted optional fields.
  const replacement = new Book(input);
  await validateAuthor(replacement);
  for (const key of writable) book.set(key, replacement.get(key));
  await book.save();
  await book.populate('author', 'name');
  res.json(book);
});
router.patch('/:id', async (req, res) => {
  const changes = fields(req.body, writable);
  const book = await Book.findById(objectId(req.params.id));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  book.set(changes);
  await validateAuthor(book);
  await book.save();
  await book.populate('author', 'name');
  res.json(book);
});
router.delete('/:id', async (req, res) => {
  const book = await Book.findById(objectId(req.params.id));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  await book.deleteOne();
  res.status(204).end();
});
export default router;
