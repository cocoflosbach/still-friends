import 'server-only';
import {Pool} from 'pg';
import {drizzle} from 'drizzle-orm/node-postgres';
import * as schema from './schema';
const globalDb=globalThis as unknown as {stillFriendsPool?:Pool};
export function databaseConfigured(){return !!process.env.DATABASE_URL;}
export function getPool(){
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL is required. See the project setup guide.');
 if(!globalDb.stillFriendsPool)globalDb.stillFriendsPool=new Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:20000,connectionTimeoutMillis:10000});
 return globalDb.stillFriendsPool;
}
export function getDb(){return drizzle(getPool(),{schema});}
