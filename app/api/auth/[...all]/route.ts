import {getAuth,authConfigured} from '../../../../lib/auth';
export const runtime='nodejs';
export async function GET(req:Request){if(!authConfigured())return Response.json({error:'Sign-in setup is not complete.'},{status:503});return getAuth().handler(req);}
export async function POST(req:Request){if(!authConfigured())return Response.json({error:'Sign-in setup is not complete.'},{status:503});return getAuth().handler(req);}
