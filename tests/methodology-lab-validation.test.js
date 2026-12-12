const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
for(const file of ['index.html','field-guide-v2.html']){
 test(file+' reuses the existing lab for bounded evidence exercises',()=>{
   const html=read(file);
   const start=html.indexOf('id="fg-reconstruction-exercise"');
   const end=html.indexOf('Why these seven stages?',start);
   assert.ok(start>html.indexOf('id="fg-follow-mode"')&&end>start&&end<html.indexOf('id="fg-proposal-mode"'));
   const block=html.slice(start,end);
   assert.equal((block.match(/Inspect the interpretation/g)||[]).length,4);
   for(const term of ['insufficient evidence','Population reconciliation: contradicted','Business outcome: contradicted','Legitimate transformation','not a browser execution','not a measured detection rate'])assert.ok(block.includes(term),term);
   for(const link of ['./continuous-monitoring.html#population-lesson-title','./auditor-view.html#worked-examples','./docs/practitioner-validation-packets.md','./docs/autonomy-assessment-record.md']){
     assert.ok(block.includes('href="'+link+'"'),link);
     const [target,fragment]=link.split('#');
     assert.ok(fs.existsSync(path.resolve(__dirname,'..',target)),link);
     if(fragment)assert.ok(read(target).includes('id="'+fragment+'"'),link);
   }
 });
}
test('Practitioner packet is separate from worked answers and records review limitations',()=>{
 const s=read('docs/practitioner-validation-packets.md');
 for(const title of ['P1 — Drafting assistant','P2 — Shared pricing library','P3 — Automated production remediation','actual elapsed time','no worked conclusions','unfamiliar reviewer actually returns a record'])assert.ok(s.includes(title),title);
 assert.doesNotMatch(s,/expected conclusion|answer key/i);
 assert.match(s,/one previously queued task executes after effective suspension/);
});
test('Engineering reference preserves locally scrollable tables with shrinkable mobile grid tracks',()=>{
 const s=read('v2/nondeterministic-audit.html');
 assert.match(s,/\.columns>\*\{min-width:0\}/);
 assert.match(s,/\.table-wrap\{max-width:100%;min-width:0;overflow-x:auto/);
 assert.match(s,/\.grid,\.grid\.two,\.columns\{grid-template-columns:minmax\(0,1fr\)/);
});
