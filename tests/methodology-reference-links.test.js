const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const records=JSON.parse(read('v2/sdlc-risk-data.js').match(/window.SDLCRiskRecords=(\[[\s\S]*?\]);/)[1]);
const ids=new Set(records.map(r=>r.id));
const assurance=read('v2/assurance.html');
let baseline;
for(const file of ['index.html','field-guide-v2.html']){
 test(file+' related risk and assurance links resolve to the retained catalog',()=>{
   const s=read(file);
   const links=[...s.matchAll(/data-related-risk="(RR-\d+)"[^>]*>([\s\S]*?)<\/p>/g)];
   assert.equal(links.length,16);
   assert.equal(new Set(links.map(m=>m[1])).size,16);
   const mapping=links.map(m=>[m[1],[...m[2].matchAll(/href="\.\/v2\/risk-control-library\.html#(R\d+)"/g)].map(x=>x[1])]);
   for(const [id,targets] of mapping)assert.ok(targets.length&&targets.every(x=>ids.has(x)),id);
   if(baseline)assert.deepEqual(mapping,baseline);else baseline=mapping;
   assert.equal(ids.size,21);
   assert.match(s,/not equivalence, complete coverage or verified control applicability/);
   assert.match(links.find(m=>m[1]==='RR-15')[2],/Partial:.*no exact current R record/);
   const as=[...s.matchAll(/data-related-assurance="(AS-\d+)" href="\.\/v2\/assurance\.html#(AS-\d+)"/g)];
   assert.equal(as.length,8);
   assert.equal(new Set(as.map(m=>m[1])).size,8);
   for(const [,id,target] of as){assert.equal(id,target);assert.ok(assurance.includes('id="'+id+'"'))}
 });
}
