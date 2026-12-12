/* Verify spherical membership and assemble compact local labels.
   Usage: node scripts/build-tectonic-labels.cjs /tmp/label-points.json OUTPUT */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,'public/globus/vendor/globe-geodesy.js'),'utf8'),ctx);
const {geoContains,geoArea}=ctx.GlobeGeodesy;
const translations=new Map();
for(const line of fs.readFileSync(path.join(__dirname,'data/tectonic-plate-names.psv'),'utf8').trim().split(/\r?\n/)){
 const [codes,name,ru,be]=line.split('|');
 assert(codes&&name&&ru&&be&&!translations.has(name),'Missing or duplicate label: '+line);
 translations.set(name,{codes,ru,be});
}
const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const labels=raw.map(({geo,candidates,id,name,type,plateCodes,plateIds,sourceIds})=>{
 const t=translations.get(name);assert(t,'Missing translation for '+name);
 assert.deepEqual(t.codes.split(',').sort(),plateCodes.slice().sort(),name+' code mismatch');
 assert(['rigid plate','microplate'].includes(type),name+' is not a plate');
 for(const poly of geo.coordinates)for(const ring of poly)ring.reverse();
 assert(geoArea(geo)>0&&geoArea(geo)<2*Math.PI,'Wrong spherical interior: '+name);
 const points=[];
 for(const c of candidates){
  if(geoContains(geo,c.point)&&!points.some(p=>p[0]===c.point[0]&&p[1]===c.point[1]))points.push(c.point);
 }
 assert(points.length>0&&points.every(p=>geoContains(geo,p)),name+' has no verified label point');
 const English=name+(type==='rigid plate'?' Plate':' Microplate');
 return {id,name,type,plateCodes,plateIds,sourceIds,steradians:Number(geoArea(geo).toFixed(7)),labels:{ru:t.ru,be:t.be,en:English},points};
});
assert.equal(labels.length,70);
assert.equal(labels.filter(x=>x.type==='rigid plate').length,16);
assert.equal(labels.filter(x=>x.type==='microplate').length,54);
assert.equal(new Set(labels.map(x=>x.id)).size,70);
for(const l of ['ru','be','en'])assert.equal(new Set(labels.map(x=>x.labels[l])).size,70,'Duplicate display label '+l);
const pac=labels.find(x=>x.name==='Pacific'),ant=labels.find(x=>x.name==='Antarctic');
assert(pac.points.some(([lon])=>lon<-100)&&pac.points.some(([lon])=>lon>130));
assert(ant.points.some(([,lat])=>lat<-60));
const output={
 source:{citation:'Hasterok, Halpin, Collins, Hand, Kreemer, Gard, Glorie (2022)',
 authorsRepository:'https://github.com/dhasterok/global_tectonics',dataset:'https://zenodo.org/records/6586972',
 doi:'10.1016/j.earscirev.2022.104069',license:'CC BY 4.0',retrieved:'2026-12-11',
 coordinates:'WGS 84 [lon,lat]; validated inside versioned spherical MultiPolygons'},
 labels
};
fs.writeFileSync(process.argv[3],JSON.stringify(output)+'\n');
console.log(labels.length,'plates;',labels.reduce((n,x)=>n+x.points.length,0),'verified spherical label candidates');
