// PR visual QA: capture the checked-out site, not the deployed GitHub Pages site.
// Locally: python3 -m http.server 4173 &
//          npm install --no-save playwright && npx playwright install chromium
//          SITE_BASE_URL=http://127.0.0.1:4173/ node scripts/capture-public-page.mjs
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';

const base = process.env.SITE_BASE_URL || 'http://127.0.0.1:4173/';
const output = resolve('screenshots-demo');
const mode = process.env.QA_MODE === 'full' ? 'full' : 'targeted';
const baselinePages = [
  ['overview', 'index.html'],
  ['risk-management', 'ai-sdlc-risk.html'],
  ['assurance', 'independent-assurance.html'],
];
const pages = mode === 'full' ? [...baselinePages] : [];
// In targeted mode, capture the pages affected by the PR; avoid a full-site matrix.
try {
  const parent = process.env.PR_BASE_SHA;
  if (parent) {
    const changed = execFileSync('git', ['diff', '--name-only', parent, 'HEAD'], {encoding:'utf8'}).trim().split('\n').filter(Boolean);
    const add = file => {
      if (/^[a-zA-Z0-9._/-]+\.html$/.test(file) && !pages.some(([,p])=>p===file))
        pages.push(['changed-'+file.replace(/[^a-zA-Z0-9]+/g,'-'),file]);
    };
    for(const file of changed){
      if(file.endsWith('.html'))add(file);
      // Shared styles and scripts can affect all five principal chapters.
      if (/^(site\.css|guided-investigation\.(css|js)|shared-pipeline-(context|nav)\.(css|js)|page-orientation\.css)$/.test(file)){
        ['index.html','ai-sdlc-risk.html','engineering-blueprint.html','continuous-monitoring.html','independent-assurance.html'].forEach(add);
      }
      if (/^(risk-|sdlc-risk-)/.test(file) && /\.(js|css)$/.test(file))add('ai-sdlc-risk.html');
      if (/^scripts\/capture-public-page\.mjs$/.test(file))add('index.html');
    }
  }
} catch(e) { console.warn('Changed page discovery unavailable: '+e.message); }
// Baseline page is a safe fallback for PRs with no changed HTML/CSS/JS mapping.
if (!pages.length) pages.push(['overview','index.html']);
if (mode === 'full' && !pages.some(([,p])=>p==='scenario-journey.html')) pages.push(['scenario-journey','scenario-journey.html']);
const viewports = [
  ['desktop', { width: 1280, height: 900 }],
  ['mobile', { width: 390, height: 844 }],
];
const records = [];
const failures = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const check = (ok, message) => { if (!ok) throw new Error(message); };

async function capture(page, label, response, checks = []) {
  const filename = label + '.png';
  await page.screenshot({ path: resolve(output, filename), fullPage: true, animations: 'disabled' });
  const hash = createHash('sha256').update(await readFile(resolve(output, filename))).digest('hex');
  const item = {
    name: label,
    url: page.url(),
    title: await page.title(),
    capturedAtUtc: new Date().toISOString(),
    viewport: page.viewportSize(),
    httpStatus: response.status(),
    screenshot: filename,
    sha256: hash,
    checks,
  };
  records.push(item);
  await writeFile(resolve(output, label + '.json'), JSON.stringify(item, null, 2));
  console.log('CAPTURED ' + label + ' ' + hash.slice(0, 12));
}
async function runCase(label, path, viewportName, viewport, scenario) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let response;
  try {
    const url = new URL(path, base).toString();
    response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    check(response?.ok(), label + ': HTTP ' + response?.status());
    check((await page.locator('h1').count()) > 0, label + ': missing primary heading');

    const checks = ['HTTP ' + response.status(), 'h1 present'];
    if (path === 'v2/field-guide.html') {
      const words=(await page.locator('body').innerText()).trim().split(/\s+/).length;
      check(words<=2000,'V2 Field Guide exceeds 2,000 initially visible words: '+words);
      check(await page.locator('[data-method-step]').count()===6,'Six methodology steps must remain visible');
      for(const id of ['journey','what-changes','design','business-case','program-governance','segmented-autonomy','evidence','autonomy-assessment-method','methods'])
        check(await page.locator('#'+id).count()===1,'Missing Field Guide anchor '+id);
      check(await page.getByText('Program control objectives',{exact:true}).locator('..').evaluate(el=>!el.open),'Reference detail should be collapsed by default');
      checks.push('Initial visible word count: '+words+'; six methodology steps; existing deep links; collapsed program reference');
    }
    if (path === 'v2/assurance.html') {
      await page.goto(new URL('v2/sdlc-assessment.html',base).toString(),{waitUntil:'networkidle'});
      await page.locator('#decision-example').click();
      const recordLink=page.locator('a[href="./risk-control-library.html#R01"]:visible').first();
      await recordLink.waitFor({state:'visible'});
      await recordLink.click();
      await page.waitForURL('**/risk-control-library.html#R01');
      check(await page.locator('#R01-details').isVisible(),'Assessment did not restore R01 context');
      await page.locator('#R01').getByRole('tab',{name:'Challenge & testing',exact:true}).click();
      await page.locator('#R01').getByRole('link',{name:'Explore relevant assurance guidance →'}).click();
      await page.waitForURL('**/assurance.html?risk=R01#AS-01');
      check(await page.locator('#AS-01').evaluate(el=>el.open && el.closest('.assurance-cluster').open),'Assurance did not open selected domain');
      check(await page.locator('#AS-01 .as-example').first().innerText().then(t=>t.includes('Investigating R01')),'Missing scenario-specific assurance context');
      await page.locator('#AS-01').getByRole('link',{name:'Detailed testing procedures →'}).click();
      await page.waitForURL('**/assurance-testing.html?risk=R01#AS-01');
      check(await page.locator('#AS-01 .as-example').first().innerText().then(t=>t.includes('Investigating R01')),'Testing lost scenario context');
      await page.locator('#AS-01').getByRole('link',{name:'Return to assurance objective'}).click();
      await page.waitForURL('**/assurance.html?risk=R01#AS-01');
      check(await page.locator('#evidence-risk').inputValue()==='R01','Returning from testing lost the selected risk');
      await page.locator('#AS-01').getByRole('link',{name:'Return to R01 in the Risk Library'}).click();
      await page.waitForURL('**/risk-control-library.html?risk=R01#R01');
      check(await page.locator('#R01-details').isVisible(),'Return to risk did not reopen R01');
      await page.goto(url,{waitUntil:'networkidle'});
      checks.push('Fictional PR: Assessment → Risk R01 → Assurance AS-01 → detailed testing → Assurance selected evidence risk → Risk R01');
    }
    if (path.split('?')[0] === 'v2/risk-control-library.html') {
      const rows=page.locator('#records article');
      check(await rows.count()===21,'Risk register must show all 21 rows by default');
      for(let i=1;i<=21;i++){
        const r=page.locator('#R'+String(i).padStart(2,'0'));
        check(await r.count()===1,'Missing or duplicate risk '+i);
        check(await r.locator('h2').isVisible(),'Risk title hidden '+i);
        check(await r.locator('.register-row [role="cell"]').count()===4,'Risk row shape '+i);
        check(await r.locator('[role="tab"]').count()===6,'Risk tab inventory '+i);
      }
      const r14=page.locator('#R14'),treatment=r14.getByRole('tab',{name:'Risk treatment',exact:true});
      check(await r14.locator('.detail-panel').isHidden(),'Risk details should begin collapsed');
      await r14.locator('.explore').click();
      check(await r14.locator('.detail-panel').isVisible(),'Explore button failed');
      await treatment.click();
      check(await treatment.getAttribute('aria-selected')==='true','Risk treatment tab failed');
      check(await r14.getByRole('tabpanel',{name:'Risk treatment',exact:true}).isVisible(),'Treatment panel hidden');
      await treatment.press('ArrowRight');
      check(await r14.getByRole('tab',{name:'Challenge & testing',exact:true}).getAttribute('aria-selected')==='true','Arrow key tab navigation failed');
      check(await r14.getByRole('tabpanel',{name:'Challenge & testing',exact:true}).isVisible(),'Challenge panel hidden');
      check(await r14.getByRole('link',{name:'Explore relevant assurance guidance →'}).getAttribute('href')==='./assurance.html?risk=R14#AS-03','Contextual assurance link changed');
      const grid=await r14.locator('.register-row').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
      check(grid===(viewportName==='mobile'?1:4),'Unexpected risk register layout columns '+grid);
      const width=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
      check(Math.max(width.document,width.body)-width.viewport<=2,'Expanded risk has horizontal overflow');
      await capture(page,label+'-risk-expanded',response,[...checks,'21 distinct default risks, six tabs, risk treatment, keyboard arrow, assurance link and responsive layout']);
      await page.locator('#q').fill('stale approval');
      check(await page.locator('#R04').isVisible() && await rows.count()<21,'Risk search failed');
      await page.locator('#q').fill('nothingmatches123');
      check(await rows.count()===0 && await page.locator('#empty').isVisible(),'Search empty state failed');
      await page.goto(new URL('v2/risk-control-library.html#R14',base).toString(),{waitUntil:'networkidle'});
      check(await page.locator('#R14-details').isVisible() && await rows.count()===21,'Direct risk link did not restore expanded context');
      await page.locator('#q').fill('R14');
      check(await page.locator('#R14-details').isVisible(),'Expanded risk context not preserved in a matching filter');
      await page.locator('#q').fill('');
      for(const stage of ['Design & planning','Coding & tool execution','Testing & validation','Review & approval','Build & release','Production & operations']){
        const button=page.locator('#stageGrid button').filter({hasText:stage});
        await button.focus();
        await page.keyboard.press(stage==='Design & planning'?'Enter':'Space');
        check(await rows.count()>0 && await rows.count()<21,'Stage filter failed: '+stage);
        check(await button.evaluate(el=>document.activeElement===el && el.getAttribute('aria-pressed')==='true'),'Keyboard stage focus lost: '+stage);
        await page.keyboard.press('Tab');
        check(await page.evaluate(()=>document.activeElement && document.activeElement!==document.body && document.activeElement.matches('#stageGrid button, #q, #domain, #stage, #relevance')),'Tab after stage filter left filter controls: '+stage);
      }
      const allStages=page.getByRole('button',{name:'All stages',exact:true});
      await allStages.focus();
      await page.keyboard.press('Enter');
      check(await allStages.evaluate(el=>document.activeElement===el && el.getAttribute('aria-pressed')==='true'),'Keyboard focus lost when clearing stages');
      check(await rows.count()===21,'All stages did not reset register');
      await page.locator('#relevance').selectOption('Agent-specific');
      check(await rows.count()===7,'Relevance filter failed');
      await page.locator('#relevance').selectOption('all');
      check(await rows.count()===21,'Clear relevance failed');
      if(await page.locator('#R14-details').isHidden())await page.locator('#R14 .explore').click();
      await page.locator('#R14').getByRole('tab',{name:'Challenge & testing',exact:true}).click();
      await Promise.all([page.waitForURL('**/assurance.html?risk=R14#AS-03'),page.locator('#R14').getByRole('link',{name:'Explore relevant assurance guidance →'}).click()]);
      check(await page.locator('#AS-03').evaluate(el=>el.open && el.closest('.assurance-cluster').open),'Assurance domain did not open');
      await page.waitForLoadState('networkidle');
      await page.locator('.domain-focus strong').filter({hasText:'Investigating R14'}).waitFor({state:'visible'});
      check(await page.locator('#evidence-risk').inputValue()==='R14','Assurance risk context lost');
      await page.locator('#AS-03').getByRole('link',{name:'R14',exact:true}).click();
      await page.waitForURL('**/risk-control-library.html?risk=R14#R14');
      await page.locator('#R14-details').waitFor({state:'visible'});
      checks.push('21 IDs, six contextual tabs, keyboard selection, assurance R14→AS-03→R14 navigation, search/empty state, direct risk deep link, six keyboard stage selections and forward Tab, relevance filter, responsive column count');
    }
    // Public worked-assessment gallery: exercise each scenario/view/stage
    // with real browser interactions before producing review screenshots.
    if (path.split('?')[0] === 'explore-scenarios.html') {
      check(await page.locator('[data-case]').count() === 3,
        'Expected exactly three fictional scenarios');
      check(await page.locator('.assessment-tabs [role="tab"]').count() === 3,
        'Expected three assessment views');
      check(await page.locator('#view-brief').isVisible(),
        'Initial decision brief is missing');
      await capture(page, label + '-decision-brief', response,
        [...checks, 'Default fictional decision brief']);
      for (const [caseId,caseTitle] of [
        ['routing','Automated PR routing'],
        ['substitution','Manager-only approval'],
        ['agent','Agent-submitted approval']
      ]) {
        await page.locator('[data-case="'+caseId+'"]').click();
        check(await page.locator('#scenario-title').innerText()===caseTitle,
          'Scenario selector did not update the decision brief: '+caseId);
        check(await page.locator('#risk-list button').count()===3,
          'Missing scenario risks: '+caseId);
        await page.locator('#risk-list button').first().click();
        check(await page.locator('#view-safeguards').isVisible(),
          'Risk drilldown did not open Engineering Safeguards: '+caseId);
        check(await page.locator('#safeguard-0').isVisible(),
          'Risk drilldown did not identify safeguard: '+caseId);
        check(await page.locator('.safeguard-card').count()===3,
          'Expected three safeguard objectives: '+caseId);
        await page.locator('.assessment-tabs [data-view="failure"]').click();
        check(await page.locator('#view-failure').isVisible(),
          'Failure Path tab did not activate: '+caseId);
        check(await page.locator('#stage-strip .stage-button').count()===5,
          'Expected five stages: '+caseId);
        for (let stage=0;stage<5;stage++) {
          await page.locator('#stage-strip .stage-button').nth(stage).click();
          check((await page.locator('#outcome-good').innerText()).length>30,
            'Expected safe behavior missing: '+caseId+' stage '+stage);
          check((await page.locator('#outcome-bad').innerText()).length>30,
            'Expected failure behavior missing: '+caseId+' stage '+stage);
          check((await page.locator('#outcome-safeguard').innerText()).length>30,
            'Safeguard behavior missing: '+caseId+' stage '+stage);
          check((await page.locator('#outcome-evidence').innerText()).length>25,
            'Evidence trace missing: '+caseId+' stage '+stage);
        }
        await page.locator('.assessment-tabs [data-view="brief"]').click();
        check(await page.locator('#view-brief').isVisible(),
          'Decision brief not restored: '+caseId);
      }
      // Capture the highest authority impact case at the enforcement point.
      await page.locator('[data-case="substitution"]').click();
      await page.locator('.assessment-tabs [data-view="failure"]').click();
      await page.locator('#stage-strip .stage-button').nth(3).click();
      check(await page.locator('#stage-title').innerText()==='Authorize',
        'Authorization enforcement stage did not render');
      check(await page.locator('.outcome-card').count()===4,
        'Good / failure / safeguard / evidence panel incomplete');
      checks.push('3 cases × 3 views; risk drilldown; 15 scenario-specific pipeline stages');
    }
    if (scenario?.startsWith('scenario-journey:')) {
      const [, variant, stepNumber, layer] = scenario.split(':');
      const title = {pass:'Standard low-risk pass',split:'AI split decision',excluded:'Hard gate scope exclusion',canary:'Production canary failure'}[variant];
      check(title, 'Unknown journey fixture ' + variant);
      check((await page.locator('#case-title').innerText()) === title, 'Unexpected scenario heading');
      check(await page.locator('[data-case][aria-pressed="true"]').getAttribute('data-case') === variant,'Selected scenario not reflected');
      check(await page.locator('#pipeline .step').count() === 5,'Journey must have five pipeline stages');
      if (stepNumber) {
        const target = Number(stepNumber)-1;
        await page.locator('#pipeline .step').nth(target).click();
        check(await page.locator('#stage-label').innerText() === 'STAGE '+stepNumber+' / 5','Pipeline stage navigation failed');
      }
      if (layer) {
        await page.locator('[data-layer="'+layer+'"]').click();
        check(await page.locator('[data-layer="'+layer+'"]').getAttribute('aria-selected') === 'true','Layer toggle failed');
      }
      check((await page.locator('#detail-text').innerText()).length > 35,'Stage detail missing');
      const expected = {
        split:{stage:3,state:'human'}, excluded:{stage:2,state:'blocked'},
        canary:{stage:5,state:'alert'}, pass:{stage:5,state:'pass'}
      }[variant];
      if (Number(stepNumber) === expected.stage) {
        check(await page.locator('#stage-state').getAttribute('class') === 'status '+expected.state,'Incorrect scenario decision state');
        checks.push('Divergence state: '+ expected.state);
      }
      checks.push('Five stages, selected scenario, '+(layer||'default')+' detail and stage navigation');
    }
    if (scenario === 'disclosure-deeplink') {
      const targetId = new URL(page.url()).hash.slice(1);
      const target = page.locator('#'+targetId);
      check(await target.count() === 1, 'Deep-linked section missing: '+targetId);
      const parent = target.locator('xpath=ancestor::details[contains(@class,"field-deep-dive")]');
      check(await parent.count() === 1, 'Deep-linked section not in disclosure');
      check(await parent.getAttribute('open') !== null, 'Deep link did not expand containing disclosure');
      check(await target.isVisible(), 'Deep-linked section is not visible');
      checks.push('Deep link automatically expands supporting content');
    }
    if (!scenario) {
      const disclosures = page.locator('details.field-deep-dive:visible');
      if (await disclosures.count()) {
        const first = disclosures.first();
        check(await first.getAttribute('open') === null, 'Supporting content should default collapsed');
        await first.locator(':scope > summary').click();
        check(await first.getAttribute('open') !== null, 'Disclosure did not open');
        check((await first.innerText()).length > 100, 'Supporting content missing after expansion');
        await first.locator(':scope > summary').click();
        check(await first.getAttribute('open') === null, 'Disclosure did not close');
        checks.push('Supporting material opens and closes without content loss');
      }
    }
    if (scenario === 'overview-authority-map') {
      const diagram = page.locator('#overview-authority-map');
      // The detailed architecture now lives in Engineering; keep the Overview's
      // text-based authority reference available as an explicit advanced disclosure.
      const disclosure = page.locator('details.overview-reference-collapse');
      if (await disclosure.count()) await disclosure.locator('summary').click();
      check(await diagram.isVisible(), 'Overview architecture diagram missing');
      check(await diagram.locator('.authority-map-routes .authority-map-route').count() === 2, 'Two approval routes required');
      check(await diagram.locator('.authority-map-external-model').isVisible(), 'External model boundary missing');
      check((await diagram.innerText()).includes('AI agreement alone is insufficient'), 'Automation authority warning missing');
      check((await diagram.innerText()).includes('Shadow analysis may observe, but cannot authorize'), 'Human route lacks shadow-mode limitation');
      const links = diagram.locator('.authority-map-links a');
      check(await links.count() === 2, 'Expected Engineering and Risk exploration links');
      check(await diagram.evaluate(el => el.getBoundingClientRect().width > 0), 'Diagram has no rendered width');
      checks.push('Authority map: model boundary, two routes and deep links');
    }
    if (scenario === 'guided-journey') {
      // Exercise the supported deep link directly. The Overview CTA is now a chapter guide,
      // so looking for a retired hero link creates an unrelated 30s timeout.
      await page.goto(new URL('index.html?journey=rr02#guided-investigation',base).toString(), {waitUntil:'domcontentloaded',timeout:10000});
      check(new URL(page.url()).searchParams.get('journey')==='rr02','Guided journey deep link did not load');
      check(await page.locator('#guided-investigation').isVisible(), 'Guided journey not visible on Overview');
      check(await page.locator('[data-scenario="excluded"]').getAttribute('aria-pressed') === 'true', 'Overview scenario not selected');
      const expected = ['Change', 'Risk', 'Safeguards', 'Monitoring', 'Assurance'];
      for (let i = 0; i < expected.length; i++) {
        const current = page.locator('.guided-steps a[aria-current="step"]');
        check(await current.count() === 1, 'Missing current chapter at step ' + i);
        check((await current.innerText()).includes(expected[i]), 'Wrong chapter at step ' + i);
        check(await page.locator('.guided-local').count() === 1, 'Local content action missing at step ' + i);
        if (i === 1) check((await page.locator('#risk-selected-id').innerText()).includes('RR-02'), 'Risk scenario context not preserved');
        if (i < expected.length - 1) {
          await page.locator('.guided-next').click();
          await page.locator('#guided-investigation').waitFor({state:'visible'});
        }
      }
      check((await page.locator('.guided-completion').innerText()).includes('No actual company configuration'), 'Illustrative conclusion missing');
      const handoff = await page.locator('.guided-completion').innerText();
      check(handoff.includes('Management-to-auditor handoff'), 'Management handoff heading missing');
      check(handoff.includes('Design to explain') && handoff.includes('Evidence to prepare') && handoff.includes('Still to establish'), 'Handoff does not separate design, evidence, and unknowns');
      check(handoff.includes('auditor evaluation remains separate'), 'Independent auditor judgment missing');
      checks.push('Handoff distinguishes management demonstration from auditor evaluation');
      check(await page.locator('.guided-steps a').count() === 5, 'Five chapters not retained');
      checks.push('Full five-page guided investigation, RR-02 and illustrative conclusion');
    }
    if (scenario === 'cross-page-rr02') {
      await page.locator('[data-scenario="excluded"]').click();
      const related = page.locator('#overview-related-risk');
      check(await related.isVisible(), 'Related risk link not visible in excluded scenario');
      await Promise.all([
        page.waitForURL(url => url.pathname.endsWith('/ai-sdlc-risk.html') && url.searchParams.get('risk') === 'RR-02' && url.hash === '#risk-explorer'),
        related.locator('a').click(),
      ]);
      check((await page.locator('#risk-selected-id').innerText()).includes('RR-02'), 'RR-02 was not restored from URL');
      check(await page.locator('[data-featured-risk="RR-02"]').getAttribute('aria-pressed') === 'true', 'RR-02 button did not reflect selection');
      checks.push('Overview exclusion → related RR-02 selected on Risk page');
      await Promise.all([
        page.waitForURL(url => url.pathname.endsWith('/engineering-blueprint.html') && url.hash === '#technical-requirements'),
        page.locator('#risk-engineering-next').click(),
      ]);
      check((await page.locator('#technical-requirements').count()) === 1, 'Engineering target missing');
      checks.push('Risk Management → Engineering technical requirements');
    }
    if (scenario === 'monitoring-assurance-rr02') {
      const disclosure = page.locator('#monitoring-investigations');
      check(await disclosure.count() === 1,'Additional investigations disclosure missing');
      if (await disclosure.getAttribute('open') === null) await disclosure.locator(':scope > summary').click();
      check(await disclosure.getAttribute('open') !== null,'Additional investigations did not expand');
      const bridge = page.locator('#classification-monitoring-bridge');
      check(await bridge.isVisible(), 'Monitoring RR-02 handoff is missing');
      check((await bridge.innerText()).includes('false-low-risk'), 'Classification signal explanation missing');
      await Promise.all([
        page.waitForURL(url => url.pathname.endsWith('/independent-assurance.html') && url.hash === '#classification-evidence-bridge'),
        bridge.locator('a[href*="classification-evidence-bridge"]').click()
      ]);
      const evidence = page.locator('#classification-evidence-bridge');
      check(await evidence.isVisible(), 'Assurance evidence handoff is hidden');
      check((await evidence.locator('.classification-evidence-grid > div').count()) === 3, 'Incomplete Assurance evidence questions');
      checks.push('Monitoring RR-02 signal → Assurance population, validation and response evidence');
      await Promise.all([
        page.waitForURL(url => url.pathname.endsWith('/continuous-monitoring.html') && url.hash === '#classification-monitoring-bridge'),
        evidence.locator('a[href*="classification-monitoring-bridge"]').click()
      ]);
      check(await page.locator('#classification-monitoring-bridge').isVisible(), 'Monitoring return link failed');
      checks.push('Assurance → Monitoring return link');
    }
    if (scenario === 'rr02-negative-test-covered' || scenario === 'rr02-negative-test-missed') {
      const missed = scenario.endsWith('missed');
      const sample = page.locator('#rr02-negative-test');
      check(await sample.isVisible(), 'Engineering negative test missing');
      check(await page.locator('#rr02-test-result').isHidden(), 'Test result should not be predetermined on screen');
      if (missed) await sample.locator('input[value="missed"]').check();
      // Capture the Engineering input state before execution; the final runCase
      // capture happens after navigation on the Assurance page.
      await capture(page, label + '-engineering-before', response, [...checks, 'Engineering fixture selected before execution']);
      await page.locator('#rr02-run-negative-test').click();
      check(await page.locator('#rr02-test-result').isVisible(), 'Simulation result did not appear');
      const actual = await page.locator('#rr02-observed').innerText();
      check(actual === (missed ? 'Auto-approval eligible (unsafe)' : 'Human review required'), 'Incorrect policy simulation result: ' + actual);
      check(await page.locator('#rr02-assurance-handoff').getAttribute('href') === './independent-assurance.html?rr02fixture=' + (missed ? 'missed' : 'covered') + '#rr02-negative-evidence', 'Incorrect Assurance handoff link');
      checks.push('Selected dependency fixture produces expected simulated outcome');
      // Preserve the Engineering outcome before the Assurance link changes pages.
      if (viewportName === 'mobile') {
        const widths = await page.evaluate(() => ({
          windowWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
        }));
        check(Math.max(widths.documentWidth, widths.bodyWidth) - widths.windowWidth <= 2,
          label + ': Engineering result has horizontal overflow');
      }
      await capture(page, label + '-engineering-result', response,
        [...checks, 'Engineering result visible before Assurance navigation', ...(viewportName === 'mobile' ? ['No Engineering result horizontal overflow'] : [])]);
      await Promise.all([
        page.waitForURL(url => url.pathname.endsWith('/independent-assurance.html') && url.searchParams.get('rr02fixture') === (missed ? 'missed' : 'covered') && url.hash === '#rr02-negative-evidence'),
        page.locator('#rr02-assurance-handoff').click()
      ]);
      check(await page.locator('#rr02-negative-evidence').isVisible(), 'Assurance negative test evidence missing');
      const observed = await page.locator('#rr02-evidence-observed').innerText();
      check(observed.includes(missed ? 'auto-approval eligible (unsafe)' : 'human review required'), 'Assurance observation did not preserve selected fixture');
      checks.push('Engineering-to-Assurance handoff preserves selected fixture and limitations');
    }
    if (scenario === 'risk-rr02') {
      const selected = page.locator('#risk-selected-id');
      const initialTitle = await page.locator('#risk-selected-title').innerText();
      await page.locator('[data-featured-risk="RR-02"]').click();
      check((await selected.innerText()).includes('RR-02'), 'RR-02 not selected');
      check(await page.locator('[data-featured-risk="RR-02"]').getAttribute('aria-pressed') === 'true', 'RR-02 button not pressed');
      check((await page.locator('#risk-selected-title').innerText()) !== initialTitle, 'Scenario heading did not update');
      check((await page.locator('#risk-treatment-question').innerText()).length > 15, 'Management decision did not update');
      checks.push('RR-02 scenario updates title, pressed state and decision');
      await page.locator('details.risk-deeper summary').click();
      check(await page.locator('details.risk-deeper').getAttribute('open') !== null, 'Risk details did not expand');
      check((await page.locator('#risk-safeguard').innerText()).length > 15, 'Risk safeguard missing');
      checks.push('Risk safeguards expanded');
    }
    if (scenario === 'assurance-deep-link') {
      await page.goto(new URL('independent-assurance.html#document-assessment', base).toString(), { waitUntil: 'networkidle' });
      check(await page.locator('#assurance-methodology').getAttribute('open') !== null, 'Deep-linked methodology was not opened');
      check(await page.locator('#document-assessment').isVisible(), 'Deep-linked evidence section is hidden');
      checks.push('Direct evidence deep link reveals expanded methodology');
    }
    if (scenario?.startsWith('assurance-control:')) {
      const key = scenario.split(':')[1];
      const choices = page.locator('#ace-picker button[data-domain]');
      check(await choices.count()===6,'Assurance six-domain selector missing');
      await page.locator('#ace-picker button[data-domain="'+key+'"]').click();
      check(await page.locator('#ace-picker button[aria-pressed="true"]').getAttribute('data-domain')===key,'Wrong control selected');
      check(await page.locator('#ace-test-description').innerText().then(x=>x.length>50),'Independent technical test missing');
      check(await page.locator('#ace-evidence-description').innerText().then(x=>x.length>35),'Evidence mapping missing');
      check(await page.locator('#ace-links a').count()>=3,'RCM and testing links missing');
      check(new URL(page.url()).searchParams.get('control')===key,'Selected domain not reflected in URL');
      if(key==='policy'){
        check(await page.locator('#ace-links a[href*="rr02-negative-test"]').count()===1,'Missing RR-02 negative test');
        const asset=await page.request.get(new URL('assurance-control-map.svg',base).toString());
        check(asset.ok(), 'Downloadable control map missing');
        await page.locator('#ace-next').click();
        check(await page.locator('#ace-picker button[aria-pressed="true"]').getAttribute('data-domain')==='evaluation','Next control failed');
        await page.locator('#ace-previous').click();
        check(await page.locator('#ace-picker button[aria-pressed="true"]').getAttribute('data-domain')==='policy','Previous control failed');
      }
      checks.push('Domain selection, linked RCM/negative tests, URL and evidence');
    }
    if (scenario === 'assurance-expanded') {
      const details = page.locator('#authorization-evidence-case');
      await details.locator('summary').click();
      check(await details.getAttribute('open') !== null, 'Assurance example did not expand');
      check((await details.locator('.aec-body').innerText()).length > 100, 'Assurance example empty');
      checks.push('Authorization assurance example expanded');
    }
    if (viewportName === 'mobile') {
      const size = await page.evaluate(() => ({
        windowWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth
      }));
      const overflow = Math.max(size.documentWidth, size.bodyWidth) - size.windowWidth;
      check(overflow <= 2, label + ': horizontal overflow ' + overflow + 'px');
      checks.push('No document-level horizontal overflow');
    }
    check(errors.length === 0, label + ': uncaught browser errors: ' + errors.join(' | '));
    checks.push('No uncaught page errors');
    await capture(page, label, response, checks);
  } catch (e) {
    failures.push(label + ': ' + e.message);
    console.error('FAILED ' + label + ': ' + e.message);
    if (response?.ok()) {
      // Preserve the broken state for visual investigation.
      try { await capture(page, label + '-failure', response, ['FAILED: ' + e.message]); } catch {}
    }
  } finally { await page.close(); }
}
try {
  for (const [viewportName, viewport] of viewports) {
    for (const [name, path] of pages) {
      await runCase(name + '-' + viewportName, path, viewportName, viewport, null);
    }
    if(mode==='targeted')continue;
    for (const variant of ['pass','split','excluded','canary']) {
      const target = {pass:5,split:3,excluded:2,canary:5}[variant];
      for (const layer of ['authority','safeguard','evidence']) {
        await runCase('journey-'+variant+'-stage'+target+'-'+layer+'-'+viewportName,
          'scenario-journey.html?scenario='+variant, viewportName, viewport,
          'scenario-journey:'+variant+':'+target+':'+layer);
      }
    }
    for (const [short, file, anchor] of [
      ['overview','index.html','overview-map-unused'],
      ['risk','ai-sdlc-risk.html','risk-assessment-guide'],
      ['engineering','engineering-blueprint.html','required-ci-unused'],
      ['monitoring','continuous-monitoring.html','challenge-title'],
      ['assurance','independent-assurance.html','guidance-map']
    ]) {
      if (short === 'overview' || short === 'engineering') continue;
      await runCase('disclosure-anchor-'+short+'-'+viewportName,
        file+'#'+anchor, viewportName, viewport, 'disclosure-deeplink');
    }
    await runCase('risk-rr02-expanded-' + viewportName, 'ai-sdlc-risk.html', viewportName, viewport, 'risk-rr02');
    for (const key of ['governance','agent','policy','evaluation','authorization','monitoring']) {
      await runCase('assurance-control-'+key+'-'+viewportName,'independent-assurance.html?control='+key,viewportName,viewport,'assurance-control:'+key);
    }
    await runCase('assurance-evidence-expanded-' + viewportName, 'independent-assurance.html', viewportName, viewport, 'assurance-expanded');
    await runCase('assurance-evidence-deep-link-' + viewportName, 'independent-assurance.html', viewportName, viewport, 'assurance-deep-link');
    await runCase('cross-page-rr02-' + viewportName, 'index.html', viewportName, viewport, 'cross-page-rr02');
    await runCase('monitoring-assurance-rr02-' + viewportName, 'continuous-monitoring.html', viewportName, viewport, 'monitoring-assurance-rr02');
    await runCase('guided-investigation-' + viewportName, 'index.html', viewportName, viewport, 'guided-journey');
    await runCase('overview-authority-map-' + viewportName, 'index.html#overview-authority-map', viewportName, viewport, 'overview-authority-map');
    await runCase('rr02-negative-test-covered-' + viewportName, 'engineering-blueprint.html', viewportName, viewport, 'rr02-negative-test-covered');
    await runCase('rr02-negative-test-missed-' + viewportName, 'engineering-blueprint.html', viewportName, viewport, 'rr02-negative-test-missed');
  }
} finally { await browser.close(); }
const summary = {
  source: base,
  reference: process.env.GITHUB_SHA || 'local',
  capturedAtUtc: new Date().toISOString(),
  mode,
  captures: records.length,
  failures,
  note: 'Static-site PR visual QA. Screenshots are review aids, not historical control evidence.'
};
await writeFile(resolve(output, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;
