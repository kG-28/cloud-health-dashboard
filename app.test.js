/* Dependency-free DOM contract harness for the actual browser scripts.
 * This verifies event wiring/rendered data, not visual layout or browser APIs.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
class Element {
  constructor(){this.children=[];this.value='';this.checked=false;this._text='';this.style={};this.events={};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  addEventListener(type,fn){this.events[type]=fn;}
  dispatch(type){this.events[type]();}
  set textContent(value){this._text=String(value);this.children=[];}
  get textContent(){return this._text+this.children.map(e=>e.textContent).join(' ');}
}
test('index entry point loads both browser scripts; controls and metrics stay synchronized',()=>{
  const html=fs.readFileSync('index.html','utf8');
  const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  nodes.region.value='all';
  const document={getElementById:id=>nodes[id],createElement:()=>new Element()};
  const sandbox=vm.createContext({document,Intl});
  for(const match of html.matchAll(/<script src="([^"]+)"/g)){
    vm.runInContext(fs.readFileSync(match[1],'utf8'),sandbox,{filename:match[1]});
  }
  assert.equal(nodes.total.textContent,'8');
  assert.equal(nodes.healthy.textContent,'4');
  assert.equal(nodes.cost.textContent,'$511.50');
  assert.equal(nodes['alert-count'].textContent,'4');
  assert.equal(nodes.resources.children.length,8);
  nodes.region.value='ap-south-1';nodes.region.dispatch('change');
  nodes.query.value='RDS';nodes.query.dispatch('input');
  nodes['alerts-only'].checked=true;nodes['alerts-only'].dispatch('change');
  assert.equal(nodes.total.textContent,'1');assert.equal(nodes.cost.textContent,'$115.50');
  assert.equal(nodes['alert-count'].textContent,'1');
  assert.match(nodes.resources.textContent,/reports-db/);assert.doesNotMatch(nodes.resources.textContent,/web-api-01/);
  assert.match(nodes.queue.textContent,/Memory 89%/);assert.match(nodes['cost-bars'].textContent,/Mumbai/);
  assert.doesNotMatch(nodes['cost-bars'].textContent,/Ireland/);
  nodes.query.value='nonsense';nodes.query.dispatch('input');
  assert.equal(nodes.total.textContent,'0');assert.equal(nodes.cost.textContent,'$0.00');
  assert.match(nodes.resources.textContent,/No matching resources/);
  assert.match(nodes.queue.textContent,/No alerts/);
  nodes.reset.dispatch('click');assert.equal(nodes.total.textContent,'8');
  assert.equal(nodes.cost.textContent,'$511.50');assert.equal(nodes.resources.children.length,8);
});
