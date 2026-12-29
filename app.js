'use strict';
const M = CloudModel;
const el = id => document.getElementById(id);
const usd = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const names = {'ap-south-1':'Mumbai','eu-west-1':'Ireland','us-east-1':'Virginia'};
function element(tag, text, cls) {
  const node=document.createElement(tag);
  if (text !== undefined) node.textContent=text;
  if (cls) node.className=cls;
  return node;
}
function statusPill(status) {
  return element('span',status[0].toUpperCase()+status.slice(1),'status '+status);
}
function usage(value) {
  const box=element('div',undefined,'usage');
  const span=element('span',value+'%');
  const bar=element('span',undefined,'usage-track');
  const fill=element('span',undefined,'usage-fill '+(value>=85?'critical':value>=70?'warning':'healthy'));
  fill.style.width=value+'%'; bar.append(fill); box.append(span,bar); return box;
}
function render() {
  const resources=M.filterResources(M.RESOURCES,{region:el('region').value,query:el('query').value,alertsOnly:el('alerts-only').checked});
  const sum=M.summarize(resources);
  el('total').textContent=sum.total;
  el('healthy').textContent=sum.healthy;
  el('health-note').textContent=sum.total ? Math.round(sum.healthy/sum.total*100)+'% of current view' : 'No resources match';
  el('cost').textContent=usd(sum.monthlyCost);
  el('alert-count').textContent=sum.critical+sum.warning;
  el('alert-note').textContent=sum.critical+' critical · '+sum.warning+' warning';
  el('result-count').textContent=resources.length+' of '+M.RESOURCES.length+' resources';
  const costs=M.regionalCosts(resources), costBars=el('cost-bars');
  costBars.replaceChildren();
  if (!costs.length) costBars.append(element('p','No regional costs to display.','empty'));
  const max=Math.max(1,...costs.flatMap(c=>[c.cost,c.budget]));
  costs.forEach(c=>{
    const item=element('div',undefined,'cost-row');
    const line=element('div',undefined,'cost-label');
    line.append(element('strong',names[c.region]),element('span',usd(c.cost)+' / '+usd(c.budget),c.overBudget?'over':''));
    const track=element('div',undefined,'cost-track');
    const bar=element('div',undefined,'cost-fill'+(c.overBudget?' over-budget':''));
    const marker=element('span',undefined,'budget-marker');
    bar.style.width=100*c.cost/max+'%'; marker.style.left=100*c.budget/max+'%';
    track.append(bar,marker);
    item.append(line,track); costBars.append(item);
  });
  const queue=el('queue'); queue.replaceChildren();
  const alerts=M.attentionQueue(resources);
  if (!alerts.length) queue.append(element('li','No alerts in current view.','empty'));
  alerts.forEach(a=>{
    const li=element('li',undefined,'alert-row');
    const detail=element('div'); detail.append(element('strong',a.name),element('small',a.reasons.join(' · ')+' / '+names[a.region]));
    li.append(statusPill(a.status),detail); queue.append(li);
  });
  const tbody=el('resources'); tbody.replaceChildren();
  if (!resources.length) {
    const row=element('tr'), td=element('td','No matching resources. Try changing your filters.','empty');td.colSpan=7;row.append(td);tbody.append(row);
  }
  resources.forEach(r=>{
    const row=element('tr'), title=element('th',undefined,'resource-name');
    title.scope='row'; title.append(element('strong',r.name),element('small',r.service));
    row.append(title,element('td',names[r.region]));
    const cpu=element('td');cpu.append(usage(r.cpu));
    const mem=element('td');mem.append(usage(r.memory));
    const status=element('td');status.append(statusPill(M.classify(r)));
    row.append(cpu,mem,element('td',r.availability.toFixed(2)+'%'),element('td',usd(M.monthlyCost(r))),status);
    tbody.append(row);
  });
}
el('region').addEventListener('change',render);
el('query').addEventListener('input',render);
el('alerts-only').addEventListener('change',render);
el('reset').addEventListener('click',()=>{
  el('region').value='all';el('query').value='';el('alerts-only').checked=false;render();
});
render();
