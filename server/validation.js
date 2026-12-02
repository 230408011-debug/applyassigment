export class InputError extends Error {
  constructor(details) { super('Please check the highlighted fields.'); this.details = details; }
}
export function id(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw new InputError({ id: 'Invalid record ID.' });
  return Number(value);
}
export function dateOnly(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
function input(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError({ body: 'Send a JSON object.' });
}
function text(body, key, max, details, required = true) {
  if (body[key] === undefined && !required) return '';
  if (typeof body[key] !== 'string') { details[key] = 'Enter text.'; return ''; }
  const value = body[key].trim();
  if ((required && !value) || value.length > max) details[key] = `Use ${required ? '1' : '0'}–${max} characters.`;
  return value;
}
export function courseInput(body) {
  input(body); const details = {};
  const code = text(body, 'code', 24, details).toUpperCase();
  const title = text(body, 'title', 100, details);
  if (Object.keys(details).length) throw new InputError(details);
  return { code, title };
}
export function taskInput(body) {
  input(body); const details = {};
  const title = text(body, 'title', 120, details);
  const description = text(body, 'description', 2000, details, false);
  if (!Number.isSafeInteger(body.courseId) || body.courseId < 1) details.courseId = 'Choose an existing course.';
  if (!dateOnly(body.dueDate)) details.dueDate = 'Enter a valid date (YYYY-MM-DD, year 1000–9999).';
  if (!['Low', 'Normal', 'High'].includes(body.priority)) details.priority = 'Choose Low, Normal or High.';
  if (body.completed !== undefined && typeof body.completed !== 'boolean') details.completed = 'Completed must be true or false.';
  if (Object.keys(details).length) throw new InputError(details);
  return { title, description, courseId: body.courseId, dueDate: body.dueDate, priority: body.priority, completed: body.completed ?? false };
}
