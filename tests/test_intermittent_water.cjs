'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({window:{}});
for(const n of ['areas','intermittent-water','water-focus'])vm.runInContext(fs.readFileSync('public/globus/'+n+'.js','utf8'),context);
const {GLOBE_INTERMITTENT_WATER:data,GLOBE_WATER_FOCUS:W,GLOBE_AREAS:A}=context.window;
const cooper=data.rivers[0],titicaca=data.lakes[0],eyre=data.lakes[1];
assert.equal(cooper.rawName,'Река Купер-Крик');assert.equal(cooper.intermittent,true);
assert.equal(cooper.validation.sourceSegmentCount,2055);assert.equal(cooper.validation.sourceVertexCount,39751);
assert.equal(new Set(cooper.validation.sourceObjectIds).size,2055);
assert(cooper.validation.maxSimplificationDeviationKm<=.25);assert.equal(cooper.paths.length,163);
assert.equal(cooper.paths.reduce((n,p)=>n+p.length,0),1661);
assert.equal(cooper.validation.retainedVertices,1661);
assert.equal(cooper.license,'CC BY 4.0');assert(cooper.sources.every(x=>/^[a-f0-9]{64}$/.test(x.sha256)));
const coords=f=>f.paths.flat(),project=(lat,lon)=>({x:lon*1000,y:lat*1000,vis:1});
for(const f of [cooper,titicaca,eyre])assert(coords(f).every(p=>p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90));
const near=(p,q,deg=.02)=>Math.hypot(p[0]-q[0],p[1]-q[1])<=deg;
assert(coords(cooper).some(p=>near(p,[142.916804,-25.161552])),'Upper named channel');
assert(coords(cooper).some(p=>near(p,[137.708668,-28.408596])),'Lower channel to Eyre North');
assert(coords(cooper).some(p=>near(p,[140.738,-27.748],.5)),'Cooper near catalogue location');
assert.equal(titicaca.sourceId,1159113279);assert.equal(eyre.sourceId,1159126091);
assert.equal(titicaca.paths[0].length,401);assert.equal(eyre.paths[0].length,271);
assert.equal(titicaca.intermittent,false);assert.equal(eyre.intermittent,true);
for(const lake of [titicaca,eyre]){
 assert.deepEqual(lake.paths[0][0],lake.paths[0].at(-1));assert(!A.get(lake.rawName),'Schematic fallback must not remain');
 assert.equal(lake.license,'Public domain');assert.match(lake.sourceSHA256,/^[a-f0-9]{64}$/);
}
const cases=[[cooper,'Река',140.738,-27.748,true],[titicaca,'Озеро',-69.35,-15.86,false],[eyre,'Озеро',137.35,-28.3,true]];
for(const [f,rawType,lon,lat,dashed] of cases){
 const o={rawName:f.rawName,rawType,lon,lat};const match=W.matching(o,null,null);assert.strictEqual(match.f,f);
 // The exact offline source takes precedence over any inaccurate 50m fragment.
 assert.strictEqual(W.matching(o,{rivers:[{name:f.name,paths:[[[lon,lat],[lon+.1,lat]]]}],lakes:[{name:f.name,paths:[[[lon,lat],[lon+.1,lat],[lon+.1,lat+.1],[lon,lat]]]}]},null).f,f);
 assert.equal(W.matching({...o,rawType:'Государство'},null,null),null);
 for(const [w,h] of [[1365,650],[390,400]]){const fit=W.focusFor(o,A,null,null,w,h,650);assert(fit.hydro?.f===f&&fit.zoom>1);}
 let dashes=[],strokes=[],fill=0;const ctx={save(){},restore(){},setLineDash(v){dashes=Array.from(v)},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fill++},stroke(){strokes.push(dashes.join(','))}};
 W.draw(ctx,match,project,0,true);assert(strokes.length>=3);assert(strokes.every(x=>dashed?x==='14,11':x===''),'All rendered passes must leave the same real dash gaps');
 assert.equal(fill,rawType==='Озеро'&&!dashed?1:0,'Dry area must not imply a permanent water surface');
}
console.log('INTERMITTENT_WATER_OK',cooper.paths.length,'Cooper paths',titicaca.paths[0].length,eyre.paths[0].length,'lake vertices, exact matches and dashed passes');
