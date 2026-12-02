import sqlite3 from 'sqlite3';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const serverDir = fileURLToPath(new URL('.', import.meta.url));

export async function openDatabase(filename = process.env.DB_FILE || './data/studytrack.sqlite') {
  const path = filename === ':memory:' ? filename : resolve(serverDir, filename);
  if (path !== ':memory:') await mkdir(dirname(path), { recursive: true });
  const connection = await new Promise((resolve, reject) => {
    const db = new sqlite3.Database(path, (error) => error ? reject(error) : resolve(db));
  });
  const db = {
    run(sql, args = []) { return new Promise((resolve, reject) => connection.run(sql, args, function (error) { error ? reject(error) : resolve({ id: this.lastID, changes: this.changes }); })); },
    get(sql, args = []) { return new Promise((resolve, reject) => connection.get(sql, args, (error, row) => error ? reject(error) : resolve(row))); },
    all(sql, args = []) { return new Promise((resolve, reject) => connection.all(sql, args, (error, rows) => error ? reject(error) : resolve(rows))); },
    close() { return new Promise((resolve, reject) => connection.close((error) => error ? reject(error) : resolve())); }
  };
  try {
    await db.run('PRAGMA foreign_keys = ON');
    await db.run('PRAGMA busy_timeout = 3000');
    await db.run(`CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL COLLATE NOCASE UNIQUE, title TEXT NOT NULL
    )`);
    await db.run(`CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY, courseId INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
      title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', dueDate TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Low','Normal','High')),
      completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0,1))
    )`);
    await db.run('CREATE INDEX IF NOT EXISTS tasks_course ON tasks(courseId)');
    return db;
  } catch (error) { await db.close(); throw error; }
}
