import nextEnv from '@next/env';
const {loadEnvConfig}=nextEnv;
import pg from 'pg';
import {drizzle} from 'drizzle-orm/node-postgres';
import {migrate} from 'drizzle-orm/node-postgres/migrator';
loadEnvConfig(process.cwd());
if(!process.env.DATABASE_URL)throw Error('Set DATABASE_URL in .env.local or your deployment environment.');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
try{await migrate(drizzle(pool),{migrationsFolder:'./drizzle'});console.log('PostgreSQL migrations applied.')}finally{await pool.end()}
