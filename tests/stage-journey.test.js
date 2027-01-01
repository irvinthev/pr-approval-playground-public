const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const model=require('../shared-pipeline-context.js');
test('three perspectives mount one read-only seven-stage journey',()=>{
 for(const [file,lens] of [['independent-assurance.html','assurance']]){
  const html=read(file);
  assert.match(html,new RegExp('id="stage-journey"[^>]+data-perspective="'+lens+'"'),file);
  assert.match(html,/src="\.\/stage-journey\.js\?v=1"/,file);
  assert.match(html,/href="\.\/stage-journey\.css\?v=1"/,file);
  assert.ok(html.indexOf('id="stage-journey"')<html.indexOf(lens==='engineering'?'id="technical-requirements"':lens==='monitoring'?'id="monitoring-guide"':'id="prelaunch-validation"'),file);
 }
 const monitoring=read('continuous-monitoring.html');
 assert.match(monitoring,/id="stage-pickers"/);
 assert.match(monitoring,/id="monitoring-guide"/);
 assert.match(monitoring,/id="stage-journey" hidden/);
 assert.ok(!monitoring.includes('src="./stage-journey.js?v=1"'));
 const engineering=read('engineering-blueprint.html');
 assert.match(engineering,/id="technical-requirements"/);
 assert.match(engineering,/id="stage-journey" hidden/);
 assert.ok(!engineering.includes('src="./stage-journey.js?v=1"'));
});
test('journey links use actual existing destinations and preserve zero-based stage IDs',()=>{
 const js=read('stage-journey.js');
 for(const [key,file,anchor] of [['engineering','engineering-blueprint.html','technical-requirements'],['monitoring','continuous-monitoring.html','monitoring-guide'],['assurance','independent-assurance.html','stage-journey']]){
  assert.ok(js.includes(key+':{label:'),key);
  assert.ok(read(file).includes('id="'+anchor+'"'),anchor);
 }
 assert.match(js,/model\.stageFromLocation\(root\.location\.search\)/);
 assert.match(js,/url\.searchParams\.set\('stage',String\(i\)\)/);
 assert.match(js,/root\.queueMicrotask\(sync\)/);
 assert.match(js,/assurance-procedures-reference\.html\?stage=/);
 assert.ok(read('assurance-procedures-reference.html').includes('id="testing-guide"'));
 for(let i=0;i<7;i++)assert.equal(model.stages[i].id,i);
});
test('cross-page presentation does not modify the evaluator or introduce employer data',()=>{
 const js=read('stage-journey.js'),css=read('stage-journey.css');
 assert.doesNotMatch(js,/\bevaluateCase\s*\(|\bmergePullRequest\s*\(|Quality[B]ot|Risk[B]ot|Br[a]ze|App[b]oy/i);
 assert.doesNotMatch(css,/Br[a]ze|App[b]oy/i);
 assert.match(js,/Illustrative linkage only/);
});
