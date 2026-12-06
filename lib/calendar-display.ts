// Date-only values must not inherit the server or browser's locale/time zone.
export function localDateKey(date:Date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
export function shiftDate(key:string,days:number){const date=new Date(key+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);}
export function daysBetween(from:string,to:string){return Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000);}
export function formatCalendarDate(key:string,style:'month'|'full'|'short'){
 const options:Intl.DateTimeFormatOptions=style==='month'?{month:'long',year:'numeric'}:style==='full'?{dateStyle:'full'}:{weekday:'long',month:'short',day:'numeric'};
 return new Intl.DateTimeFormat('en-GB',{...options,timeZone:'UTC'}).format(new Date(key+'T12:00:00Z'));
}
