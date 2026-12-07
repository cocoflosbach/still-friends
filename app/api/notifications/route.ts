import {getCurrentUser} from '../../../lib/current-user';
import {getDb} from '../../../db';
import {notifications} from '../../../db/schema';
import {and,eq,desc} from 'drizzle-orm';
export async function GET(){const u=await getCurrentUser();if(!u)return Response.json({error:'Sign in first.'},{status:401});return Response.json({notifications:await getDb().select().from(notifications).where(eq(notifications.user,u.userId)).orderBy(desc(notifications.createdAt)).limit(100)},{headers:{'Cache-Control':'no-store'}})}
export async function POST(req:Request){const u=await getCurrentUser();if(!u)return Response.json({error:'Sign in first.'},{status:401});if(req.headers.get('origin')&&new URL(req.headers.get('origin')!).host!==req.headers.get('host'))return Response.json({error:'Invalid origin.'},{status:403});const p=await req.json();await getDb().update(notifications).set({read:true}).where(and(eq(notifications.id,String(p.id)),eq(notifications.user,u.userId)));return Response.json({ok:true})}
