// Actual measurements and curl evidence. Secrets and complete hashes are never printed.
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { connectDatabase } from './db.js';
import User from './models/User.js';
import Author from './models/Author.js';
import Book from './models/Book.js';
const base=`http://localhost:${process.env.PORT || 3000}`,password=process.env.SEED_PASSWORD;
if(!password)throw new Error('SEED_PASSWORD is required');
const records=[],labels=new Map();let evidenceUsers=[],createdBook;
const quote=s=>"'"+s.replaceAll("'","'\\''")+"'";
function redact(v){if(Array.isArray(v))return v.map(redact);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,['token','password','passwordHash'].includes(k)?'<redacted>':redact(x)]));return v;}
async function login(email,label){const r=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok)throw new Error('Evidence login failed');labels.set(d.token,label);return d;}
function curl(label,path,expected,{method='GET',body,token}={}){
 const args=['--include','--silent','--show-error','--request',method,base+path];
 if(token)args.push('--header','Authorization: Bearer '+token);
 if(body!==undefined)args.push('--header','Content-Type: application/json','--data-binary','@-');
 const raw=execFileSync('curl',args,{encoding:'utf8',...(body!==undefined?{input:JSON.stringify(body)}:{})});
 const split=raw.search(/\r?\n\r?\n/),headers=raw.slice(0,split).replaceAll('\r',''),payload=raw.slice(split).trim();
 const data=payload?JSON.parse(payload):null,status=Number(headers.match(/^HTTP\/\S+ (\d+)/)[1]);
 if(status!==expected)throw new Error(`Unexpected status for ${label}: ${status}`);
 const shown=args.map(a=>a.startsWith('Authorization: Bearer ')?`Authorization: Bearer <${labels.get(token)||'TEST_TOKEN'}>`:a);
 let snippet=`### ${records.length+1}. ${label}\n\n\`\`\`sh\ncurl ${shown.map(quote).join(' ')}\n\`\`\`\n`;
 if(body!==undefined)snippet+=`\nJSON supplied on stdin (private password replaced):\n\n\`\`\`json\n${JSON.stringify({...body,...(Object.hasOwn(body,'password')?{password:body.password===password?'<SEED_PASSWORD from local environment>':body.password}:{})})}\n\`\`\`\n`;
 snippet+=`\n\`\`\`http\n${headers}\n\n${data===null?'':JSON.stringify(redact(data))}\n\`\`\`\n`;records.push(snippet);return data;
}
try{
 await connectDatabase();
 const one=await login('reader1@example.com','READER_ONE_TOKEN'),two=await login('reader2@example.com','READER_TWO_TOKEN'),admin=await login(process.env.ADMIN_EMAIL||'admin@example.com','ADMIN_TOKEN');
 const author=await Author.findOne(),other=await Book.findOne({owner:two.user.id});const suffix=Date.now(),email=`evidence-${suffix}@example.com`,extraEmail=`role-${suffix}@example.com`;
 const first=curl('Register a normal user with no hash','/api/auth/register',201,{method:'POST',body:{email,password}});evidenceUsers.push(first.id);
 const second=curl('Registration ignores an extra admin role','/api/auth/register',201,{method:'POST',body:{email:extraEmail,password,role:'admin'}});evidenceUsers.push(second.id);
 curl('Duplicate email from the unique index','/api/auth/register',409,{method:'POST',body:{email:email.toUpperCase(),password}});
 curl('Invalid email','/api/auth/register',400,{method:'POST',body:{email:'not-an-email',password}});
 curl('Too short password','/api/auth/register',400,{method:'POST',body:{email:'short@example.com',password:'short'}});
 const session=curl('Successful login returns token and public user','/api/auth/login',200,{method:'POST',body:{email,password}});labels.set(session.token,'EVIDENCE_USER_TOKEN');
 curl('Wrong password','/api/auth/login',401,{method:'POST',body:{email,password:'wrong-password'}});
 curl('Unknown email has the same response','/api/auth/login',401,{method:'POST',body:{email:`missing-${suffix}@example.com`,password:'wrong-password'}});
 curl('Current user with token','/api/me',200,{token:session.token});curl('Current user without token','/api/me',401);
 const parts=session.token.split('.'),changed=JSON.parse(Buffer.from(parts[1],'base64url').toString());changed.role='admin';
 const tampered=[parts[0],Buffer.from(JSON.stringify(changed)).toString('base64url'),parts[2]].join('.');labels.set(tampered,'TAMPERED_TOKEN');
 curl('Role changed without re-signing the token','/api/me',401,{token:tampered});
 const expired=jwt.sign({sub:first.id,role:'user'},process.env.JWT_SECRET,{algorithm:'HS256',expiresIn:-1});labels.set(expired,'EXPIRED_TOKEN');
 curl('Expired signed token','/api/me',401,{token:expired});
 curl('Another users book is 404','/api/books/'+other.id,404,{token:one.token});
 createdBook=curl('Body owner is ignored on creation','/api/books',201,{method:'POST',token:one.token,body:{title:`Ownership evidence ${suffix}`,author:author.id,year:2020,owner:two.user.id}});
 curl('Normal user cannot delete an author','/api/authors/'+author.id,403,{method:'DELETE',token:one.token});
 const unused=curl('Normal user may add a shared author','/api/authors',201,{method:'POST',token:one.token,body:{name:`Unused evidence author ${suffix}`}});
 curl('Admin deletes an unused author','/api/authors/'+unused.id,204,{method:'DELETE',token:admin.token});
 curl('First users private statistics','/api/stats',200,{token:one.token});curl('Second users different statistics','/api/stats',200,{token:two.token});
 curl('Owned filtered page and total count','/api/books?read=true&limit=1&page=1',200,{token:one.token});
 curl('Remove the temporary book','/api/books/'+createdBook.id,204,{method:'DELETE',token:one.token});createdBook=null;
 const metrics={capturedAt:new Date().toISOString(),hashing:{},loginTiming:{},tampering:{responseStatus:401,decodeRole:jwt.decode(tampered).role,explanation:'decode reads the forged claim; authorization uses verified HS256 tokens instead.'}};
 for(const cost of [10,14]){const measurements=[];for(let i=0;i<3;i++){const start=performance.now();await bcrypt.hash(password,cost);measurements.push(Number((performance.now()-start).toFixed(2)));}metrics.hashing[cost]={milliseconds:measurements,meanMs:Number((measurements.reduce((a,b)=>a+b,0)/measurements.length).toFixed(2))};}
 for(const [label,address] of [['wrongPassword','reader1@example.com'],['unknownEmail',`missing-${suffix}@example.com`]]){
  const samples=[];let body,challenge;
  for(let i=0;i<6;i++){const start=performance.now(),r=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:address,password:'wrong-password'})});body=await r.json();challenge=r.headers.get('www-authenticate');samples.push(Number((performance.now()-start).toFixed(2)));if(r.status!==401)throw new Error('Timing experiment must fail authentication');}
  metrics.loginTiming[label]={milliseconds:samples,meanMs:Number((samples.reduce((a,b)=>a+b,0)/samples.length).toFixed(2)),body,challenge};
 }
 await writeFile(new URL('../evidence/experiments.json',import.meta.url),JSON.stringify(metrics,null,2));
 await writeFile(new URL('../evidence/curl.md',import.meta.url),'# Actual curl evidence\n\nCaptured against the running API. Passwords, bearer values and the login token are replaced with labelled placeholders. Other status lines, headers and response fields are preserved. Content-Length is the original length before token redaction. The displayed --data-binary @- reads the shown JSON from stdin; use your private environment values when repeating these requests.\n\n'+records.join('\n'));
 console.log(`Captured ${records.length} curl responses and actual hashing/login measurements. Private values were not printed.`);
}finally{if(createdBook)await Book.deleteOne({_id:createdBook.id});if(evidenceUsers.length)await User.deleteMany({_id:{$in:evidenceUsers}});await mongoose.disconnect();}
