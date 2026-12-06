import { getCurrentUser } from '../../../lib/current-user';
import { getDb } from '../../../db';
import { clubs, members } from '../../../db/schema';
import { and, eq } from 'drizzle-orm';
export async function GET() {
 const u=await getCurrentUser(); if(!u)return Response.json({error:'Sign in to save your circle.'},{status:401});
 const db=getDb(); const ms=await db.select().from(members).where(eq(members.user,u.userId));
 const out=[]; for(const m of ms){const [c]=await db.select().from(clubs).where(eq(clubs.id,m.club));if(c)out.push({...c,data:JSON.parse(c.data),members:await db.select({id:members.user,name:members.name}).from(members).where(eq(members.club,c.id))});}
 return Response.json({user:{id:u.userId,name:u.fullName||'You'},clubs:out});
}
export async function POST(req:Request){
 const origin=req.headers.get('origin');if(origin&&new URL(origin).host!==req.headers.get('host'))return Response.json({error:'Please use this app to make changes.'},{status:403});
 const u=await getCurrentUser(); if(!u)return Response.json({error:'Sign in to continue.'},{status:401});
 try {const p:any=await req.json();const db=getDb();
 if(p.action==='create') {const id=crypto.randomUUID(),code=crypto.randomUUID().replaceAll('-','');const name=String(p.name||'Our lovely liabilities').trim().slice(0,70); const data={name,missions:[],nomination:null,activity:[],roast:'Medium',paused:false};await db.transaction(async tx=>{await tx.insert(clubs).values({id,owner:u.userId,code,data:JSON.stringify(data)});await tx.insert(members).values({id:id+u.userId,club:id,user:u.userId,name:String(p.memberName||u.fullName||'Friend').slice(0,40)})});return Response.json({ok:true,code});}
 if(p.action==='join'){const [c]=await db.select().from(clubs).where(eq(clubs.code,String(p.code)));if(!c)return Response.json({error:'That invite could not be found.'},{status:404});await db.insert(members).values({id:c.id+u.userId,club:c.id,user:u.userId,name:String(p.memberName||u.fullName||'Friend').slice(0,40)}).onConflictDoNothing();return Response.json({ok:true});}
 const [c]=await db.select().from(clubs).where(eq(clubs.id,String(p.id)));const [m]=await db.select().from(members).where(and(eq(members.club,String(p.id)),eq(members.user,u.userId)));if(!c||!m)return Response.json({error:'This circle is private.'},{status:403});const d=JSON.parse(c.data);const all=await db.select().from(members).where(eq(members.club,c.id));
 if(p.action==='mission'){if(!all.some(x=>x.user===p.assignee))throw Error('Choose someone in your circle.');if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!p.title?.trim())throw Error('Add a mission and date.');d.missions.push({id:crypto.randomUUID(),title:String(p.title).slice(0,140),person:String(p.person||'Your friend').slice(0,60),date:p.date,kind:p.kind,assignee:p.assignee,done:false,snoozedUntil:null});}
 else if(p.action==='nominate'){if(!all.some(x=>x.user===p.target))throw Error('Choose a member.');d.nomination={user:p.target,accepted:false};}
 else if(p.action==='accept'){if(d.nomination?.user!==u.userId)throw Error('Only the nominee can accept.');d.nomination.accepted=true;}
 else if(p.action==='decline'){if(d.nomination?.user!==u.userId)throw Error('Only the nominee can decline.');d.nomination=null;}
 else if(p.action==='settings'){if(c.owner!==u.userId)throw Error('Only the circle creator can change settings.');d.roast=['Gentle','Medium','Extra crispy'].includes(p.roast)?p.roast:'Medium';}
 else if(p.action==='pause'){d.paused=!d.paused;}
 else {const mission=d.missions.find((x:any)=>x.id===p.mission);if(!mission)throw Error('Mission not found.');if(p.action==='done'||p.action==='snooze'){if(mission.assignee!==u.userId)throw Error('Only the assigned friend can update this mission.');if(p.action==='done')mission.done=!mission.done;else mission.snoozedUntil=new Date(Date.now()+86400000).toISOString();}else if(p.action==='nudge'){if(d.paused)throw Error('Nudges are paused. Give your friends some breathing room.');const recent=d.activity.find((x:any)=>x.mission===mission.id&&x.user===u.userId&&Date.now()-x.at<3600000);if(recent)throw Error('One nudge per hour. Let it marinate.');d.activity.unshift({id:crypto.randomUUID(),mission:mission.id,user:u.userId,name:m.name,at:Date.now(),text:'A loving nudge for: '+mission.title});d.activity=d.activity.slice(0,50);}else throw Error('Unknown action.');}
 const updated=await db.update(clubs).set({data:JSON.stringify(d),revision:c.revision+1}).where(and(eq(clubs.id,c.id),eq(clubs.revision,c.revision))).returning();if(!updated.length)return Response.json({error:'Your circle just changed. Please try again.'},{status:409});return Response.json({ok:true});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Could not save. Please try again.'},{status:400});}
}
