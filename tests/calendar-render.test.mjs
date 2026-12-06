import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import ts from 'typescript';
import {formatCalendarDate,shiftDate,daysBetween} from '../lib/calendar-display.ts';
test('date-only labels and arithmetic have explicit, stable semantics',()=>{
 assert.equal(formatCalendarDate('2026-11-01','full'),'Sunday, 1 November 2026');
 assert.equal(formatCalendarDate('2026-11-01','month'),'November 2026');
 assert.equal(shiftDate('2026-12-31',1),'2027-01-01');
 assert.equal(daysBetween('2026-03-07','2026-03-09'),2);
 assert.equal(daysBetween('2026-11-02','2026-11-01'),-1);
});
test('calendar HTML matches across server/client locales and time zones',()=>{
 mkdirSync('work',{recursive:true});const dir=mkdtempSync(resolve('work/calendar-regression-'));
 try{
  const compile=(file)=>ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  writeFileSync(join(dir,'display.mjs'),compile('lib/calendar-display.ts'));
  writeFileSync(join(dir,'calendar.mjs'),compile('components/friendship/calendar.tsx').replace('../../lib/calendar-display','./display.mjs'));
  const source=`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Calendar from ${JSON.stringify(pathToFileURL(join(dir,'calendar.mjs')).href)};console.log(renderToStaticMarkup(React.createElement(Calendar,{today:'2026-11-01',missions:[{id:'1',title:'Birthday effort',person:'Amara',date:'2026-11-01',kind:'Birthday',assignee:'me',done:false}],me:'me',onAdd:()=>{},onDone:()=>{},busy:false})));`;
  const results=[['UTC','en_US.UTF-8'],['Pacific/Kiritimati','en_GB.UTF-8'],['America/Los_Angeles','de_DE.UTF-8']].map(([TZ,LANG])=>{const r=spawnSync(process.execPath,['--input-type=module','-e',source],{env:{...process.env,TZ,LANG},encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout});
  assert.match(results[0],/Sunday, 1 November 2026, 1 mission, birthday mission/);
  assert.equal(results[1],results[0]);assert.equal(results[2],results[0]);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
