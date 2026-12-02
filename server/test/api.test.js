import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openDatabase } from '../db.js';
import { createApp } from '../app.js';
let db, server, base;
beforeEach(async () => {
  db = await openDatabase(':memory:'); server = createApp(db).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve)); base = `http://127.0.0.1:${server.address().port}`;
});
afterEach(async () => { await new Promise((resolve) => server.close(resolve)); await db.close(); });
async function call(path, method = 'GET', body) {
  const response = await fetch(base + path, { method, ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  return { status: response.status, headers: response.headers, body: await response.json() };
}
async function course(code = 'CMP309') { return (await call('/api/courses', 'POST', { code, title: 'Web Programming' })).body; }
async function task(overrides = {}) {
  const c = await course();
  return { courseId: c.id, title: 'Project task', description: '', dueDate: '2026-12-07', priority: 'Normal', completed: false, ...overrides };
}
test('courses normalize fields, sort, edit and enforce case-insensitive unique codes', async () => {
  const added = await call('/api/courses', 'POST', { code: ' cmp309 ', title: ' Web Programming ', id: 999 });
  assert.equal(added.status, 201); assert.equal(added.body.code, 'CMP309'); assert.notEqual(added.body.id, 999);
  assert.equal(added.headers.get('location'), `/api/courses/${added.body.id}`);
  assert.equal((await call('/api/courses', 'POST', { code: 'cmp309', title: 'Duplicate' })).status, 409);
  await course('CMP301');
  assert.deepEqual((await call('/api/courses')).body.map((c) => c.code), ['CMP301', 'CMP309']);
  const edited = await call('/api/courses/' + added.body.id, 'PUT', { code: 'CMP310', title: 'Changed' });
  assert.equal(edited.body.title, 'Changed'); assert.equal(edited.body.code, 'CMP310');
});
test('task CRUD returns joined course fields and saves completion and reopening', async () => {
  const input = await task({ title: "Student's task", description: 'A detail', priority: 'High' });
  const created = await call('/api/tasks', 'POST', input); assert.equal(created.status, 201);
  assert.equal(created.body.courseCode, 'CMP309'); assert.equal(created.body.completed, false);
  assert.equal(created.headers.get('location'), `/api/tasks/${created.body.id}`);
  const done = await call('/api/tasks/' + created.body.id, 'PUT', { ...input, completed: true });
  assert.equal(done.body.completed, true);
  const reopened = await call('/api/tasks/' + created.body.id, 'PUT', { ...input, title: 'Updated', completed: false });
  assert.equal(reopened.body.completed, false); assert.equal(reopened.body.title, 'Updated');
  assert.equal((await call('/api/tasks')).body.length, 1);
  assert.deepEqual((await call('/api/tasks/' + created.body.id, 'DELETE')).body, { deleted: true });
  assert.equal((await call('/api/tasks/' + created.body.id, 'DELETE')).status, 404);
});
test('course deletion is guarded until tasks are moved and SQLite also enforces the relationship', async () => {
  const input = await task(); const created = (await call('/api/tasks', 'POST', input)).body;
  assert.equal((await call('/api/courses/' + input.courseId, 'DELETE')).status, 409);
  await assert.rejects(db.run('DELETE FROM courses WHERE id=?', [input.courseId]), /FOREIGN KEY/);
  const other = await course('CMP301');
  assert.equal((await call('/api/tasks/' + created.id, 'PUT', { ...input, courseId: other.id })).status, 200);
  assert.equal((await call('/api/courses/' + input.courseId, 'DELETE')).status, 200);
  assert.equal((await call('/api/courses/' + input.courseId, 'DELETE')).status, 404);
});
test('invalid course fields return individual errors and never write records', async () => {
  for (const input of [{ code: '', title: ' ' }, { code: 'x'.repeat(25), title: 'x'.repeat(101) }, null, []]) {
    const result = await call('/api/courses', 'POST', input); assert.equal(result.status, 400); assert.ok(result.body.error);
  }
  assert.deepEqual((await call('/api/courses')).body, []);
});
test('calendar rules reject invalid dates, allow leap days and return all bad task fields', async () => {
  const input = await task();
  for (const dueDate of ['2026-02-29', '2026-04-31', '2026-13-01', '2026-1-02', '0099-01-01', '', 'bad']) {
    const result = await call('/api/tasks', 'POST', { ...input, dueDate }); assert.equal(result.status, 400, dueDate); assert.ok(result.body.details.dueDate);
  }
  const invalid = await call('/api/tasks', 'POST', { ...input, title: '', courseId: '1', priority: 'Urgent', completed: 1 });
  for (const field of ['title', 'courseId', 'priority', 'completed']) assert.ok(invalid.body.details[field]);
  assert.equal((await call('/api/tasks', 'POST', { ...input, dueDate: '2028-02-29' })).status, 201);
});
test('missing courses and invalid replacements fail without changing the saved task', async () => {
  const input = await task(); const created = (await call('/api/tasks', 'POST', input)).body;
  assert.equal((await call('/api/tasks', 'POST', { ...input, courseId: 99999 })).status, 400);
  assert.equal((await call('/api/tasks/' + created.id, 'PUT', { ...input, dueDate: '2026-02-30' })).status, 400);
  assert.equal((await call('/api/tasks/' + created.id, 'PUT', { title: 'Incomplete' })).status, 400);
  assert.equal((await call('/api/tasks')).body[0].dueDate, input.dueDate);
});
test('bad IDs are 400, absent IDs are 404 and JSON errors remain JSON', async () => {
  for (const name of ['tasks', 'courses']) {
    assert.equal((await call(`/api/${name}/bad`, 'DELETE')).status, 400);
    assert.equal((await call(`/api/${name}/0`, 'DELETE')).status, 400);
    assert.equal((await call(`/api/${name}/999999`, 'DELETE')).status, 404);
  }
  const result = await fetch(base + '/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(result.status, 400); assert.equal((await result.json()).error, 'Invalid JSON body.');
  assert.equal((await call('/api/no-such-route')).status, 404);
});
test('record contents and foreign keys survive closing and reopening a file database', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'studytrack-')); const file = join(dir, 'test.sqlite');
  let fileDb;
  try {
    fileDb = await openDatabase(file); const c = await fileDb.run('INSERT INTO courses(code,title) VALUES (?,?)', ['CMP309', 'Web']);
    await fileDb.run('INSERT INTO tasks(courseId,title,dueDate) VALUES (?,?,?)', [c.id, 'Persisted task', '2026-12-08']);
    await fileDb.close(); fileDb = await openDatabase(file);
    assert.equal((await fileDb.get('SELECT title FROM tasks')).title, 'Persisted task');
    assert.equal((await fileDb.get('PRAGMA foreign_keys')).foreign_keys, 1);
  } finally { await fileDb?.close(); await rm(dir, { recursive: true, force: true }); }
});
test('demo seed is repeatable without deleting existing student data', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'studytrack-seed-')); const file = join(dir, 'test.sqlite');
  try {
    const options = { cwd: fileURLToPath(new URL('..', import.meta.url)), env: { ...process.env, DB_FILE: file }, encoding: 'utf8' };
    execFileSync(process.execPath, ['seed.js'], options); execFileSync(process.execPath, ['seed.js'], options);
    const seeded = await openDatabase(file);
    try { assert.equal((await seeded.get('SELECT COUNT(*) AS total FROM courses')).total, 2); assert.equal((await seeded.get('SELECT COUNT(*) AS total FROM tasks')).total, 3); }
    finally { await seeded.close(); }
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test('production serves the built React entry and bundle while API routes stay JSON', async () => {
  const response = await fetch(base + '/'); assert.equal(response.status, 200);
  const html = await response.text(); assert.match(html, /StudyTrack/);
  const asset = html.match(/src="([^"]+\.js)"/)[1]; const bundle = await fetch(base + asset);
  assert.equal(bundle.status, 200); assert.match(bundle.headers.get('content-type'), /javascript/);
  assert.deepEqual((await call('/api/tasks')).body, []);
});
