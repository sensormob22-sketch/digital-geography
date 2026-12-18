const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const p='public/globus/belarus-deposit-facts.js';
class Element {
 constructor(tag){this.tagName=tag;this.text='';this.children=[];this.dataset={};this.style={};}
 set textContent(x){this.text=x;}
 get textContent(){return this.text+this.children.map(n=>n.textContent).join('');}
 append(n){this.children.push(n);}
 replaceChildren(){this.children=[];}
 setAttribute(key,value){this[key]=value;}
 *nodes(){yield this;for(const x of this.children)yield* x.nodes();}
}
function load(path){
 const ctx={window:{},document:{createElement:t=>new Element(t),createTextNode(value){const t=new Element('#text');t.textContent=value;return t;}}};
 vm.runInNewContext(fs.readFileSync(path,'utf8'),ctx);
 return ctx.window.GLOBE_BELARUS_DEPOSIT_FACTS;
}
const app=load(p);
// Values from official per-field Belgogeocentre graphs, 2021–2025 (thousands of tonnes).
const official={
 'Речицкое':[580,684,702,695,768], 'Осташковичское':[184,208,228,185,198],
 'Старобинское':[50865,20898,36417,39577,42720.9], 'Петриковское':[2142,2323,3903,4039,4431],
 'Мозырское':[559,582.5,585.9,594.5,606.6], 'Руба':[2714,2149.49,1952.24,2421,2862.65]
};
const oil={'Речицкое':15867,'Осташковичское':15859};
const labs={ru:'Добыча углеводородов',be:'Здабыча вуглевадародаў',en:'Hydrocarbon extraction'};
const labels={ru:'Источник',be:'Крыніца',en:'Source'};
for(const name of ['Речицкое','Осташковичское','Старобинское','Петриковское','Мозырское','Руба']){
 const facts=app.get(name);
 assert.equal(facts.reserves.length,0,'Never publish undated reserves as current');
 assert.deepEqual(Array.from(facts.output,e=>[e.asOf,e.value,e.unit.ru]),official[name].map((e,i)=>[String(2021+i),e,'тыс. т']));
 for(const lang of ['ru','be','en']){
  const view=new Element('root');app.render(view,name,lang);
  const added=[...view.nodes()];
  assert(!/Источники проверены|Крыніцы правераны|Sources checked|Дата состояния запасов в архивном|Реестр показывает добычу в объединённой/.test(view.textContent));
  assert(added.filter(n=>n.tagName==='a').every(n=>n.textContent===labels[lang]&&n.href.startsWith('https://')));
  const output=added.find(n=>n.dataset.depositFact==='output');
  assert.equal(output.children.filter(n=>n.className==='deposit-trend').length,1);
  if(oil[name]){
   assert.equal([...output.nodes()].filter(n=>n.tagName==='li'&&n.textContent.startsWith(labs[lang])).length,5);
   assert([...output.nodes()].filter(n=>n.tagName==='a').every(n=>n.href.endsWith('id='+oil[name])));
  }
  if(name==='Осташковичское')assert(view.textContent.includes('1968-10-01'));
  if(name==='Старобинское')assert(view.textContent.includes('2000-01-01'));
 }
}
console.log('18 localized cards passed; 30 official production records, labels, links and historical dates verified.');
