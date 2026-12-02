import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../..',import.meta.url)),dir=await mkdtemp(join(tmpdir(),'studytrack-process-'));
const probe=net.createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
const base=`http://127.0.0.1:${port}`;let child;const logs=[];
async function start(){
 child=spawn(process.execPath,['server.js'],{cwd:root+'/server',env:{...process.env,PORT:String(port),DB_FILE:join(dir,'test.sqlite')},stdio:['ignore','pipe','pipe']});child.stdout.on('data',d=>logs.push(d.toString()));child.stderr.on('data',d=>logs.push(d.toString()));
 for(let i=0;i<60;i++){try{const r=await fetch(base+'/api/courses');if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,50));}
 throw new Error('Server not ready: '+logs.join(''));
}
async function stop(){const p=child;child=null;if(!p)return;const exited=once(p,'exit');p.kill('SIGTERM');const timer=setTimeout(()=>p.kill('SIGKILL'),3000);await exited;clearTimeout(timer);}
async function request(path,method='GET',body){const r=await fetch(base+path,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};}
try{
 await start();const course=await request('/api/courses','POST',{code:'RESTART101',title:'Persistence check'});assert.equal(course.status,201);
 const task=await request('/api/tasks','POST',{courseId:course.body.id,title:'Keep after restart',dueDate:'2026-12-07',priority:'High'});assert.equal(task.status,201);
 await stop();await start();const courses=await request('/api/courses'),tasks=await request('/api/tasks');assert.equal(courses.body[0].code,'RESTART101');assert.equal(tasks.body[0].title,'Keep after restart');
 const result={passed:true,checks:['real server process stopped and restarted','same SQLite file retained course and task','HTTP API available after restart'],courseCount:courses.body.length,taskCount:tasks.body.length,logs};
 await writeFile(root+'/docs/evidence/server-restart.json',JSON.stringify(result,null,2));console.log('Real process restart check passed.');
}finally{await stop();await rm(dir,{recursive:true,force:true});}
