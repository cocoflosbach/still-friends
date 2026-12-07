import {gameOf,dayInZone,shiftDay,reminderFor,type Profile} from './friendship-game.ts';
export function quietNow(profile:Profile,now:Date){const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:profile.timeZone,hour:'2-digit',hourCycle:'h23'}).format(now));const a=profile.quietStart,b=profile.quietEnd;return a===b?false:a<b?h>=a&&h<b:h>=a||h<b}
export function planReminders(data:any,members:{id:string;name:string}[],now=new Date()){
 const g=gameOf(data),out:{key:string;user:string;title:string;body:string}[]=[];if(data.paused)return out;
 for(const e of g.events){if(e.cancelled)continue;const day=dayInZone(now,e.timeZone);const lead=Math.round((Date.parse(e.date)-Date.parse(day))/86400000);
 if([7,2,0].includes(lead))for(const m of members){const profile=g.profiles[m.id];if(!profile||profile.paused||e.rsvp[m.id]==='no')continue;const role=m.id===e.assignee?'busy':m.id===e.organizer?'organizer':'friend';if(role==='busy'&&e.tasks.find(t=>t.lead===lead)?.done)continue;out.push({key:`event:${e.id}:${m.id}:${lead}`,user:m.id,title:role==='busy'?'Your people have entered the chat ♡':'A little group project called friendship',body:reminderFor(e,role,members.find(m=>m.id===e.assignee)?.name||'your busy friend',lead,profile.roast)})}
 if(day===shiftDay(e.date,1)&&!e.attendance[e.assignee]&&g.profiles[e.assignee]&&!g.profiles[e.assignee].paused)out.push({key:`attendance:${e.id}`,user:e.assignee,title:'The morning-after friendship audit',body:`How was ${e.title}? Confirm whether you made it. Your sidekick refuses to guess.`});
 }
 for(const i of g.invoices){if(['redeemed','waived'].includes(i.status))continue;const profile=g.profiles[i.recipient];if(!profile||profile.paused)continue;const day=dayInZone(now,profile.timeZone);if(day===i.due)out.push({key:`invoice:${i.id}:due`,user:i.recipient,title:'Friendship Accounts has a tiny follow-up',body:`${i.number} is due today. A redemption arc looks excellent on you.`});}
 return out;
}
