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
 // End-to-end friendship game through real authenticated routes.
 async function game(action,values={},who=alice){return call('/api/game',{id:club.id,action,...values},who.cookie)}
 const intro={intro:'Great people, occasionally distracted',superpower:'Showing up',roast:'Medium',persona:'Busy Bee',timeZone:'UTC',quietStart:22,quietEnd:8};
 assert.equal((await game('intro',intro)).status,200);assert.equal((await game('intro',intro,bob)).status,200);
 assert.equal((await game('intro',intro,outsider)).status,403);
 assert.equal((await game('rule-propose',{description:'Organise brunch',kind:'activity',graceDays:1})).status,200);
 let circle=(await (await call('/api/club',undefined,alice.cookie)).json()).clubs[0];
 assert.equal((await game('rule-accept',{rule:circle.data.game.rule.id},bob)).status,200);
 const future=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 assert.equal((await game('event-create',{title:'Integration graduation',person:'Joju',kind:'Graduation',date:future,timeZone:'UTC'})).status,200);
 circle=(await (await call('/api/club',undefined,alice.cookie)).json()).clubs[0];let event=circle.data.game.events[0];
 assert.equal((await game('task',{event:event.id,task:event.tasks[0].id})).status,403);
 assert.equal((await game('task',{event:event.id,task:event.tasks[0].id},bob)).status,200);
 assert.equal((await game('attendance',{event:event.id,value:'missed'},bob)).status,400);
 // Controlled test fixture: advance this test event into the past, without changing the system clock.
 circle=(await (await call('/api/club',undefined,alice.cookie)).json()).clubs[0];
 circle.data.game.events[0].date=new Date(Date.now()-4*86400000).toISOString().slice(0,10);
 await pool.query('UPDATE clubs SET data=$1, revision=revision+1 WHERE id=$2',[JSON.stringify(circle.data),club.id]);
 assert.equal((await game('invoice-issue',{event:event.id,due:future,note:'With love.'})).status,400);
 assert.equal((await game('attendance',{event:event.id,value:'missed'},bob)).status,200);
 assert.equal((await game('invoice-issue',{event:event.id,due:future,note:'With love.'})).status,200);
 circle=(await (await call('/api/club',undefined,alice.cookie)).json()).clubs[0];const invoice=circle.data.game.invoices[0];
 assert.equal((await game('invoice-respond',{invoice:invoice.id,value:'submit',response:'Brunch booked.'})).status,403);
 assert.equal((await game('invoice-respond',{invoice:invoice.id,value:'submit',response:'Brunch booked.'},bob)).status,200);
 assert.equal((await game('invoice-resolve',{invoice:invoice.id,value:'confirm'},bob)).status,403);
 assert.equal((await game('invoice-resolve',{invoice:invoice.id,value:'confirm'})).status,200);
 circle=(await (await call('/api/club',undefined,alice.cookie)).json()).clubs[0];assert.equal(circle.data.game.invoices[0].status,'redeemed');
 assert.equal((await call('/api/cron/reminders')).status,401);
 assert.equal((await call('/api/notifications')).status,401);
 assert.equal((await call('/api/notifications',undefined,alice.cookie)).status,200);
 assert.equal((await call('/api/push',undefined,alice.cookie)).status,200);
 if(process.env.CRON_SECRET){
  const twoDays=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
  assert.equal((await game('event-create',{title:'Worker test birthday',person:'Test friend',kind:'Birthday',date:twoDays,timeZone:'UTC'})).status,200);
  const run=()=>call('/api/cron/reminders',undefined,'',base,{Authorization:'Bearer '+process.env.CRON_SECRET});
  let worker=await run();assert.equal(worker.status,200);let job=await worker.json();assert.ok(job.queued>=2);
  worker=await run();assert.equal(worker.status,200);job=await worker.json();assert.equal(job.queued,0,'Repeat worker invocation must not duplicate reminders');
  const aliceNotes=(await (await call('/api/notifications',undefined,alice.cookie)).json()).notifications;
  const bobNotes=(await (await call('/api/notifications',undefined,bob.cookie)).json()).notifications;
  assert.ok(aliceNotes.some(n=>n.body.includes('Worker test birthday')));assert.ok(bobNotes.some(n=>n.body.includes('Worker test birthday')));
  assert.ok(aliceNotes.every(n=>n.user===alice.id));assert.ok(bobNotes.every(n=>n.user===bob.id));
  await call('/api/notifications',{id:aliceNotes[0].id},bob.cookie);
  const untouched=(await (await call('/api/notifications',undefined,alice.cookie)).json()).notifications.find(n=>n.id===aliceNotes[0].id);assert.equal(untouched.read,false);
 }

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
 console.log('PASS: local sign-up/sign-in/sign-out, no header spoofing, group create/join/nomination consent, outsider rejection, private date isolation, event preparation, consented invoices, redemption, notification access, validation, deduplication and Google setup status.');
}finally{
 for(const id of clubIds)await pool.query('DELETE FROM clubs WHERE id=$1',[id]);
 for(const id of users)await pool.query('DELETE FROM auth_user WHERE id=$1',[id]);
 await pool.end();
}
