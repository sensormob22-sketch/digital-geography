const fs=require('fs');const path=require('path');const vm=require('vm');
const root=path.join(__dirname,'..','public');
const base='https://example.edu/geography/';const listeners={};const stores=new Map();let offline=false;
const key=r=>typeof r==='string'?r:r.url;
class Cache {constructor(){this.m=new Map()}async match(url,opts={}){const direct=this.m.get(key(url));if(direct)return direct.clone();if(opts.ignoreSearch){const needle=new URL(key(url));for(const [u,r] of this.m){if(new URL(u).pathname===needle.pathname)return r.clone();}}return undefined}async put(url,r){this.m.set(key(url),r.clone())}async delete(url){return this.m.delete(key(url))}async addAll(urls){for(const url of urls){let response=await remote(url);if(!response.ok)throw Error('fail '+url);await this.put(url,response)}}async keys(){return [...this.m.keys()].map(url=>({url}))}}
const caches={open:async(name)=>{if(!stores.has(name))stores.set(name,new Cache());return stores.get(name)},keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name),match:async (url,opts={})=>{for(const c of stores.values()){let r=await c.match(url,opts);if(r)return r}},};
async function remote(req){if(offline)throw Error('OFFLINE');const url=new URL(key(req));if(!url.pathname.startsWith('/geography/'))return new Response('404',{status:404});let rel=url.pathname.substring('/geography/'.length)||'index.html';let f=path.join(root,rel);if(rel==='index.html'&&!fs.existsSync(f))f=path.join(__dirname,'fixtures','index.html');if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f))return new Response('404',{status:404});return new Response(fs.readFileSync(f),{status:200});}
const self={registration:{scope:base},location:{origin:'https://example.edu'},clients:{claim:async()=>{}},skipWaiting:()=>{},addEventListener:(name,cb)=>listeners[name]=cb};
vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self,caches,Response,Request,URL,console,fetch:remote});
async function event(name,extra={}){let job=Promise.resolve();let result;listeners[name]({waitUntil:p=>job=Promise.resolve(p),respondWith:p=>result=p,...extra});await job;return result?await result:null;}
async function message(type){let reply;await event('message',{data:{type},ports:[{postMessage(x){reply=x}}]});return reply}
(async()=>{const previousCore='geo-core-2026-12-curriculum135-v1-shell';await caches.open(previousCore);await event('install');await event('activate');console.log('core cache', [...stores.keys()]);
if(stores.has(previousCore))throw Error('Previous globe PWA core cache was not replaced');
if(!stores.has('geo-core-2026-12-remarks29-v1-grid-shell'))throw Error('Current globe PWA core version missing');console.log('status before',await message('CHECK_WORK'));console.log('download',await message('CACHE_WORK'));console.log('status after',await message('CHECK_WORK'));offline=true;const workURL=base+'works/9/3/index.html';let answer=await event('fetch',{request:{method:'GET',url:workURL,mode:'navigate'}});console.log('offline climate title?',(await answer.text()).includes('Метеолаб'),answer.status);let home=await event('fetch',{request:{method:'GET',url:base,mode:'navigate'}});console.log('offline home menu?',(await home.text()).includes('Практические работы по географии'));const globe=await event('fetch',{request:{method:'GET',url:base+'globus/index.html?grade=9&lang=ru',mode:'navigate'}});
const globeHtml=await globe.text();if(!globeHtml.includes('Учебный глобус'))throw Error('Offline globe was not served from PWA cache');
if(globeHtml!==fs.readFileSync(path.join(root,'globus','index.html'),'utf8'))throw Error('Offline globe does not match the current version');

const volcano=await event('fetch',{request:{method:'GET',url:base+'globus/volcano-marker.png',mode:'cors'}});
const volcanoBytes=new Uint8Array(await volcano.arrayBuffer());
if(!volcano.ok||volcanoBytes[0]!==137||volcanoBytes[1]!==80||volcanoBytes[2]!==78||volcanoBytes[3]!==71)throw Error('Volcano PNG missing offline');

for(const file of ['belarus-tectonics.js','belarus-tectonic-geometry.json','belarus-podlasie-brest.json','belarus-layers.js','belarus-grade9-names.js','belarus-grade9-areas.js','belarus-yelnia-ramsar.js','belarus-pripyat-atlas.js','belarus-provinces.json','belarus-province-facts.js','belarus-provinces-layer.js']){
 const asset=await event('fetch',{request:{method:'GET',url:base+'globus/'+file,mode:'cors'}});
 if(!asset?.ok||!(await asset.text()).length)throw Error('Grade 9 tectonics missing offline: '+file);
}
for(const file of ['belarus-deposit-data.js','belarus-deposits.js','belarus-deposit-facts.js','belarus-deposit-areas.json',...['oil','potash','rock-salt','dolomite'].map(k=>'mineral-symbols/'+k+'.svg')]){
 const asset=await event('fetch',{request:{method:'GET',url:base+'globus/'+file,mode:'cors'}});
 if(!asset?.ok||!(await asset.text()).length)throw Error('Grade 9 mineral asset missing offline: '+file);
}
for(const file of ['climate-belts.js','climate-belts.json','climate-belt-facts.js','natural-zones.js','natural-zones.json']){
 const asset=await event('fetch',{request:{method:'GET',url:base+'globus/'+file,mode:'cors'}});
 if(!asset?.ok||!(await asset.text()).length)throw Error('Grade 7 thematic asset missing offline: '+file);
}
const offlineGrid=await event('fetch',{request:{method:'GET',url:base+'globus/graticule.js',mode:'cors'}});
if(!offlineGrid?.ok||!(await offlineGrid.text()).includes('GLOBE_GRATICULE'))throw Error('Grade 6 degree grid missing offline');
for(const file of ['program-nomenclature.js','integration-map.js','migration-map.js','urban-facts.js','facts.js','power-plant-markers.js']){
 const asset=await event('fetch',{request:{method:'GET',url:base+'globus/'+file,mode:'cors'}});
 if(!asset?.ok||!(await asset.text()).length)throw Error('Grade 10-11 programme or card module missing offline: '+file);
}
const offlineTectonic=await event('fetch',{request:{method:'GET',url:base+'globus/tectonic-geometry.json',mode:'cors'}});
for(const file of ['archipelago-islands.js','archipelago-labels.js']){
 const asset=await event('fetch',{request:{method:'GET',url:base+'globus/'+file,mode:'cors'}});
 if(!asset?.ok||!(await asset.text()).length)throw Error('Grade 7 archipelago asset missing offline: '+file);
}
const offlineProjection=await event('fetch',{request:{method:'GET',url:base+'globus/vendor/globe-geodesy.js',mode:'cors'}});
const offlinePlateLabels=await event('fetch',{request:{method:'GET',url:base+'globus/tectonic-labels.json',mode:'cors'}});
if(!offlinePlateLabels?.ok||JSON.parse(await offlinePlateLabels.text()).labels.length!==70)
 throw Error('70 localized plate labels must be available offline');
const offlinePlatforms=await event('fetch',{request:{method:'GET',url:base+'globus/tectonic-platforms.json',mode:'cors'}});
if(!offlinePlatforms?.ok||JSON.parse(await offlinePlatforms.text()).platforms.length!==2)
 throw Error('Geological platform outlines must be available offline');

if(!offlineTectonic?.ok||JSON.parse(await offlineTectonic.text()).levels.length!==3||!offlineProjection?.ok)
 throw Error('Tectonic data or projection missing from offline cache');

for(const asset of ['globus/grade8-data.js','globus/grade8-map.js','globus/grade8-regional-lists.js','globus/lake-facts.js','globus/river-facts.js','globus/global-river-routes.js','globus/belarus-lake-groups.js','globus/intermittent-water.js','globus/grade8-coal-areas.js','globus/grade8-coal-supplement.js','globus/grade8-density-areas.js','globus/belarus-transport-areas.js','assets/flags/gn.svg','assets/flags/kh.svg','assets/flags/th.svg','globus/grade10-urban-outlines.js','globus/transsib-route.json','assets/flags/by.svg','assets/flags/ar.svg','assets/flags/az.svg','assets/flags/dz.svg']){
 const cached=await event('fetch',{request:{method:'GET',url:base+asset,mode:'cors'}});
 if(!cached?.ok||!(await cached.text()).length)throw Error('Grade 8 offline asset missing: '+asset);
}

const globeData=await event('fetch',{request:{method:'GET',url:base+'globus/world-110m.json',mode:'cors'}});
const topology=JSON.parse(await globeData.text());if(topology.type!=='Topology')throw Error('Offline globe geometry missing');
const detail=await event('fetch',{request:{method:'GET',url:base+'globus/world-50m.json',mode:'cors'}});
if(JSON.parse(await detail.text()).type!=='Topology')throw Error('Offline Natural Earth 50m vector geometry missing');
const objects=await event('fetch',{request:{method:'GET',url:base+'globus/objects.js',mode:'cors'}});
if(!(await objects.text()).includes('GLOBE_CATALOG'))throw Error('Offline nomenclature catalogue missing');
const translations=await event('fetch',{request:{method:'GET',url:base+'globus/translations.js',mode:'cors'}});
if(!(await translations.text()).includes('GLOBE_TRANSLATIONS'))throw Error('Offline three-language names missing');
const facts=await event('fetch',{request:{method:'GET',url:base+'globus/facts.js',mode:'cors'}});
if(!(await facts.text()).includes('GLOBE_FACTS'))throw Error('Offline globe object reference descriptions missing');
for(const file of ['areas.js','area-renderer.js','vector-map.js','hydrology-renderer.js','water-focus.js']){
 const response=await event('fetch',{request:{method:'GET',url:base+'globus/'+file,mode:'cors'}});
 if(!response||(await response.text()).length<1000)throw Error('Offline contour layer missing '+file);
}
const rivers=await event('fetch',{request:{method:'GET',url:base+'globus/hydrology-50m.json',mode:'cors'}});
const riversData=JSON.parse(await rivers.text());if(!riversData.rivers.length||!riversData.lakes.length)throw Error('Offline rivers or lakes missing');
const image=await event('fetch',{request:{method:'GET',url:base+'globus/relief-nasa-8192.jpg',mode:'cors'}});
const imageBytes=Buffer.from(await image.arrayBuffer());if(imageBytes.length<1000000||imageBytes[0]!==255||imageBytes[1]!==216)throw Error('Offline NASA 8K relief missing');
const belarusPNG=await event('fetch',{request:{method:'GET',url:base+'globus/belarus-relief-9.png',mode:'cors'}});
const pic=Buffer.from(await belarusPNG.arrayBuffer());
if(pic.length<100000||pic[0]!==137||pic[1]!==80||pic[2]!==78||pic[3]!==71)throw Error('Offline Belarus hypsometric DEM missing');
const meta=await event('fetch',{request:{method:'GET',url:base+'globus/belarus-relief-9.json',mode:'cors'}});
const metaData=JSON.parse(await meta.text());
if(metaData.range[0]>125||metaData.range[1]<260||metaData.grades[0]!==9)throw Error('Belarus elevation range invalid');
const fineHydro=await event('fetch',{request:{method:'GET',url:base+'globus/belarus-hydrology-10m.json',mode:'cors'}});
const fine=JSON.parse(await fineHydro.text());if(fine.rivers.length<50||fine.lakes.length<25)throw Error('Detailed offline Belarus hydrology was not cached');
const welcome=await event('fetch',{request:{method:'GET',url:base+'assets/home.css',mode:'cors'}});
if(!(await welcome.text()).includes('home-welcome'))throw Error('Offline welcome design missing');
for(const asset of ['disclosures.css','disclosures.js']){const response=await event('fetch',{request:{method:'GET',url:base+'assets/'+asset,mode:'cors'}});if((await response.text()).length<200)throw Error('Project disclosure framework missing '+asset)}
console.log('offline NASA relief, natural rivers/lakes, globe, translations, reference notes and contours: ok');
offline=false;console.log('remove',await message('REMOVE_WORK'));console.log('final',await message('CHECK_WORK'));})().catch(e=>{console.error(e);process.exit(1)});
