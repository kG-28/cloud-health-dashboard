const { test }=require('node:test');
const assert=require('node:assert/strict');
const M=require('./model');
const base={name:'test',service:'EC2',region:'ap-south-1',cpu:20,memory:30,availability:99.99,dailyCost:1.23};
test('threshold boundaries: CPU, memory, availability individually',()=>{
  for(const [field,value,status] of [['cpu',69,'healthy'],['cpu',70,'warning'],['cpu',85,'critical'],['memory',70,'warning'],['memory',85,'critical'],['availability',99.9,'healthy'],['availability',99.899,'warning'],['availability',99,'warning'],['availability',98.99,'critical']]) {
    assert.equal(M.classify({...base,[field]:value}),status);
  }
});
test('worst severity wins even when multiple signals are unhealthy',()=>{
 assert.equal(M.classify({...base,cpu:74,memory:91}), 'critical');
 assert.deepEqual(M.reasons({...base,cpu:74,memory:91,availability:98.9}), ['CPU 74%','Memory 91%','Availability 98.90%']);
});
test('monthly cost estimate is 30 days and aggregates exactly in cents',()=>{
 assert.equal(M.monthlyCost(base),36.9);
 assert.equal(M.summarize(M.RESOURCES).monthlyCost,511.5);
});
test('overview distinguishes number of affected resources from alert signals',()=>{
 const result=M.summarize(M.RESOURCES);
 assert.deepEqual(result,{total:8,healthy:4,critical:2,warning:2,monthlyCost:511.5});
});
test('regional budget comparison is accurate, equality is not over budget',()=>{
 const rows=M.regionalCosts(M.RESOURCES);
 assert.deepEqual(rows,[{region:'ap-south-1',cost:235.5,budget:200,overBudget:true},{region:'eu-west-1',cost:81,budget:125,overBudget:false},{region:'us-east-1',cost:195,budget:160,overBudget:true}]);
});
test('region, case insensitive search, needs attention filter intersect',()=>{
 const filtered=M.filterResources(M.RESOURCES,{region:'ap-south-1',query:'  RDS  ',alertsOnly:true});
 assert.deepEqual(filtered.map(r=>r.name),['reports-db']);
 assert.equal(M.summarize(filtered).monthlyCost,115.5);
 assert.equal(M.regionalCosts(filtered)[0].cost,115.5);
 assert.deepEqual(M.attentionQueue(filtered)[0].reasons,['Memory 89%']);
});
test('empty state does not invent resources or costs',()=>{
 const x=M.filterResources(M.RESOURCES,{query:'nonsense'});
 assert.deepEqual(M.summarize(x),{total:0,healthy:0,critical:0,warning:0,monthlyCost:0});
 assert.deepEqual(M.regionalCosts(x),[]);assert.deepEqual(M.attentionQueue(x),[]);
});
test('queue severity ordering and source order preservation',()=>{
 const before=M.RESOURCES.map(r=>r.name);
 assert.deepEqual(M.attentionQueue(M.RESOURCES).map(r=>r.name),['media-worker','reports-db','batch-worker','cache-primary']);
 assert.deepEqual(M.RESOURCES.map(r=>r.name),before);
});
