const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{}};vm.createContext(context);
for(const n of ['objects','translations','program-nomenclature','lake-facts','river-facts','grade6-lake-records'])
 vm.runInContext(fs.readFileSync('public/globus/'+n+'.js','utf8'),context);
const {GLOBE_CATALOG:C,GLOBE_PROGRAM_NOMENCLATURE:P,GLOBE_LAKE_FACTS:L,GLOBE_RIVER_FACTS:R}=context.window;
const rivers=[],lakes=[];
for(let grade=6;grade<=11;grade++)for(const [,items] of P[grade]||C[grade]||[])for(const row of items.split(';')){
 const [name,,,type]=row.split('|');
 if(/^(Река|Приток)/.test(type)||grade===11&&name==='Река Ганг')rivers.push(name);
 if(/^(Озеро|Группа озёр|Море-озеро|Подлёдное озеро|Водохранилище)/.test(type)||grade===11&&['Аральское море','Озеро Чад'].includes(name))lakes.push(name);
}
assert.equal(rivers.length,42);assert.equal(new Set(rivers).size,33);
assert.equal(lakes.length,43);assert.equal(new Set(lakes).size,29);
const langs=['ru','be','en'];
for(const [api,items,kind] of [[R,rivers,'river'],[L,lakes,'lake']])for(const name of items)for(const lang of langs){
 const fact=api.get(name,lang);assert(fact,name+' '+lang+' '+kind);assert.match(fact.source,/^https:\/\//);
 assert.equal(fact.rows.length,kind==='lake'&&['Великие озёра','Браславские озёра','Ушачские озёра'].includes(name)?1:2);
 for(const row of fact.rows){assert.equal(row.length,2);assert(row.every(s=>typeof s==='string'&&s.trim()));}
 assert.equal(new Set(fact.rows.map(r=>r[0])).size,fact.rows.length);
 if(kind==='river'){assert.match(fact.rows[0][1],lang==='en'?/km\b/:/км/);assert(fact.rows[1][1].length>25);assert(fact.links.every(x=>/^https:\/\//.test(x.url)));}
 else {assert.match(fact.rows[0][1],lang==='en'?/km²/:/км²/);if(fact.rows.length>1)assert.match(fact.rows[1][1],lang==='en'?/m\b/:/м/);}
}
for(const bad of ['Бассейн реки Конго','Дельта реки Янцзы','Водопад Виктория','constructor','Браславские озёра (нацпарк)']){
 assert.equal(R.get(bad,'ru'),null);assert.equal(L.get(bad,'ru'),null);
}
assert.match(R.get('Янцзы').rows[0][1],/6\s300/);
assert.match(R.get('Река Муррей').rows[0][1],/2\s508/);
assert.match(R.get('Конго').rows[0][1],/4\s700/);
assert.equal(R.get('Река Муррей').rows[0][1],R.get('Муррей').rows[0][1]);
assert.match(L.get('Байкал').rows[1][1],/1\s642/);
assert.match(L.get('Виктория').rows[0][1],/68\s870/);
assert.match(L.get('Аральское море').rows[1][1],/до 1960/);
assert.match(L.get('Озеро Чад').rows[0][1],/2023/);
assert.match(L.get('Мертвое море').rows[0][1],/оценка, 2024/);
assert.match(L.get('Озеро Восток').rows[1][1],/оценка, 2019/);
assert.match(L.get('Освейское','be').rows[0][1],/52,8/);
console.log('HYDRO_FACTS_OK',rivers.length,'river occurrences',lakes.length,'lake occurrences',langs.length,'languages');
