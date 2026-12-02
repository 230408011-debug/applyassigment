import { Router } from 'express';
import { taskInput, id, InputError } from '../validation.js';
const select = `SELECT tasks.*, courses.code AS courseCode, courses.title AS courseTitle
  FROM tasks JOIN courses ON courses.id=tasks.courseId`;
const json = (row) => row && ({ ...row, completed: Boolean(row.completed) });
export function taskRoutes(db) {
  const router = Router();
  router.get('/', async (req, res) => res.json((await db.all(select + ' ORDER BY dueDate, tasks.id')).map(json)));
  async function checkCourse(courseId) {
    if (!await db.get('SELECT id FROM courses WHERE id=?', [courseId])) throw new InputError({ courseId: 'Choose an existing course.' });
  }
  router.post('/', async (req, res) => {
    const t = taskInput(req.body); await checkCourse(t.courseId);
    const result = await db.run('INSERT INTO tasks(courseId,title,description,dueDate,priority,completed) VALUES (?,?,?,?,?,?)', [t.courseId, t.title, t.description, t.dueDate, t.priority, Number(t.completed)]);
    res.location(`/api/tasks/${result.id}`).status(201).json(json(await db.get(select + ' WHERE tasks.id=?', [result.id])));
  });
  router.put('/:id', async (req, res) => {
    const key = id(req.params.id), t = taskInput(req.body); await checkCourse(t.courseId);
    const result = await db.run('UPDATE tasks SET courseId=?,title=?,description=?,dueDate=?,priority=?,completed=? WHERE id=?', [t.courseId, t.title, t.description, t.dueDate, t.priority, Number(t.completed), key]);
    if (!result.changes) return res.status(404).json({ error: 'Task not found.' });
    res.json(json(await db.get(select + ' WHERE tasks.id=?', [key])));
  });
  router.delete('/:id', async (req, res) => {
    const result = await db.run('DELETE FROM tasks WHERE id=?', [id(req.params.id)]);
    if (!result.changes) return res.status(404).json({ error: 'Task not found.' });
    res.json({ deleted: true });
  });
  return router;
}
