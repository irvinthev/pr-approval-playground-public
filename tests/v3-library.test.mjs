import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const get=n=>readFileSync(new URL('../v2/'+n,import.meta.url),'utf8');
const library=get('risk-control-library.html');
const data=get('sdlc-risk-data.js');
const records=JSON.parse(data.match(/window.SDLCRiskRecords=(\[[\s\S]*?\]);/)[1]);
test('Preserves all nine original PR approval records within the 21-risk SDLC library',()=>{
 assert.equal(records.length,21);
 for(let i=1;i<=9;i++)assert.equal(records.filter(r=>r.id==='R'+String(i).padStart(2,'0')&&r.type==='original').length,1);
 assert.equal(new Set(records.map(r=>r.id)).size,21);
});
test('Every record preserves engineering and assurance detail',()=>{
 for(const r of records)for(const key of ['objective','securityBoundary','approaches','negativeTest','evidence','incidentResponse','sourceStatement'])assert.ok(r[key],r.id+' missing '+key);
});
test('Library linked from all V2 preview sections',()=>{
 for(const n of ['index.html','learn.html','nondeterministic-audit.html','field-guide.html','sdlc-assessment.html','assurance.html'])assert.match(get(n),/href="\.\/risk-control-library\.html"/);
});
test('Shared library links to SDLC-wide assessment without implying verified risk scoring',()=>{
 assert.match(library,/href="\.\/sdlc-assessment\.html"/);
 assert.match(library,/does not assign a validated risk score/);
 assert.match(library,/records\.some\(r=>r\.id===targetRisk\)/);
 assert.match(get('sdlc-assessment.html'),/src="\.\/sdlc-risk-data\.js"/);
});
test('Public library contains no identified private identifiers',()=>{
 for(const token of ['TE'+'M-607','Ap'+'pboy','Br'+'aze','SR'+'C-001','GR'+'C-3735'])assert.ok(!(library+data).includes(token),token);
});
