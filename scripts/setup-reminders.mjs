import {readFileSync,writeFileSync,existsSync,chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import * as webpush from 'web-push';
const path='.env.local';let contents=existsSync(path)?readFileSync(path,'utf8'):'';const keys=webpush.generateVAPIDKeys();
const values={CRON_SECRET:randomBytes(32).toString('hex'),VAPID_PUBLIC_KEY:keys.publicKey,VAPID_PRIVATE_KEY:keys.privateKey};
for(const [key,value] of Object.entries(values)){const pattern=new RegExp('^'+key+'=(.*)$','m'),match=contents.match(pattern);if(match&&match[1].trim())continue;if(match)contents=contents.replace(pattern,key+'='+value);else contents+='\n'+key+'='+value;}
if(!/^VAPID_SUBJECT=/m.test(contents))contents+='\nVAPID_SUBJECT=\n';
writeFileSync(path,contents);chmodSync(path,0o600);
console.log('Missing reminder secrets generated in .env.local. Existing values were preserved. Set VAPID_SUBJECT to your contact mailto: address or public HTTPS site; restart the dev server. No secret values were printed.');
