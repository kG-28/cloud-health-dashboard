/* Pure calculations shared by the browser and Node test runner. */
(function(root, factory) {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.CloudModel = model;
})(typeof globalThis === 'object' ? globalThis : this, function() {
  'use strict';
  const BUDGETS = Object.freeze({'ap-south-1': 200, 'eu-west-1': 125, 'us-east-1': 160});
  const RESOURCES = Object.freeze([
    {name:'web-api-01', service:'EC2 · Web API', region:'ap-south-1', cpu:42, memory:51, availability:99.99, dailyCost:2.20},
    {name:'reports-db', service:'RDS · PostgreSQL', region:'ap-south-1', cpu:67, memory:89, availability:99.98, dailyCost:3.85},
    {name:'batch-worker', service:'EC2 · ETL', region:'ap-south-1', cpu:74, memory:62, availability:99.95, dailyCost:1.80},
    {name:'auth-service', service:'ECS · API', region:'eu-west-1', cpu:37, memory:43, availability:99.99, dailyCost:1.60},
    {name:'cache-primary', service:'ElastiCache · Redis', region:'eu-west-1', cpu:59, memory:76, availability:99.99, dailyCost:1.10},
    {name:'media-worker', service:'EC2 · Worker', region:'us-east-1', cpu:91, memory:71, availability:98.75, dailyCost:2.75},
    {name:'payments-api', service:'ECS · API', region:'us-east-1', cpu:56, memory:64, availability:99.92, dailyCost:2.10},
    {name:'web-api-02', service:'EC2 · Web API', region:'us-east-1', cpu:46, memory:53, availability:99.99, dailyCost:1.65},
  ].map(Object.freeze));
  const severity = {healthy:0, warning:1, critical:2};
  function classify(resource) {
    if (resource.cpu >= 85 || resource.memory >= 85 || resource.availability < 99) return 'critical';
    if (resource.cpu >= 70 || resource.memory >= 70 || resource.availability < 99.9) return 'warning';
    return 'healthy';
  }
  function reasons(resource) {
    return [
      resource.cpu >= 70 ? 'CPU ' + resource.cpu + '%' : null,
      resource.memory >= 70 ? 'Memory ' + resource.memory + '%' : null,
      resource.availability < 99.9 ? 'Availability ' + resource.availability.toFixed(2) + '%' : null,
    ].filter(Boolean);
  }
  const monthlyCost = r => Math.round(r.dailyCost * 3000) / 100;
  function filterResources(resources, {region='all', query='', alertsOnly=false} = {}) {
    const needle = query.trim().toLowerCase();
    return resources.filter(r =>
      (region === 'all' || r.region === region) &&
      (!needle || [r.name,r.service,r.region].some(s=>s.toLowerCase().includes(needle))) &&
      (!alertsOnly || classify(r) !== 'healthy')
    );
  }
  function summarize(resources) {
    const healthy = resources.filter(r=>classify(r)==='healthy').length;
    const critical = resources.filter(r=>classify(r)==='critical').length;
    const warning = resources.length - healthy - critical;
    return {total:resources.length, healthy, critical, warning, monthlyCost:Math.round(resources.reduce((s,r)=>s+monthlyCost(r),0)*100)/100};
  }
  function regionalCosts(resources) {
    return Object.entries(BUDGETS).filter(([region])=>resources.some(r=>r.region===region)).map(([region,budget])=>{
      const cost=summarize(resources.filter(r=>r.region===region)).monthlyCost;
      return {region,cost,budget,overBudget:cost>budget};
    });
  }
  function attentionQueue(resources) {
    return resources.filter(r=>classify(r)!=='healthy')
      .sort((a,b)=>severity[classify(b)]-severity[classify(a)] || a.name.localeCompare(b.name))
      .map(r=>({name:r.name,region:r.region,status:classify(r),reasons:reasons(r)}));
  }
  return {BUDGETS,RESOURCES,classify,reasons,monthlyCost,filterResources,summarize,regionalCosts,attentionQueue};
});
