import { Router } from 'express';
import { courseInput, id } from '../validation.js';
export function courseRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json(await db.all('SELECT * FROM courses ORDER BY code, id')));
  router.post('/', async (req, res) => {
    const { code, title } = courseInput(req.body);
    const result = await db.run('INSERT INTO courses(code,title) VALUES (?,?)', [code, title]);
    res.location(`/api/courses/${result.id}`).status(201).json(await db.get('SELECT * FROM courses WHERE id=?', [result.id]));
  });
  router.put('/:id', async (req, res) => {
    const key = id(req.params.id), { code, title } = courseInput(req.body);
    const result = await db.run('UPDATE courses SET code=?,title=? WHERE id=?', [code, title, key]);
    if (!result.changes) return res.status(404).json({ error: 'Course not found.' });
    res.json(await db.get('SELECT * FROM courses WHERE id=?', [key]));
  });
  router.delete('/:id', async (req, res) => {
    const key = id(req.params.id);
    if (!await db.get('SELECT id FROM courses WHERE id=?', [key])) return res.status(404).json({ error: 'Course not found.' });
    if (await db.get('SELECT id FROM tasks WHERE courseId=? LIMIT 1', [key])) return res.status(409).json({ error: 'This course has tasks. Delete or move its tasks first.' });
    await db.run('DELETE FROM courses WHERE id=?', [key]);
    res.json({ deleted: true });
  });
  return router;
}
