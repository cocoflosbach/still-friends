import {getCurrentUser} from '../../../lib/current-user';
import {getDb} from '../../../db';
import {clubs,members} from '../../../db/schema';
import {and,eq} from 'drizzle-orm';
import {applyGameAction,GameError} from '../../../lib/friendship-game';
export async function POST(req:Request){
 const u=await getCurrentUser();if(!u)return Response.json({error:'Sign in to join your people.'},{status:401});
 if(req.headers.get('origin')&&new URL(req.headers.get('origin')!).host!==req.headers.get('host'))return Response.json({error:'Please make changes inside the app.'},{status:403});
 try{const p=await req.json();const db=getDb();const [c]=await db.select().from(clubs).where(eq(clubs.id,String(p.id)));const list=c?await db.select({id:members.user,name:members.name}).from(members).where(eq(members.club,c.id)):[];if(!c||!list.some(m=>m.id===u.userId))return Response.json({error:'This circle is private.'},{status:403});const data=applyGameAction(JSON.parse(c.data),p,u.userId,list,c.owner);const rows=await db.update(clubs).set({data:JSON.stringify(data),revision:c.revision+1}).where(and(eq(clubs.id,c.id),eq(clubs.revision,c.revision))).returning({id:clubs.id});if(!rows.length)return Response.json({error:'Your circle just changed. Refresh and try again.'},{status:409});return Response.json({ok:true});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Could not save.'},{status:e instanceof GameError?e.status:400})}
}
