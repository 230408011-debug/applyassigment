import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { execFileSync } from 'node:child_process';
import { createApp } from '../app.js';
import { connectDatabase } from '../db.js';
import Book from '../models/Book.js';
import Author from '../models/Author.js';

let server, base, author;
const testUri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist_lab10_test';
before(async () => {
  process.env.MONGODB_URI = testUri;
  await connectDatabase();
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(async () => {
  await Book.deleteMany({}); await Author.deleteMany({});
  author = await Author.create({ name: 'Test Author', born: 1900 });
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await Book.deleteMany({}); await Author.deleteMany({}); await mongoose.disconnect();
});
async function request(path, method = 'GET', body) {
  const response = await fetch(base + path, { method, ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
}
const input = (values = {}) => ({ title: 'Alpha', author: author.id, year: 2000, ...values });
async function create(values = {}) {
  const result = await request('/api/books', 'POST', input(values)); assert.equal(result.response.status, 201, JSON.stringify(result.data)); return result.data;
}

test('create returns string ids populated author timestamps and defaults without internal fields', async () => {
  const { response, data } = await request('/api/books', 'POST', input({ id: 'ignored', _id: 'ignored', extra: 'ignored' }));
  assert.equal(response.status, 201);assert.match(data.id,/^[a-f0-9]{24}$/);assert.equal(response.headers.get('location'),`/api/books/${data.id}`);
  assert.deepEqual(Object.keys(data.author).sort(),['id','name']);assert.equal(data.author.id,author.id);assert.ok(data.createdAt&&data.updatedAt);
  assert.equal(data.genre,'other');assert.equal(data.read,false);assert.equal(data.rating,null);assert.deepEqual(data.tags,[]);
  for(const field of ['_id','__v','titleKey','extra'])assert.equal(Object.hasOwn(data,field),false);
});
test('combined database filters paging count and literal regex search', async () => {
  await create({title:'[Alpha]',genre:'fiction',tags:[' CLASSIC '],read:true,rating:5});
  await create({title:'Beta',genre:'fiction',tags:['classic'],read:true,rating:3});await create({title:'Gamma',genre:'science'});
  const r=await request(`/api/books?genre=fiction&read=true&author=${author.id}&tag=CLASSIC&sort=title&limit=1&page=2`);
  assert.equal(r.response.status,200);assert.equal(r.response.headers.get('x-total-count'),'2');assert.equal(r.data.length,1);
  assert.equal((await request('/api/books?q=%5BAlpha%5D')).data.length,1);assert.equal((await request('/api/books?q=.*')).data.length,0);
});
test('invalid and repeated query values are 400', async () => {
  for(const q of ['genre=bad','read=True','author=bad','tag=','sort=author','order=up','page=0','page=1.2','limit=51','limit=-1','genre=fiction&genre=history','q=a&q=b','unknown=1'])assert.equal((await request('/api/books?'+q)).response.status,400,q);
});
test('malformed ids are 400 and well formed absent ids are 404', async () => {
  for(const resource of ['books','authors']) {
    assert.equal((await request(`/api/${resource}/oops`)).response.status,400);
    assert.equal((await request(`/api/${resource}/000000000000000000000000`)).response.status,404);
    assert.equal((await request(`/api/${resource}/000000000000000000000000`,'DELETE')).response.status,404);
  }
});
test('schema validators report fields for bad title year tags and rating', async () => {
  for(const changes of [{title:''},{title:'x'.repeat(101)},{year:999},{year:new Date().getFullYear()+1},{year:2000.5},{genre:'bad'},{rating:4},{read:true,rating:2.5},{tags:['a','b','c','d','e','f']},{tags:['']},{tags:['a'.repeat(21)]},{tags:'not-an-array'}]) {
    const r=await request('/api/books','POST',input(changes));assert.equal(r.response.status,400,JSON.stringify(changes));assert.ok(r.data.details.length>0);
  }
});
test('missing author is rejected and body ObjectId casting is an error', async () => {
  const r=await request('/api/books','POST',input({author:'000000000000000000000000'}));assert.equal(r.response.status,400);assert.match(r.data.error,/existing author/);
  assert.equal((await request('/api/books','POST',input({author:'bad'}))).response.status,400);
});
test('PATCH validates rating across both read-only and rating-only changes without persisting invalid updates', async () => {
  const book=await create({read:true,rating:4});
  assert.equal((await request('/api/books/'+book.id,'PATCH',{read:false})).response.status,400);
  assert.equal((await request('/api/books/'+book.id)).data.read,true);
  assert.equal((await request('/api/books/'+book.id,'PATCH',{read:false,rating:null})).response.status,200);
  assert.equal((await request('/api/books/'+book.id,'PATCH',{rating:4})).response.status,400);
  assert.equal((await request('/api/books/'+book.id,'PATCH',{year:3000})).response.status,400);
});
test('PUT requires full body resets optional fields and ignores client id', async () => {
  const book=await create({read:true,rating:5,genre:'fiction',tags:['one']});
  assert.equal((await request('/api/books/'+book.id,'PUT',{title:'Only title'})).response.status,400);
  const r=await request('/api/books/'+book.id,'PUT',input({title:'Replaced',id:'ignore'}));assert.equal(r.response.status,200);assert.equal(r.data.id,book.id);assert.equal(r.data.read,false);assert.equal(r.data.rating,null);assert.deepEqual(r.data.tags,[]);assert.equal(r.data.genre,'other');
});
test('database unique index rejects case variants for the same author', async () => {
  await create();const r=await request('/api/books','POST',input({title:' ALPHA '}));assert.equal(r.response.status,409);
  await assert.rejects(Book.create(input({title:'alpha'})),(error)=>error.name==='MongoServerError'&&error.code===11000);
  const another=await Author.create({name:'Other Author'});assert.equal((await request('/api/books','POST',input({author:another.id}))).response.status,201);
});
test('author CRUD uniqueness validation and reference deletion guard', async () => {
  let r=await request('/api/authors','POST',{name:'  New Author  ',born:1901});assert.equal(r.response.status,201);const id=r.data.id;assert.equal(r.data.name,'New Author');
  assert.equal((await request('/api/authors/'+id,'PATCH',{name:'Changed'})).response.status,200);
  assert.equal((await request('/api/authors','POST',{name:'Changed'})).response.status,409);
  assert.equal((await request('/api/authors','POST',{name:'Invalid',born:2000.5})).response.status,400);
  await create();assert.equal((await request('/api/authors/'+author.id,'DELETE')).response.status,409);
  assert.equal((await request('/api/authors/'+id,'DELETE')).response.status,204);assert.equal((await request('/api/authors/'+id,'DELETE')).response.status,404);
});
test('statistics reflect every mutation and omit empty genres', async () => {
  assert.deepEqual((await request('/api/stats')).data,{total:0,read:0,unread:0,averageRating:null,byGenre:{}});
  const book=await create({read:true,rating:5,genre:'science'});assert.equal((await request('/api/stats')).data.averageRating,5);
  const r=await request('/api/books/'+book.id,'DELETE');assert.equal(r.response.status,204);assert.equal(r.data,null);assert.equal((await request('/api/books/'+book.id,'DELETE')).response.status,404);
  assert.deepEqual((await request('/api/stats')).data,{total:0,read:0,unread:0,averageRating:null,byGenre:{}});
});
test('malformed JSON missing routes generic errors and CORS headers stay correct', async () => {
  let response=await fetch(base+'/api/books',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});assert.equal(response.status,400);assert.ok((await response.json()).error);
  assert.deepEqual((await request('/api/missing')).data,{error:'Not found'});
  assert.deepEqual((await request('/api/crash')).data,{error:'Something went wrong'});
  response=await fetch(base+'/api/books',{headers:{Origin:'http://localhost:5173'}});assert.equal(response.headers.get('access-control-allow-origin'),'http://localhost:5173');assert.match(response.headers.get('access-control-expose-headers'),/X-Total-Count/i);
});
test('seed is repeatable and meets the required coverage', async () => {
  for(let i=0;i<2;i++)execFileSync(process.execPath,['seed.js'],{cwd:new URL('..',import.meta.url),env:{...process.env,MONGODB_URI:testUri},stdio:'pipe'});
  assert.equal(await Author.countDocuments(),4);assert.equal(await Book.countDocuments(),8);assert.ok((await Book.distinct('genre')).length>=3);assert.ok(await Book.countDocuments({rating:{$ne:null}})>=2);assert.ok(await Book.countDocuments({'tags.0':{$exists:true}})>=3);
});
