import { openDatabase } from './db.js';
const db = await openDatabase();
try {
  const count = await db.get('SELECT COUNT(*) AS total FROM courses');
  if (count.total) { console.log('Seed skipped: courses already exist. Your data was kept.'); }
  else {
    await db.run('BEGIN');
    try {
      const web = await db.run('INSERT INTO courses(code,title) VALUES (?,?)', ['CMP309', 'Web Programming']);
      const os = await db.run('INSERT INTO courses(code,title) VALUES (?,?)', ['CMP301', 'Operating Systems']);
      for (const t of [[web.id, 'Review project requirements', '2026-11-23', 'High', 1], [web.id, 'Build task forms', '2026-12-07', 'High', 0], [os.id, 'Review IPC notes', '2026-12-08', 'Normal', 0]]) {
        await db.run('INSERT INTO tasks(courseId,title,dueDate,priority,completed) VALUES (?,?,?,?,?)', t);
      }
      await db.run('COMMIT'); console.log('Added two demo courses and three demo tasks.');
    } catch (error) { await db.run('ROLLBACK'); throw error; }
  }
} finally { await db.close(); }
