import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { localDay, taskState, filterTasks, summarize, upcoming } from '../src/lib/tasks.js';
const today = '2026-12-02';
const tasks = [
  { id: 1, title: 'Prepare PROJECT', courseId: 1, dueDate: '2026-12-01', completed: false },
  { id: 2, title: 'Project notes', courseId: 2, dueDate: today, completed: false },
  { id: 3, title: 'Done project', courseId: 1, dueDate: '2026-11-01', completed: true },
  { id: 4, title: 'Other task', courseId: 1, dueDate: '2026-12-08', completed: false }
];
test('today uses local calendar components rather than UTC conversion', () => {
  assert.equal(localDay(new Date(2026, 11, 2, 0, 5)), today);
  assert.equal(localDay(new Date(2026, 0, 9, 23, 59)), '2026-01-09');
});
test('yesterday is overdue, today is pending and finished past tasks are completed', () => {
  assert.equal(taskState(tasks[0], today), 'Overdue'); assert.equal(taskState(tasks[1], today), 'Pending'); assert.equal(taskState(tasks[2], today), 'Completed');
});
test('search course and state combine without changing original state', () => {
  const filters = { q: ' project ', courseId: '1', state: 'Pending' };
  assert.deepEqual(filterTasks(tasks, filters, today).map((t) => t.id), [1]);
  assert.equal(filterTasks(tasks, { q: '', courseId: '', state: 'Completed' }, today)[0].id, 3);
  assert.equal(filterTasks(tasks, { q: '', courseId: '', state: 'Overdue' }, today).length, 1);
  assert.equal(tasks.length, 4);
});
test('dashboard counts all tasks and includes overdue in pending', () => {
  assert.deepEqual(summarize(tasks, today), { total: 4, pending: 3, completed: 1, overdue: 1 });
  assert.deepEqual(summarize([], today), { total: 0, pending: 0, completed: 0, overdue: 0 });
});
test('next tasks are the earliest five unfinished items without mutation', () => {
  const data = Array.from({ length: 9 }, (_, i) => ({ id: 9 - i, dueDate: '2026-12-07', completed: i === 0 }));
  assert.deepEqual(upcoming(data).map((t) => t.id), [1, 2, 3, 4, 5]); assert.equal(data[0].id, 9);
  assert.deepEqual(upcoming(tasks).map((t) => t.id), [1, 2, 4]);
});

test('calendar day follows local midnight on both sides of UTC', () => {
  const moduleUrl = new URL('../src/lib/tasks.js', import.meta.url).href;
  for (const [timezone, instant, expected] of [
    ['Pacific/Auckland', '2026-12-01T11:30:00Z', '2026-12-02'],
    ['America/Los_Angeles', '2026-12-02T07:30:00Z', '2026-12-01']
  ]) {
    const code = `import {localDay} from ${JSON.stringify(moduleUrl)}; console.log(localDay(new Date(${JSON.stringify(instant)})));`;
    const actual = execFileSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, TZ: timezone }, encoding: 'utf8' }).trim();
    assert.equal(actual, expected, timezone);
  }
});
