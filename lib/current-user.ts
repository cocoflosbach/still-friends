import 'server-only';
import {headers} from 'next/headers';
import {getAuth,authConfigured} from './auth';
export async function getCurrentUser(){if(!authConfigured())return null;const s=await getAuth().api.getSession({headers:await headers()});return s?{userId:s.user.id,displayName:s.user.name,email:s.user.email,fullName:s.user.name}:null;}
