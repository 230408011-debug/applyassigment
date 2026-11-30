import { Router } from 'express';
import Author from '../models/Author.js';
import Book from '../models/Book.js';
import { fields, objectId } from '../lib/input.js';

const router = Router();
router.get('/', async (req, res) => {
  res.json(await Author.find().sort({ name: 1, _id: 1 }));
});
router.get('/:id', async (req, res) => {
  const author = await Author.findById(objectId(req.params.id));
  if (!author) return res.status(404).json({ error: 'Author not found' });
  res.json(author);
});
router.post('/', async (req, res) => {
  const author = new Author(fields(req.body, ['name', 'born']));
  await author.save();
  res.location(`/api/authors/${author.id}`).status(201).json(author);
});
router.patch('/:id', async (req, res) => {
  const changes = fields(req.body, ['name', 'born']);
  const author = await Author.findById(objectId(req.params.id));
  if (!author) return res.status(404).json({ error: 'Author not found' });
  author.set(changes);
  await author.save();
  res.json(author);
});
router.delete('/:id', async (req, res) => {
  const author = await Author.findById(objectId(req.params.id));
  if (!author) return res.status(404).json({ error: 'Author not found' });
  if (await Book.exists({ author: author._id })) return res.status(409).json({ error: 'This author still has books. Delete or reassign them first.' });
  await author.deleteOne();
  res.status(204).end();
});
export default router;
