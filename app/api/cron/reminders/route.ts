import {timingSafeEqual,createHash} from 'node:crypto';
import {getDb} from '../../../../db';
import {clubs,members,notifications,pushSubscriptions} from '../../../../db/schema';
import {and,eq,inArray,lt} from 'drizzle-orm';
import {gameOf} from '../../../../lib/friendship-game';
import {planReminders,quietNow} from '../../../../lib/reminder-planner';
import {pushConfigured,sendPush,safePushEndpoint} from '../../../../lib/push';
export const runtime='nodejs';export const maxDuration=60;
export async function GET(req:Request){const secret=process.env.CRON_SECRET,actual=req.headers.get('authorization')||'',expected=`Bearer ${secret}`;if(!secret||!timingSafeEqual(createHash('sha256').update(actual).digest(),createHash('sha256').update(expected).digest()))return Response.json({error:'Not authorised.'},{status:401});const db=getDb(),now=new Date();let queued=0,sent=0,failed=0;const all=await db.select().from(clubs).limit(201);if(all.length>200)return Response.json({error:'Pilot group limit reached. Expand the scheduler before adding more circles.'},{status:503});
 for(const c of all){const data=JSON.parse(c.data),g=gameOf(data);const list=await db.select({id:members.user,name:members.name}).from(members).where(eq(members.club,c.id));
 const planned=planReminders(data,list,now);const activeIds=new Set(planned.map(n=>createHash('sha256').update(c.id+':'+n.key).digest('hex')));for(const n of planned){const id=createHash('sha256').update(c.id+':'+n.key).digest('hex');const rows=await db.insert(notifications).values({id,user:n.user,club:c.id,title:n.title,body:n.body}).onConflictDoNothing().returning({id:notifications.id});queued+=rows.length;}
 if(!pushConfigured()||data.paused)continue;
 // Reclaim expired leases; failed sends retry with an hour between attempts.
 await db.update(notifications).set({pushState:'pending'}).where(and(eq(notifications.club,c.id),eq(notifications.pushState,'sending'),lt(notifications.updatedAt,new Date(+now-300000))));
 const pending=await db.select().from(notifications).where(and(eq(notifications.club,c.id),inArray(notifications.pushState,['pending','failed']))).limit(30);
 for(const n of pending){if(!activeIds.has(n.id)||!list.some(m=>m.id===n.user)){await db.update(notifications).set({pushState:'cancelled'}).where(eq(notifications.id,n.id));continue;}const profile=g.profiles[n.user];if(!profile||profile.paused||quietNow(profile,now)||n.attempts>=3||(n.pushState==='failed'&&+now-+n.updatedAt<3600000))continue;
 // Drop stale reminders instead of delivering yesterday's "today".
 if(+now-+n.createdAt>24*3600000){await db.update(notifications).set({pushState:'expired'}).where(eq(notifications.id,n.id));continue}
 const devices=await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.user,n.user));if(!devices.length)continue;const claimed=await db.update(notifications).set({pushState:'sending',updatedAt:now,attempts:n.attempts+1}).where(and(eq(notifications.id,n.id),eq(notifications.pushState,n.pushState))).returning({id:notifications.id});if(!claimed.length)continue;let ok=false,error=false;
 for(const device of devices){if(!safePushEndpoint(device.endpoint))continue;try{await sendPush(JSON.parse(device.subscription),{id:n.id,title:n.title,body:n.body});ok=true;sent++;}catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id,device.id));else{error=true;failed++}}}
 await db.update(notifications).set({pushState:error?'failed':ok?'sent':'expired',updatedAt:new Date()}).where(eq(notifications.id,n.id));
 }
 }
 return Response.json({queued,sent,failed,pushConfigured:pushConfigured()});
}
