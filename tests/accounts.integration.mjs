// Run against npm run dev. Creates isolated test users and removes them afterward.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import nextEnv from '@next/env';
import pg from 'pg';
nextEnv.loadEnvConfig(process.cwd());
const base='http://localhost:5173',users=[],clubIds=[];
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
async function call(path,body,cookie='',origin=base,extra={}){return fetch(base+path,{headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{}),...extra},...(body?{method:'POST',body:JSON.stringify(body)}:{})})}
async function account(name){const email=`sf-test-${randomUUID()}@example.test`;const password=randomBytes(24).toString('hex');const r=await call('/api/auth/sign-up/email',{name,email,password});const j=await r.json();assert.equal(r.status,200,j.message);users.push(j.user.id);const cookie=r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');assert.ok(cookie);return {id:j.user.id,cookie,email,password}}
try{
 assert.equal((await call('/')).status,200);assert.equal((await call('/sign-in')).status,200);
 assert.equal((await call('/api/club')).status,401);
 assert.equal((await call('/api/personal',undefined,'',base,{'oai-authenticated-user-id':'local_seedy','oai-authenticated-user-email':'fake@example.test'})).status,401);
 const alice=await account('Test Alice'),bob=await account('Test Bob'),outsider=await account('Test outsider');
 const login=await call('/api/auth/sign-in/email',{email:alice.email,password:alice.password});assert.equal(login.status,200);
 const created=await call('/api/club',{action:'create',name:'Integration test circle',memberName:'Alice'},alice.cookie);assert.equal(created.status,200);const {code}=await created.json();
 let j=await (await call('/api/club',undefined,alice.cookie)).json();const club=j.clubs[0];clubIds.push(club.id);assert.equal(club.data.name,'Integration test circle');
 assert.equal((await call('/api/club',{action:'join',code,memberName:'Bob'},bob.cookie)).status,200);
 assert.equal((await call('/api/club',{action:'nominate',id:club.id,target:bob.id},alice.cookie)).status,200);
 assert.equal((await call('/api/club',{action:'accept',id:club.id},alice.cookie)).status,400);
 assert.equal((await call('/api/club',{action:'accept',id:club.id},bob.cookie)).status,200);
 assert.equal((await call('/api/club',{action:'mission',id:club.id,title:'Show up',person:'A friend',date:'2026-12-12',kind:'Birthday',assignee:bob.id},alice.cookie)).status,200);
 assert.equal((await call('/api/club',{action:'pause',id:club.id},outsider.cookie)).status,403);
 const payload={title:'Private birthday',person:'Private friend',date:'2026-12-12',kind:'Birthday',source:'message'};
 assert.equal((await call('/api/personal',payload,alice.cookie,'https://unrelated.example')).status,403);
 assert.equal((await call('/api/personal',{...payload,date:'2026-02-30'},alice.cookie)).status,400);
 assert.equal((await call('/api/personal',payload,alice.cookie)).status,200);
 j=await (await call('/api/personal',undefined,alice.cookie)).json();const date=j.dates[0];assert.ok(date.private);
 assert.deepEqual((await (await call('/api/personal',undefined,bob.cookie)).json()).dates,[]);
 assert.equal((await call('/api/personal',{action:'done',id:date.id},bob.cookie)).status,404);
 assert.equal((await call('/api/personal',{action:'delete',id:date.id},bob.cookie)).status,200);
 assert.equal((await (await call('/api/personal',undefined,alice.cookie)).json()).dates.length,1);
 assert.equal((await call('/api/personal',{action:'done',id:date.id},alice.cookie)).status,200);
 assert.equal((await (await call('/api/personal',undefined,alice.cookie)).json()).dates[0].done,true);
 const g={...payload,source:'google',sourceKey:'integration:test-event',details:'{}'};
 for(let i=0;i<2;i++)assert.equal((await call('/api/personal',g,alice.cookie)).status,200);
 assert.equal((await (await call('/api/personal',undefined,alice.cookie)).json()).dates.length,2);
 assert.equal((await call('/api/personal',g,bob.cookie)).status,200);
 assert.equal((await (await call('/api/personal',undefined,bob.cookie)).json()).dates.length,1);
 assert.equal((await (await call('/api/google',undefined,alice.cookie)).json()).configured,false);
 assert.equal((await call('/api/auth/sign-out',{},alice.cookie)).status,200);
 assert.equal((await call('/api/personal',undefined,alice.cookie)).status,401);
 console.log('PASS: local sign-up/sign-in/sign-out, no header spoofing, group create/join/nomination consent, outsider rejection, private date isolation, completion, validation, deduplication and Google setup status.');
}finally{
 for(const id of clubIds)await pool.query('DELETE FROM clubs WHERE id=$1',[id]);
 for(const id of users)await pool.query('DELETE FROM auth_user WHERE id=$1',[id]);
 await pool.end();
}
