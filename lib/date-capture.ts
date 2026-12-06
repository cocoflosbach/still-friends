export type Suggestion={title:string;person:string;date:string;kind:string;source:string;sourceKey?:string;details?:string;note?:string};
export function localDate(d:Date){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
export function validDate(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00');return !isNaN(+d)&&localDate(d)===s}
// Deliberately conservative: suggestions are reviewed, never silently scheduled.
export function captureMessage(text:string,now=new Date()):Suggestion{
 const lower=text.toLowerCase();let date='',note='Please choose the exact date. We could not confidently find one.';
 const iso=text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
 if(iso&&validDate(iso[1])){date=iso[1];note='Found an explicit date. Confirm the person, occasion and date.'}
 else if(/\b(day after tomorrow|tomorrow|today)\b/.test(lower)){const match=lower.match(/\b(day after tomorrow|tomorrow|today)\b/)![1];const d=new Date(now);d.setDate(d.getDate()+({'today':0,'tomorrow':1,'day after tomorrow':2}[match]||0));date=localDate(d);note='Relative date interpreted from today on this device. If the message is older, correct it.'}
 else {const months='january february march april may june july august september october november december'.split(' ');const m=lower.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/)||lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(\d{4}))?\b/);
 if(m){const month=months.indexOf(isNaN(Number(m[1]))?m[1]:m[2]);const day=Number(isNaN(Number(m[1]))?m[2]:m[1]);let year=Number(m[3]||now.getFullYear());let d=new Date(year,month,day,12);if(!m[3]&&localDate(d)<localDate(now))d=new Date(++year,month,day,12);if(d.getMonth()===month&&d.getDate()===day){date=localDate(d);note=m[3]?'Found an explicit date. Please review.':'Year inferred as the next occurrence. Please confirm.'}}
 else {const w=lower.match(/\b(?:(next|this)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);if(w){const index=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'].indexOf(w[2]);const d=new Date(now);let delta=(index-d.getDay()+7)%7;if(w[1]==='next'&&delta===0)delta=7;d.setDate(d.getDate()+delta);date=localDate(d);note='Weekday interpreted as the upcoming occurrence. “Next” can be ambiguous—please confirm.'}}}
 const kind=/\bbirthday\b/.test(lower)?'Birthday':/\b(interview|check.?in|how are|new job)\b/.test(lower)?'Check-in':'Promise';
 return {title:kind==='Birthday'?'Show up for their birthday':kind==='Check-in'?'Check in like you mean it':'A good intention, with a date',person:'',date,kind,source:'message',note};
}
