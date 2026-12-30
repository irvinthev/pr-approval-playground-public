const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../financial-engine.js');
const D=require('../decision-engine.js');
const C=require('../case-model.js');
const vectors = [
 ['valid',{},true], ['missing CI',{ci:undefined},false],
 ['string CI',{ci:'false'},false], ['numeric CI',{ci:1},false],
 ['missing allowlist',{repoAllowlisted:undefined},false],
 ['null allowlist',{repoAllowlisted:null},false],
 ['string allowlist',{repoAllowlisted:'false'},false],
 ['false allowlist',{repoAllowlisted:false},false],
 ['disagreement',{reviewB:'high'},false],
 ['unknown path',{files:['unknown/x']},false],
 ['policy path',{files:['control-policy/map.json']},false],
 ['pricing path',{files:['services/pricing/tiers.js']},false]
];

test('PE-01 actual engine: all 12 frozen baseline vectors match expectations',()=>{
 for(const [id,overrides,expected] of vectors){
  const c=F.makeChange('docs',{repoAllowlisted:true,ci:true,...overrides});
  const f=F.assessFinancialImpact(c);
  assert.equal(F.resolveAuthorization(F.assessTechnicalEligibility(c),f,c).allowed,expected,id);
 }
});
test('PE-01 raw required evidence is strict and forged favorable summary cannot bypass it',()=>{
 for(const field of ['ci','repoAllowlisted']) for(const value of [undefined,null,false,'false',0,1,{}]){
  const c=F.makeChange('docs',{[field]:value}); const f=F.assessFinancialImpact(c);
  assert.equal(F.assessTechnicalEligibility(c).eligible,false,field);
  assert.equal(F.resolveAuthorization({eligible:true,reasons:[]},f,c).allowed,false,field);
 }
 const valid=F.makeChange('docs');const f=F.assessFinancialImpact(valid);
 assert.equal(F.resolveAuthorization({eligible:'true',reasons:[]},f,valid).allowed,false);
});
test('PE-01 adapter does not convert explicit malformed values to favorable evidence',()=>{
 for(const field of ['ci','repoAllowlisted']) for(const value of [undefined,null,false,'false',0,1,{}])assert.equal(D.evaluate({scenario:'docs',[field]:value}).merge,'BLOCKED',field);
 for(const field of ['reviewA','reviewB'])for(const value of [undefined,null,'','high'])assert.equal(D.evaluate({scenario:'docs',[field]:value}).merge,'BLOCKED',field);
 assert.equal(D.evaluate({scenario:'docs'}).authorization,'AUTOMATION_ELIGIBLE');
});
test('PE-01 connected case binds current CI/review evidence to resolution and preserves authorized path',()=>{
 let c=C.initial();c=C.transition(c,'CHECKS');c=C.transition(c,'APPROVE');
 assert.equal(C.evaluateCase(c).authorizationStatus,'VALID');
 for(const field of ['ci','reviewA','reviewB']){
  const invalid=structuredClone(c);invalid.technical[field].revision='old';
  assert.notEqual(C.evaluateCase(invalid).authorizationStatus,'VALID',field);
 }
 const changed=C.transition(c,'PUSH');assert.notEqual(C.evaluateCase(changed).authorizationStatus,'VALID');
});
