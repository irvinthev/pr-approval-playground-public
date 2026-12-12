const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const root=['index.html','field-guide-v2.html'];
for(const file of [...root,'v2/sdlc-assessment.html']){
 test(file+' uses scoped intake and bounded live pilot conditions',()=>{
   const html=read(file);
   const block=html.match(/<details[^>]*id="autonomy-intake-v021"[\s\S]*?<\/details>/)?.[0];
   assert.ok(block);
   assert.match(block,/downstream path too/);
   assert.match(block,/low-risk label is not evidence of eligibility/);
   assert.match(block,/unresolved mandatory prerequisites block the affected live authority/);
   const link=block.match(/href="([^"]*autonomy-assessment-record\.md)" download/)?.[1];
   assert.ok(link);
   assert.ok(fs.existsSync(path.resolve(__dirname,'..',path.dirname(file),link)));
 });
}
for(const file of [...root,'v2/assurance.html']){
 test(file+' separates historical decision evidence and assessment conclusions',()=>{
   const html=read(file);
   const block=html.match(/<section[^>]*id="decision-reconstruction-v021"[\s\S]*?<\/section>/)?.[0];
   assert.ok(block);
   for(const term of ['unique decision ID','actual decision-maker','timestamp','material contextual input references','incorrect billing','insufficient evidence','not assessed','management authorization'])assert.ok(block.includes(term),term);
   assert.match(block,/not sustained operating assurance/);
   const link=block.match(/href="([^"]*autonomy-assessment-record\.md)" download/)?.[1];
   assert.ok(link);
   assert.ok(fs.existsSync(path.resolve(__dirname,'..',path.dirname(file),link)));
 });
}
test('Single working record retains all six steps and distinguishes evidence from authorization',()=>{
 const record=read('docs/autonomy-assessment-record.md');
 for(const term of ['Understand the capability','Establish permissible autonomy','Assess risk and consequences','Evaluate safeguards and validate assertions','Conclude and govern ongoing reliance','Unique decision ID','timestamp','material context references','not assessed','Actual management authorization','No failed or unresolved mandatory pilot prerequisite','Change impact: before/after versions'])assert.ok(record.includes(term),term);
 assert.match(record,/not a certification, risk score, management authorization or independent assurance opinion/);
});
