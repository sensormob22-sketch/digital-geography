const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({window:{}});
for(const f of ['areas','objects','belarus-lake-groups','water-focus'])vm.runInContext(fs.readFileSync('public/globus/'+f+'.js','utf8'),context);
const {GLOBE_WATER_FOCUS:W,GLOBE_BELARUS_LAKE_GROUPS:D,GLOBE_AREAS:A,GLOBE_CATALOG:C}=context.window;
const rows=C[9].flatMap(([,items])=>items.split(';').map(r=>r.split('|')));
const expected={'Браславские озёра':[2189943,300884,9581476,9581475,160997,300882,300880,300874,1101541,1101540,2189945],
 'Ушачские озёра':[17154693,5824347,6452960,3073507,3073572,8833370,581977,1691974]};
for(const [name,ids] of Object.entries(expected)){
 const row=rows.find(r=>r[0]===name),o={rawName:row[0],lat:+row[1],lon:+row[2],rawType:row[3]};
 assert.equal(A.get(name),null,'No oval fallback');
 const f=W.matching(o,null,null);assert(f?.lakeGroup&&f.source==='OpenStreetMap');
 assert.deepEqual(Array.from(f.f.lakes,l=>l.osmId),ids);
 for(const l of f.f.lakes){assert(l.areaKm2>0&&l.version>0&&l.source.endsWith('/'+l.osmId));for(const p of l.polygons)for(const r of p){assert(r.length>=4);assert.deepEqual(r[0],r.at(-1));}}
 for(const [w,h] of [[1000,620],[390,420]]){const fit=W.focusFor(o,A,null,null,w,h,650);assert(fit.hydro.lakeGroup&&fit.zoom>100);assert(fit.bounds.pts.length>100);}
 // Each actual polygon is drawn independently: no giant outline enclosing the land.
 const ctx={save(){},restore(){},setLineDash(){},beginPath(){this.n=(this.n||0)+1;},moveTo(){},lineTo(){},closePath(){},fill(r){assert.equal(r,'evenodd')},stroke(){}};
 W.draw(ctx,f,()=>({x:1,y:1,vis:1}),0,true);assert.equal(ctx.n,ids.length);
 assert.equal(W.matching({...o,rawType:'Национальный парк'},null,null),null);
}
assert.equal(W.lakeGroup({rawName:'Браславские озёра (нацпарк)',rawType:'Национальный парк'}),null);
console.log('BELARUS_LAKE_GROUPS_OK',11,8);
