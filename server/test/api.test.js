import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { connectDatabase } from '../db.js';
import { createApp } from '../server.js';
import User from '../models/User.js';
import Author from '../models/Author.js';
import Book from '../models/Book.js';
const secret = randomBytes(32).toString('hex');
const password = randomBytes(12).toString('hex');
const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist11_test';
assert.ok(new URL(uri).pathname.endsWith('_test'), 'Use an isolated database whose name ends in _test');
let server, base, users, tokens, author, fixtureHash;
const tokenFor = (user, options = {}) => jwt.sign({ sub: user.id, role: user.role }, secret, { algorithm: 'HS256', expiresIn: '1h', ...options });
before(async () => {
  process.env.JWT_SECRET = secret; process.env.JWT_EXPIRES_IN = '1h'; process.env.MONGODB_URI = uri;
  await connectDatabase(); await Book.deleteMany({}); await Author.deleteMany({}); await User.deleteMany({});
  users = [];
  for (const [email, role] of [['one@example.com','user'],['two@example.com','user'],['admin@example.com','admin']]) {
    fixtureHash = await bcrypt.hash(password, 12); users.push(await User.create({ email, passwordHash: fixtureHash, role }));
  }
  tokens = users.map((u) => tokenFor(u)); server = createApp({ logRequests: false }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve)); base = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(async () => {
  await Book.deleteMany({}); await Author.deleteMany({}); await User.deleteMany({ _id: { $nin: users.map((u) => u._id) } });
  author = await Author.create({ name: 'Test Author', born: 1970 });
});
after(async () => {
  await new Promise((resolve) => server.close(resolve)); await Book.deleteMany({}); await Author.deleteMany({}); await User.deleteMany({}); await mongoose.disconnect();
});
async function call(path, { method = 'GET', body, token = tokens?.[0], headers = {} } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, headers: response.headers, data: response.status === 204 ? null : await response.json() };
}
const bookBody = (extra = {}) => ({ title: 'Test Book', author: author.id, year: 2020, ...extra });
const add = (extra, token) => call('/api/books', { method: 'POST', body: bookBody(extra), token });

test('registration ignores role and private fields and hashes with cost 12', async () => {
  const result = await call('/api/auth/register', { method: 'POST', token: '', body: { email: ' NEW@Example.COM ', password, role: 'admin', passwordHash: 'untrusted', id: users[2].id } });
  assert.equal(result.status, 201); assert.equal(result.data.email, 'new@example.com'); assert.equal(result.data.role, 'user');
  assert.equal(Object.hasOwn(result.data, 'passwordHash'), false); assert.equal(Object.hasOwn(result.data, 'password'), false);
  const normal = await User.findById(result.data.id); assert.equal(normal.passwordHash, undefined);
  const full = await User.findById(result.data.id).select('+passwordHash');
  assert.equal(bcrypt.getRounds(full.passwordHash), 12); assert.equal(await bcrypt.compare(password, full.passwordHash), true);
  assert.equal(full.toJSON().passwordHash, undefined); assert.equal(full.get('password'), undefined);
});
test('duplicate case-insensitive email is a database 409', async () => {
  const result = await call('/api/auth/register', { method: 'POST', token: '', body: { email: 'ONE@EXAMPLE.COM', password } });
  assert.equal(result.status, 409);
  await assert.rejects(User.create({ email: 'one@example.com', passwordHash: fixtureHash }), (error) => error.code === 11000);
});
test('registration validates email password characters and UTF-8 bytes', async () => {
  for (const body of [{ email: 'bad', password }, { email: 4, password }, { email: 'valid@example.com', password: 'short' }, { email: 'valid@example.com', password: 'a'.repeat(73) }, { email: 'valid@example.com', password: 'é'.repeat(37) }, { email: 'valid@example.com', password: 42 }]) {
    assert.equal((await call('/api/auth/register', { method: 'POST', token: '', body })).status, 400);
  }
  assert.equal((await call('/api/auth/register', { method: 'POST', token: '', body: { email: 'unicode@example.com', password: 'é'.repeat(36) } })).status, 201);
});
test('login is case-insensitive and the token contains only identity role and standard timing claims', async () => {
  const result = await call('/api/auth/login', { method: 'POST', token: '', body: { email: 'ONE@EXAMPLE.COM', password } });
  assert.equal(result.status, 200); assert.equal(result.data.user.passwordHash, undefined);
  const payload = jwt.verify(result.data.token, secret, { algorithms: ['HS256'] });
  assert.deepEqual(Object.keys(payload).sort(), ['exp','iat','role','sub']); assert.equal(payload.sub, users[0].id); assert.equal(payload.exp - payload.iat, 3600);
});
test('unknown email and wrong password share the same 401 body and challenge', async () => {
  const a = await call('/api/auth/login', { method: 'POST', token: '', body: { email: 'one@example.com', password: 'wrong password' } });
  const b = await call('/api/auth/login', { method: 'POST', token: '', body: { email: 'missing@example.com', password: 'wrong password' } });
  assert.equal(a.status, 401); assert.equal(b.status, 401); assert.deepEqual(a.data, b.data);
  assert.equal(a.headers.get('www-authenticate'), 'Bearer'); assert.equal(b.headers.get('www-authenticate'), 'Bearer');
  assert.equal((await call('/api/auth/login', { method: 'POST', token: '', body: { email: 'one@example.com' } })).status, 400);
});
test('me is protected and all invalid token forms give a generic challenged 401', async () => {
  const valid = await call('/api/me'); assert.equal(valid.status, 200); assert.equal(valid.data.id, users[0].id);
  const payload = jwt.decode(tokens[0]); payload.role = 'admin';
  const parts = tokens[0].split('.'); const tampered = [parts[0], Buffer.from(JSON.stringify(payload)).toString('base64url'), parts[2]].join('.');
  const cases = ['', 'bad.token', tampered, tokenFor(users[0], { expiresIn: -1 }), jwt.sign({ sub: users[0].id, role: 'user' }, secret, { algorithm: 'HS384', expiresIn: '1h' }), jwt.sign({ sub: new mongoose.Types.ObjectId().toString(), role: 'user' }, secret, { expiresIn: '1h' })];
  for (const token of cases) {
    const result = await call('/api/me', { token }); assert.equal(result.status, 401); assert.equal(result.data.error, 'Authentication required'); assert.equal(result.headers.get('www-authenticate'), 'Bearer');
  }
});
test('a deleted token user is rejected and database lookup failure is a real 500', async () => {
  const user = await User.create({ email: 'deleted@example.com', passwordHash: fixtureHash }); const token = tokenFor(user); await user.deleteOne();
  assert.equal((await call('/api/me', { token })).status, 401);
  const original = User.findById;
  try { User.findById = async () => { throw new Error('Database temporarily unavailable'); }; assert.equal((await call('/api/me')).status, 500); }
  finally { User.findById = original; }
});
test('prefix middleware protects future paths and OPTIONS needs no token', async () => {
  assert.equal((await call('/api/books/future-route', { token: '' })).status, 401);
  assert.equal((await call('/api/books/future-route')).status, 400);
  const preflight = await fetch(base + '/api/books', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } });
  assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173'); assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/i);
});
test('book creation takes owner only from the current authenticated user', async () => {
  const result = await add({ owner: users[1].id, read: true, rating: 4, tags: [' TEST '] });
  assert.equal(result.status, 201); assert.equal(result.data.owner, users[0].id); assert.equal(result.data.author.name, 'Test Author'); assert.deepEqual(result.data.tags, ['test']);
  assert.equal(result.headers.get('location'), `/api/books/${result.data.id}`);
  const patched = await call('/api/books/' + result.data.id, { method: 'PATCH', body: { owner: users[1].id, title: 'Changed' } }); assert.equal(patched.data.owner, users[0].id);
  const put = await call('/api/books/' + result.data.id, { method: 'PUT', body: bookBody({ owner: users[1].id }) }); assert.equal(put.data.owner, users[0].id); assert.equal(put.data.read, false); assert.equal(put.data.rating, null);
});
test('same title and author can belong to two users but not twice to one owner', async () => {
  assert.equal((await add()).status, 201);
  assert.equal((await add({ title: 'TEST BOOK' })).status, 409);
  assert.equal((await add({ title: 'test book' }, tokens[1])).status, 201);
  await assert.rejects(Book.create({ ...bookBody(), owner: users[0]._id }), (error) => error.code === 11000);
});
test('other-owner and nonexistent books have indistinguishable 404s even for administrators', async () => {
  const created = (await add()).data;
  for (const token of [tokens[1], tokens[2]]) for (const method of ['GET','PUT','PATCH','DELETE']) {
    const options = { token, method, ...(['PUT','PATCH'].includes(method) ? { body: bookBody() } : {}) };
    const other = await call('/api/books/' + created.id, options);
    const absent = await call('/api/books/' + new mongoose.Types.ObjectId(), options);
    assert.equal(other.status, 404); assert.equal(absent.status, 404); assert.deepEqual(other.data, absent.data);
  }
  assert.equal((await call('/api/books')).data.length, 1);
});
test('filters pagination total counts and stats are all restricted to the caller', async () => {
  await add({ read: true, rating: 5, genre: 'science', tags: ['shared'] });
  await add({ title: 'Second Book', genre: 'science', tags: ['shared'] });
  await add({ title: 'Other private', read: true, rating: 1, genre: 'science', tags: ['shared'] }, tokens[1]);
  const page = await call('/api/books?genre=science&tag=shared&limit=1&page=2'); assert.equal(page.data.length, 1); assert.equal(page.headers.get('x-total-count'), '2');
  assert.equal((await call('/api/books?q=Other')).data.length, 0);
  const first = await call('/api/stats'), second = await call('/api/stats', { token: tokens[1] });
  assert.equal(first.data.total, 2); assert.equal(first.data.averageRating, 5); assert.equal(second.data.total, 1); assert.equal(second.data.averageRating, 1);
  assert.equal((await call('/api/stats', { token: tokens[2] })).data.total, 0);
});
test('shared authors may be added by readers but only current database admins can mutate', async () => {
  const added = await call('/api/authors', { method: 'POST', body: { name: 'Shared New' } }); assert.equal(added.status, 201);
  assert.equal((await call('/api/authors', { token: tokens[1] })).data.length, 2);
  assert.equal((await call('/api/authors/' + added.data.id, { method: 'PATCH', body: { name: 'Denied' } })).status, 403);
  assert.equal((await call('/api/authors/' + added.data.id, { method: 'DELETE' })).status, 403);
  const edited = await call('/api/authors/' + added.data.id, { method: 'PATCH', token: tokens[2], body: { name: 'Edited by admin' } }); assert.equal(edited.status, 200);
  assert.equal((await call('/api/authors/' + added.data.id, { method: 'DELETE', token: tokens[2] })).status, 204);
  const forgedRole = jwt.sign({ sub: users[0].id, role: 'admin' }, secret, { expiresIn: '1h' });
  assert.equal((await call('/api/authors/' + author.id, { method: 'DELETE', token: forgedRole })).status, 403);
});
test('administrator cannot delete an author referenced by another users books', async () => {
  await add({}, tokens[1]);
  assert.equal((await call('/api/authors/' + author.id, { method: 'DELETE', token: tokens[2] })).status, 409);
});
test('ID middleware schema validation and whole document rating rules remain intact', async () => {
  for (const resource of ['books','authors']) assert.equal((await call(`/api/${resource}/not-an-id`)).status, 400);
  const result = await add({ read: true, rating: 4 }); const id = result.data.id;
  assert.equal((await call('/api/books/' + id, { method: 'PATCH', body: { read: false } })).status, 400);
  assert.equal((await call('/api/books/' + id, { method: 'PATCH', body: { rating: 6 } })).status, 400);
  assert.equal((await add({ title: '', year: 999 })).status, 400);
  assert.equal((await add({ title: 'Missing author', author: new mongoose.Types.ObjectId().toString() })).status, 400);
  assert.equal((await call('/api/books?read=true&read=false')).status, 400);
  assert.equal((await call('/api/books/' + id, { method: 'DELETE' })).status, 204);
});
test('unknown API and malformed JSON use JSON errors', async () => {
  assert.equal((await call('/api/unknown', { token: '' })).status, 404);
  const result = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(result.status, 400); assert.equal((await result.json()).error, 'Malformed JSON body');
});
test('logger records method URL status duration but no body token password or hash', async () => {
  const logs = [], original = console.log; const logged = createApp().listen(0); await new Promise((resolve) => logged.once('listening', resolve));
  try {
    console.log = (...values) => logs.push(values.join(' '));
    await fetch(`http://127.0.0.1:${logged.address().port}/api/me`, { headers: { Authorization: `Bearer ${tokens[0]}` } });
    await fetch(`http://127.0.0.1:${logged.address().port}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'logger@example.com', password }) });
    await new Promise((resolve) => setImmediate(resolve));
    const text = logs.join('\n'); assert.match(text, /GET \/api\/me 200 [\d.]+ms/); assert.match(text, /POST \/api\/auth\/register 201 [\d.]+ms/);
    assert.equal(text.includes(password), false); assert.equal(text.includes(tokens[0]), false); assert.equal(text.includes('$2b$'), false);
  } finally { console.log = original; await new Promise((resolve) => logged.close(resolve)); }
});
test('startup refuses missing short or invalid token configuration before listening', () => {
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  for (const value of ['', 'short']) {
    const result = spawnSync(process.execPath, ['start.js'], { cwd, env: { ...process.env, JWT_SECRET: value }, encoding: 'utf8' });
    assert.notEqual(result.status, 0); assert.match(result.stderr, /JWT_SECRET/); assert.doesNotMatch(result.stdout, /listening/);
  }
});
test('seed is repeatable and seed-admin replaces only the intended administrator', async () => {
  const seedURI = uri.replace(/\/[^/?]+(?=\?|$)/, '/readinglist11_seed_test');
  const cwd = fileURLToPath(new URL('..', import.meta.url)); const seedPassword = randomBytes(12).toString('hex');
  const env = { ...process.env, MONGODB_URI: seedURI, SEED_PASSWORD: seedPassword, ADMIN_EMAIL: 'seedadmin@example.com', ADMIN_PASSWORD: seedPassword };
  const options = { cwd, env, encoding: 'utf8' };
  execFileSync(process.execPath, ['seed.js'], options); execFileSync(process.execPath, ['seed.js'], options);
  const connection = await mongoose.createConnection(seedURI).asPromise();
  const SeedUser = connection.model('User', User.schema), SeedBook = connection.model('Book', Book.schema), SeedAuthor = connection.model('Author', Author.schema);
  try {
    assert.equal(await SeedUser.countDocuments({ role: 'user' }), 2); assert.equal(await SeedUser.countDocuments({ role: 'admin' }), 1);
    assert.equal(await SeedAuthor.countDocuments(), 4); assert.equal(await SeedBook.countDocuments(), 8); assert.equal((await SeedBook.distinct('owner')).length, 2);
    const before = await SeedUser.findOne({ role: 'admin' });
    execFileSync(process.execPath, ['seed-admin.js'], options);
    assert.equal((await SeedUser.findOne({ role: 'admin' })).id, before.id); assert.equal(await SeedUser.countDocuments(), 3);
    const missing = spawnSync(process.execPath, ['seed-admin.js'], { ...options, env: { ...env, ADMIN_PASSWORD: '' } });
    assert.notEqual(missing.status, 0); assert.match(missing.stderr, /ADMIN_PASSWORD/);
  } finally { await SeedBook.deleteMany({}); await SeedAuthor.deleteMany({}); await SeedUser.deleteMany({}); await connection.close(); }
});

test('environment generator writes strong private values once and refuses overwriting', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'readinglist-env-'));
  const script = fileURLToPath(new URL('../create-local-env.js', import.meta.url));
  try {
    const first = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
    assert.equal(first.status, 0);
    const content = await readFile(join(cwd, '.env'), 'utf8');
    const values = Object.fromEntries(content.trim().split('\n').map(line => [line.slice(0,line.indexOf('=')),line.slice(line.indexOf('=')+1)]));
    assert.equal(values.JWT_SECRET.length, 64); assert.ok(values.SEED_PASSWORD.length >= 8);
    assert.equal(first.stdout.includes(values.JWT_SECRET), false); assert.equal(first.stdout.includes(values.SEED_PASSWORD), false);
    const second = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
    assert.notEqual(second.status, 0); assert.equal(content === await readFile(join(cwd,'.env'),'utf8'), true);
  } finally { await rm(cwd, { recursive: true, force: true }); }
});
