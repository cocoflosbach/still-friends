import 'server-only';
import {betterAuth} from 'better-auth';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import {getDb,databaseConfigured} from '../db';
import * as schema from '../db/schema';
export function authConfigured(){return databaseConfigured()&&!!process.env.BETTER_AUTH_SECRET&&!!process.env.BETTER_AUTH_URL;}
export function googleSignInConfigured(){return !!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET);}
function createAuth(){return betterAuth({appName:'Still Friends?',baseURL:process.env.BETTER_AUTH_URL,secret:process.env.BETTER_AUTH_SECRET,database:drizzleAdapter(getDb(),{provider:'pg',schema}),emailAndPassword:{enabled:process.env.NODE_ENV==='development',minPasswordLength:12},socialProviders:googleSignInConfigured()?{google:{clientId:process.env.GOOGLE_CLIENT_ID!,clientSecret:process.env.GOOGLE_CLIENT_SECRET!}}:{},account:{encryptOAuthTokens:true}});
}
let instance:ReturnType<typeof createAuth>|undefined;
export function getAuth():ReturnType<typeof createAuth>{
 if(!authConfigured())throw Error('Authentication needs DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL.');
 if(!instance)instance=createAuth();
 return instance;
}
