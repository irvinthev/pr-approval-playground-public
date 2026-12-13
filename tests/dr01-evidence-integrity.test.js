const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root=path.join(__dirname,'..'), dir=path.join(root,'experiments','DR-01');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,file))).digest('hex');
test('DR-01 original protocol, runner and result bytes remain preserved',()=>{
 const hashes={
  'protocol.json':'b69add151a0df92d17e62f804a4b4bfb8c98bf83b7ad9976438633d695b2982b',
  'run.py':'2a4727824dee28fb53ead753ec4d37f420eee3bd69912393bee49bf9ce841626',
  'results.json':'53f67c2294616505d1187cca10a40ed283333d00446250c48c9fc575575cffaf',
  'execution.log':'99cae640e435529596d186adc21fbf4a2c7a87da7253a2f61df4c2035fceb20d'
 };
 for(const [file,expected] of Object.entries(hashes))assert.equal(hash(file),expected,file);
 const protocol=JSON.parse(fs.readFileSync(path.join(dir,'protocol.json'),'utf8'));
 const results=JSON.parse(fs.readFileSync(path.join(dir,'results.json'),'utf8'));
 assert.equal(results.length,14);
 assert.deepEqual(results.map(r=>[r.id,r.actual]),protocol.cases.map(c=>[c.id,c.expected]));
 assert.equal(results.filter(r=>r.naive_positive).length,13);
 assert.equal(results.filter(r=>r.structured_positive).length,3);
 // Integrity checks only; this Node test does not execute the Python experiment.
});
test('Both existing lab pages link to the reproduction instructions',()=>{
 for(const file of ['index.html','field-guide-v2.html'])assert.ok(fs.readFileSync(path.join(root,file),'utf8').includes('href="./experiments/DR-01/README.md"'));
 assert.match(fs.readFileSync(path.join(dir,'README.md'),'utf8'),/not a SLSA implementation, production verifier/);
});
