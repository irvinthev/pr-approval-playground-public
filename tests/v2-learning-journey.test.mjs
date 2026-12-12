// Retired V2 assessor: preserve the learning objectives and test the current routes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../v2/'+file,import.meta.url),'utf8');
const learn=read('learn.html'), engineering=read('nondeterministic-audit.html'), assess=read('sdlc-assessment.html'), compatibility=read('index.html');
const records=JSON.parse(read('sdlc-risk-data.js').match(/window.SDLCRiskRecords=(\[[\s\S]*?\]);/)[1]);
test('Current learning, engineering and assessment routes lead to the shared library or assessment',()=>{
  assert.match(learn,/href="\.\/nondeterministic-audit\.html"/);
  for(const html of [learn,engineering]){
    assert.match(html,/href="\.\/sdlc-assessment\.html"/);
    assert.match(html,/href="\.\/risk-control-library\.html"/);
    assert.doesNotMatch(html,/href="\.\/index\.html\?risk=/);
  }
  assert.match(assess,/href="\.\/field-guide\.html"/);
  assert.match(assess,/href="\.\/risk-control-library\.html"/);
});
test('Every original engineering risk links to related current reference records without assuming identical IDs',()=>{
  for(let i=1;i<=9;i++){
    const id='R0'+i;
    assert.equal(records.filter(r=>r.id===id&&r.type==='original').length,1);
    const article=engineering.match(new RegExp('id="risk-'+id+'"[\\s\\S]*?<\\/article>'))?.[0];
    assert.ok(article,id);
    assert.match(article,/What Engineering could build or configure/);
    assert.match(article,/How to test it/);
    const related=id==='R07'?['R09','R21']:id==='R09'?['R12']:[id];
    for(const target of related){assert.equal(records.filter(r=>r.id===target).length,1,target);assert.ok(article.includes('href="./risk-control-library.html#'+target+'"'),id+' → '+target);}
    if(id==='R07'||id==='R09'){assert.match(article,/not the current/);assert.ok(!article.includes('href="./risk-control-library.html#'+id+'"'));}
  }
});
test('Three scenarios preserve distinct human authority',()=>{
  for(const scenario of ['advisory','agent','auto'])assert.match(engineering,new RegExp('id="scenario-'+scenario+'"'));
  assert.match(engineering,/human still authorizes changes/i);
  assert.match(engineering,/engineer decides/i);
  assert.match(engineering,/autonomous AI approval/i);
});
test('Nondeterministic assurance methods include critical misses, access and log reconciliation',()=>{
  for(const term of ['False-low-risk rate','Run-to-run instability','prompt injection','GitHub merged/review populations','revoke permissions','Two-model agreement'])assert.ok(engineering.toLowerCase().includes(term.toLowerCase()),term);
});
test('Compatibility route preserves original risk references without inferring a profile or allowing external redirects',()=>{
  const script=compatibility.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const run=new Function('location',script);
  for(const search of ['','?risk=R00','?risk=R10','?risk=https%3A%2F%2Fexample.com','?risk=R01%23x']){
    const targets=[];run({search,replace:x=>targets.push(x)});
    assert.deepEqual(targets,['./sdlc-assessment.html']);
  }
  for(let i=1;i<=9;i++){
    const id='R0'+i,targets=[];run({search:'?risk='+id,replace:x=>targets.push(x)});
    assert.deepEqual(targets,[id==='R07'||id==='R09'?'./nondeterministic-audit.html#risk-'+id:'./risk-control-library.html#'+id]);
  }
  assert.match(compatibility,/do not carry forward an assessment result or preselect your environment/);
});
test('No repeated literal DOM IDs or actual provider credentials in public pages',()=>{
  for(const html of [learn,engineering,assess,compatibility]){
    const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
    assert.equal(new Set(ids).size,ids.length);
    assert.doesNotMatch(html,/GEMINI_API_KEY|OPENAI_API_KEY|CHALLENGE_API_TOKEN|sk-(?:proj-)?[A-Za-z0-9_-]{32,}/);
  }
});
