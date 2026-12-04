import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readSession, writeSession } from '../src/api/session.js';
let values;
beforeEach(() => {
  values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value), removeItem: key => values.delete(key) };
});
test('missing and malformed stored sessions do not create an authenticated user', () => {
  assert.equal(readSession(), null); values.set('reading-list-session','invalid json'); assert.equal(readSession(),null);
});
test('empty bearer or incomplete cached user is rejected and cleared', () => {
  for (const session of [{ token:'',user:{id:'1',email:'a@example.com',role:'user'} },{token:'x',user:{}},{token:'x',user:{id:'1',email:'a@example.com',role:'superuser'}}]) {
    values.set('reading-list-session',JSON.stringify(session)); assert.equal(readSession(),null); assert.equal(values.has('reading-list-session'),false);
  }
});
test('storage contains only token and user, and logout removes it', () => {
  const user={id:'1',email:'a@example.com',role:'user'};writeSession({token:'example-opaque-token',user,password:'must-not-be-saved'});
  assert.deepEqual(readSession(),{token:'example-opaque-token',user});assert.equal(values.get('reading-list-session').includes('must-not-be-saved'),false);
  writeSession(null);assert.equal(readSession(),null);
});
