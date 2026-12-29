/* Платформа «Цифровая география». Service Worker: core shell + opt-in works. */
const VERSION='geo-core-2026-12-remarks29-v3-grid';
const CITY_ARMS='geo-belarus-city-heraldry-v1';
const CORE=`${VERSION}-shell`;
const WORKS='geo-offline-works-v6';
const BASE=new URL(self.registration.scope);
const coreFiles=['./','index.html','offline.html','manifest.webmanifest','assets/styles.css','assets/home.css','assets/disclosures.css','assets/disclosures.js','assets/app.js','assets/pwa.js','assets/favicon.svg','assets/icons/icon-192.png','assets/icons/icon-512.png','assets/icons/icon-maskable-512.png','globus/index.html','globus/objects.js','globus/program-nomenclature.js','globus/integration-map.js','globus/migration-map.js','globus/translations.js','globus/facts.js','globus/grade6-lake-records.js','globus/lake-facts.js','globus/river-facts.js','globus/peak-elevations.js','globus/grade11-geoeco.js','globus/country-facts.js','globus/country-profile-data.js','globus/country-profiles.js','globus/country-flag-anchors.js','globus/country-capital-coordinates.js','globus/country-capitals.js','assets/flags/ae.svg','assets/flags/af.svg','assets/flags/al.svg','assets/flags/at.svg','assets/flags/be.svg','assets/flags/bg.svg','assets/flags/bi.svg','assets/flags/bo.svg','assets/flags/cd.svg','assets/flags/cf.svg','assets/flags/cy.svg','assets/flags/cz.svg','assets/flags/hr.svg','assets/flags/ht.svg','assets/flags/hu.svg','assets/flags/ie.svg','assets/flags/ir.svg','assets/flags/kr.svg','assets/flags/ls.svg','assets/flags/lu.svg','assets/flags/ma.svg','assets/flags/mc.svg','assets/flags/md.svg','assets/flags/me.svg','assets/flags/mg.svg','assets/flags/mh.svg','assets/flags/mt.svg','assets/flags/nl.svg','assets/flags/ph.svg','assets/flags/py.svg','assets/flags/ro.svg','assets/flags/rs.svg','assets/flags/sd.svg','assets/flags/si.svg','assets/flags/sk.svg','assets/flags/sm.svg','assets/flags/ss.svg','assets/flags/sy.svg','assets/flags/td.svg','assets/flags/tl.svg','assets/flags/tr.svg','assets/flags/uy.svg','assets/flags/va.svg','assets/flags/ve.svg','assets/flags/vn.svg','assets/flags/zm.svg','globus/territorial-profile-data.js','globus/territorial-profiles.js','assets/flags/bm.svg','assets/flags/fk.svg','assets/flags/gi.svg','assets/flags/gl.svg','assets/flags/gu.svg','assets/flags/nc.svg','assets/flags/northern-cyprus.svg','assets/flags/pr.svg','assets/flags/somaliland.svg','assets/flags/transnistria.svg','assets/flags/xk.svg','globus/grade8-data.js','globus/grade8-map.js','globus/grade8-regional-lists.js','globus/grade8-density-areas.js','globus/grade8-petroleum-areas.js','globus/grade8-coal-areas.js','globus/grade8-coal-supplement.js','globus/grade10-urban-outlines.js','globus/grade8-mineral-facts.js','globus/mineral-markers.js','globus/mineral-symbols/coal.svg','globus/mineral-symbols/gas.svg','globus/mineral-symbols/iron-ore.svg','globus/mineral-symbols/lignite.svg','globus/mineral-symbols/manganese-ore.svg','globus/transsib-route.json','globus/transsib-route.ODbL.md','assets/flags/au.svg','assets/flags/az.svg','assets/flags/dz.svg','assets/flags/by.svg','assets/flags/ar.svg','assets/flags/am.svg','assets/flags/gb.svg','assets/flags/gr.svg','assets/flags/ge.svg','assets/flags/dk.svg','assets/flags/eg.svg','assets/flags/es.svg','assets/flags/it.svg','assets/flags/kz.svg','assets/flags/co.svg','assets/flags/kg.svg','assets/flags/lv.svg','assets/flags/lt.svg','assets/flags/mx.svg','assets/flags/nz.svg','assets/flags/pe.svg','assets/flags/pl.svg','assets/flags/pt.svg','assets/flags/tj.svg','assets/flags/tm.svg','assets/flags/ua.svg','assets/flags/uz.svg','assets/flags/fi.svg','assets/flags/fr.svg','assets/flags/gn.svg','assets/flags/kh.svg','assets/flags/th.svg','assets/flags/cl.svg','assets/flags/se.svg','assets/flags/ee.svg','assets/flags/za.svg','assets/flags/ru.svg','assets/flags/ca.svg','assets/flags/cn.svg','assets/flags/us.svg','assets/flags/br.svg','assets/flags/in.svg','assets/flags/id.svg','assets/flags/pk.svg','assets/flags/bh.svg','assets/flags/mn.svg','assets/flags/qa.svg','assets/flags/pg.svg','assets/flags/sa.svg','assets/flags/de.svg','assets/flags/jp.svg','assets/flags/sg.svg','assets/flags/so.svg','assets/flags/ne.svg','assets/flags/bd.svg','assets/flags/ng.svg','assets/flags/no.svg','globus/belarus-regions.js','globus/belarus-cities.js','assets/city-arms/minsk.png','assets/city-arms/brest.png','assets/city-arms/vitebsk.png','assets/city-arms/gomel.png','assets/city-arms/grodno.png','assets/city-arms/mogilev.png','assets/city-arms/baranovichi.png','assets/city-arms/bobruisk.png','assets/city-arms/borisov.png','assets/city-arms/mozyr.png','assets/city-arms/orsha.png','assets/city-arms/pinsk.png','assets/city-arms/polotsk.png','assets/city-arms/soligorsk.png','assets/city-arms/novopolotsk.png','assets/city-arms/lida.png','assets/city-arms/molodechno.png','assets/city-arms/zhodino.png','globus/belarus-view.js','assets/tnc/toyota.svg','assets/tnc/volkswagen-group.svg','assets/tnc/daimler.svg','globus/belarus-summits-satellites.js','globus/volcano-marker.png','globus/urban-facts.js','globus/belarus-oblasts.json','globus/protected-belarus-osm.json','globus/areas.js','globus/grade6-ocean-areas.js','globus/ocean-current-data.js','globus/ocean-currents.js','globus/grade11-geoeco-areas.js','globus/grade11-geoeco-quarry.js','globus/pacific-areas.js','globus/grade7-areas.js','globus/climate-belt-facts.js','globus/climate-belts.js','globus/climate-belts.json','globus/natural-zones.js','globus/graticule.js','globus/natural-zones.json','globus/tectonic-layer.js','globus/tectonic-geometry.json','globus/tectonic-labels.json','globus/tectonic-platforms.json','globus/belarus-tectonics.js','globus/belarus-layers.js','globus/belarus-grade9-names.js','globus/belarus-grade9-areas.js','globus/belarus-transport-areas.js','globus/belarus-highland-outlines.js','globus/belarus-yelnia-ramsar.js','globus/belarus-pripyat-atlas.js','globus/belarus-provinces.json','globus/belarus-province-facts.js','globus/belarus-provinces-layer.js','globus/belarus-tectonic-geometry.json','globus/belarus-podlasie-brest.json','globus/belarus-deposits.js','globus/belarus-deposit-facts.js','globus/belarus-deposit-data.js','globus/belarus-deposit-areas.json','globus/mineral-symbols/oil.svg','globus/mineral-symbols/potash.svg','globus/mineral-symbols/rock-salt.svg','globus/mineral-symbols/dolomite.svg','globus/vendor/globe-geodesy.js','globus/vendor/globe-geodesy.LICENSE.txt','globus/area-renderer.js','globus/archipelago-islands.js','globus/archipelago-labels.js','globus/power-plant-markers.js','globus/hydrology-renderer.js','globus/belarus-lake-groups.js','globus/intermittent-water.js','globus/water-focus.js','globus/global-river-routes.js','globus/vector-map.js','globus/world-110m.json','globus/world-50m.json','globus/hydrology-50m.json','globus/relief-nasa-8192.jpg','globus/belarus-relief-9.png','globus/belarus-relief-9.json','globus/belarus-hydrology-10m.json','globus/belarus-canals-osm.json','globus/belarus-rivers-osm.json'];
const inScope=(url)=>url.origin===self.location.origin && url.pathname.startsWith(BASE.pathname);
const absolute=path=>new URL(path,BASE).href;
const workURL=absolute('works/9/3/index.html');
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CORE).then(cache=>cache.addAll(coreFiles.map(absolute))));
  // No skipWaiting: never interrupt a pupil's unfinished work.
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(n=>n.startsWith('geo-core-')&&n!==CORE).map(n=>caches.delete(n)));
    // Preserve pupils' opt-in offline download while upgrading its HTML.
    // Fetch a fresh mobile layout when online; fall back to the old cached
    // HTML rather than making the work disappear if the network drops.
    const priorWorks=['geo-offline-works-v5','geo-offline-works-v4','geo-offline-works-v3','geo-offline-works-v2','geo-offline-works-v1'];
    let previous=null;
    for(const name of priorWorks){
      if(!names.includes(name))continue;
      const old=await caches.open(name);
      previous=await old.match(workURL);
      if(previous)break;
    }
    if(previous){
      let replacement=previous;
      try{
        const fresh=await fetch(workURL,{cache:'reload'});
        if(fresh.ok)replacement=fresh;
      }catch(e){ /* Keep the downloaded work for offline access. */ }
      await (await caches.open(WORKS)).put(workURL,replacement.clone());
    }
    await Promise.all(priorWorks.filter(name=>names.includes(name)).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  // Public Wikimedia city-coat assets are fetched on first use and kept for
  // future offline visits. A failed remote request never blocks the site.
  const assetUrl=new URL(request.url);
  if(request.destination==='image'&&assetUrl.origin==='https://commons.wikimedia.org'&&
     assetUrl.pathname.startsWith('/wiki/Special:FilePath/')){
    event.respondWith((async()=>{
      const cache=await caches.open(CITY_ARMS);
      const stored=await cache.match(request);
      if(stored)return stored;
      try{
        const response=await fetch(request);
        if(response.ok||response.type==='opaque')await cache.put(request,response.clone());
        return response;
      }catch(error){return Response.error()}
    })());
    return;
  }
  if(!inScope(assetUrl))return;
  const uri=new URL(request.url);
  const isWork=uri.pathname===new URL(workURL).pathname || uri.pathname===new URL(absolute('works/9/3/')).pathname;
  if(isWork){
    event.respondWith((async()=>{
      const cache=await caches.open(WORKS);
      const hit=await cache.match(workURL);
      if(hit)return hit;
      try{return await fetch(request)}catch{return (await caches.match(absolute('offline.html'))) || Response.error()}
    })());
    return;
  }
  // The interactive globe and its self-hosted geometry must open without internet.
  // Serve those immutable PWA-core files from the active cache, including query-string
  // variants such as ?grade=9&lang=be, so an installed globe never falls back
  // to the site's generic home page when offline.
  if(uri.pathname.startsWith(new URL(absolute('globus/')).pathname)){
    event.respondWith((async()=>{
      const cached=await caches.match(request,{ignoreSearch:true});
      if(cached)return cached;
      try{return await fetch(request)}catch{return (await caches.match(absolute('offline.html'))) || Response.error()}
    })());
    return;
  }
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CORE);await cache.put(absolute('index.html'),response.clone());}return response;}
      catch{return (await caches.match(absolute('index.html'))) || (await caches.match(absolute('offline.html'))) || Response.error()}
    })());
    return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(request,{ignoreSearch:true});
    if(cached)return cached;
    try{return await fetch(request)}catch{return Response.error()}
  })());
});
self.addEventListener('message',event=>{
  const msg=event.data||{}; const port=event.ports?.[0];
  const reply=data=>port?.postMessage(data);
  if(msg.type==='SKIP_WAITING'){self.skipWaiting();return;}
  event.waitUntil((async()=>{
    if(['CACHE_WORK','REMOVE_WORK','CHECK_WORK'].includes(msg.type)){
      const cache=await caches.open(WORKS);
      try{
        if(msg.type==='CHECK_WORK'){reply({ok:true,downloaded:!!(await cache.match(workURL))});return;}
        if(msg.type==='REMOVE_WORK'){await cache.delete(workURL);reply({ok:true,downloaded:false});return;}
        const response=await fetch(workURL,{cache:'reload'});
        if(!response.ok)throw Error(`HTTP ${response.status}`);
        await cache.put(workURL,response.clone());
        reply({ok:true,downloaded:true});return;
      }catch(err){reply({ok:false,error:String(err)});return;}
    }
    reply({ok:false,error:'Unknown request'});
  })());
});
