// Synthetic follow-up comparator; run from repository with node experiments/PE-01/run.cjs.
const assert = require('node:assert/strict');
const F = require('../../financial-engine.js');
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
const results=vectors.map(([id,o,expected])=>{
 const c=F.makeChange('docs',{repoAllowlisted:true,ci:true,...o});
 const f=F.assessFinancialImpact(c);
 const original=F.resolveAuthorization(F.assessTechnicalEligibility(c),f,c).allowed;
 const strict=F.resolveAuthorization({eligible:c.ci===true&&c.repoAllowlisted===true&&c.reviewA==='low'&&c.reviewB==='low',reasons:['strict criteria not satisfied']},f,c).allowed;
 return {id,expected,original,strict};
});
console.log(JSON.stringify(results,null,2));
assert.equal(results.filter(x=>x.original===x.expected).length,7);
assert.equal(results.filter(x=>x.strict===x.expected).length,12);
