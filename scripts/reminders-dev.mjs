import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
if(!process.env.CRON_SECRET)throw Error('Run npm run reminders:setup first.');
const origin=process.env.BETTER_AUTH_URL||'http://localhost:5173';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('This development runner only calls a local server. Use the production scheduler for hosted runs.');
let running=false;async function run(){if(running)return;running=true;try{const r=await fetch(origin+'/api/cron/reminders',{headers:{Authorization:'Bearer '+process.env.CRON_SECRET},signal:AbortSignal.timeout(55000)});if(!r.ok)throw Error('Reminder worker returned '+r.status);const j=await r.json();console.log('Local reminder run:',{queued:j.queued,sent:j.sent,failed:j.failed,pushConfigured:j.pushConfigured})}catch(e){console.error(e.message)}finally{running=false}}
await run();setInterval(run,15*60*1000);
