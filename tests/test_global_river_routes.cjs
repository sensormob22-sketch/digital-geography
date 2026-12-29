const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{}};vm.createContext(context);
for(const n of ['global-river-routes','water-focus'])vm.runInContext(fs.readFileSync('public/globus/'+n+'.js','utf8'),context);
const {GLOBE_GLOBAL_RIVER_ROUTES:data,GLOBE_WATER_FOCUS:W}=context.window;
const routes=Array.from(data.rivers);
assert.equal(routes.length,5);
assert.deepEqual(routes.map(f=>f.rawName).sort(),['Конго','Муррей','Янцзы','Амазонка','Река Ориноко'].sort());
const distance=(a,b)=>{
 const D=Math.PI/180,p=a[1]*D,q=b[1]*D,d=(b[0]-a[0])*D;
 return 6371*2*Math.asin(Math.min(1,Math.sqrt(Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(d/2)**2)));
};
const checks={
 'Янцзы':{ends:[[91.036255,33.43004],[122.368469,30.993503]],range:[5900,6400],min:2400,ways:176,raw:13999,rawKm:6153.99},
 'Конго':{ends:[[26.5028,-11.764615],[12.37361,-6.053716]],range:[4000,4500],min:1400,ways:334,raw:23607,rawKm:4284.09},
 'Муррей':{ends:[[148.194691,-36.796251],[138.877993,-35.558501]],range:[2200,2900],min:2000,ways:74,raw:23611,rawKm:2512.91},
 'Амазонка':{ends:[[-71.764680,-15.518249],[-49.275913,-0.022530]],range:[6200,6400],min:1800,ways:106,raw:12555,rawKm:6338.19},
 'Река Ориноко':{ends:[[-63.408188,2.385771],[-60.697529,8.624148]],range:[1950,2150],min:700,ways:276,raw:13617,rawKm:2060.84}
};
for(const f of routes){
 const {ends,range,min,ways,raw,rawKm}=checks[f.rawName];
 assert.equal(f.validation.usedWayCount,ways);assert.equal(f.validation.originalVertices,raw);
 assert.equal(f.validation.mappedLengthKm,rawKm);assert.equal(f.validation.reversedLengthKm,0);
 assert(f.validation.maxSimplificationDeviationKm<=0.25);
 assert.equal(f.validation.usedWayIds.length,ways);assert.equal(new Set(f.validation.usedWayIds).size,ways);
 assert(f.sources.every(s=>/^[a-f0-9]{64}$/.test(s.sha256)));
 assert.equal(f.paths.length,1,'One source-to-mouth route: '+f.rawName);
 const line=f.paths[0];assert(line.length>=min,f.rawName+' too few vertices '+line.length);
 assert(line.every(p=>p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90));
 const segments=line.slice(1).map((b,i)=>distance(line[i],b)),length=segments.reduce((a,b)=>a+b,0);
 assert(length>=range[0]&&length<=range[1],f.rawName+' mapped length '+length);
 assert(Math.max(...segments)<40,'Unexpected giant jump in '+f.rawName);
 assert(distance(line[0],ends[0])<0.001&&distance(line.at(-1),ends[1])<0.001,'Incorrect endpoints: '+f.rawName);
 assert(Math.abs(length-f.validation.simplifiedLengthKm)<.2);
 assert(/^https:\/\//.test(f.source)&&/^https:\/\//.test(f.licenseUrl)&&f.sourceLabel);
 const sample={name:f.name,rank:2,paths:[line.slice(5,11)]};
 const o={rawName:f.rawName,rawType:'Река',lon:line[50][0],lat:line[50][1]};
 assert.strictEqual(W.matching(o,{rivers:[sample]},null).f,f,'Documented route replaces Natural Earth fragment');
 assert.equal(W.matching({...o,rawType:'Геоэкологический объект'},null,null),null);
 for(const [w,h] of [[900,700],[390,400]]){
  const fit=W.focusFor(o,null,null,null,w,h,650);assert(fit.hydro.documented&&fit.zoom>1);
  assert(fit.hydro.f.paths[0].length===line.length);
 }
}
assert.strictEqual(W.matching({rawName:'Река Муррей',rawType:'Река',lat:-35,lon:142},null,null).f,routes.find(f=>f.rawName==='Муррей'));
const amazon=routes.find(f=>f.rawName==='Амазонка'),orinoco=routes.find(f=>f.rawName==='Река Ориноко');
assert.deepEqual(Array.from(amazon.validation.endpointNodeIds),[6499061832,966889091]);
assert.deepEqual(Array.from(orinoco.validation.endpointNodeIds),[10297640079,13758551719]);
assert.equal(amazon.validation.coastlineWayId,1475337442);
assert.equal(orinoco.validation.coastlineWayId,1503351864);
assert.equal(W.matching({rawName:'Река Амазонка',rawType:'Река'},null,null).f,amazon);
assert.equal(W.matching({rawName:'Ориноко',rawType:'Река'},null,null).f,orinoco);
assert(Math.abs(amazon.paths[0][0][0]+71.765278)<0.001 && Math.abs(amazon.paths[0][0][1]+15.518056)<0.001,'Recognized Apacheta spring');
assert.equal(W.matching({rawName:'Бассейн реки Конго',rawType:'Геоэкологический объект',lat:0,lon:25},null,null),null);
console.log('GLOBAL_RIVER_ROUTES_OK',routes.map(f=>f.rawName+':'+f.paths[0].length).join(', '));
