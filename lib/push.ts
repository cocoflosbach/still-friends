import 'server-only';
import * as webpush from 'web-push';
export function pushConfigured(){return !!(process.env.VAPID_PUBLIC_KEY&&process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT)}
export function safePushEndpoint(value:unknown){try{const u=new URL(String(value));return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&(u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname==='web.push.apple.com'||u.hostname.endsWith('.notify.windows.com'))}catch{return false}}
export async function sendPush(subscription:any,payload:{id:string;title:string;body:string}){if(!pushConfigured())throw Error('Push delivery is not configured.');return webpush.sendNotification(subscription,JSON.stringify({...payload,url:'/?clubhouse=1'}),{vapidDetails:{subject:process.env.VAPID_SUBJECT!,publicKey:process.env.VAPID_PUBLIC_KEY!,privateKey:process.env.VAPID_PRIVATE_KEY!},TTL:3600,timeout:8000})}
