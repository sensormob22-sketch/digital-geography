import assert from 'node:assert/strict';
import path from 'node:path';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';

const localeCopy={
 ru:['Природные зоны мира','Влажные экваториальные леса','Физический глобус'],
 be:['Прыродныя зоны свету','Вільготныя экватарыяльныя лясы','Фізічны глобус'],
 en:['Natural zones of the world','Equatorial rainforests','Physical globe']
};
export async function auditNaturalZones(browser,base,out){
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const [heading,rainforest,basemap]=localeCopy[lang],mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  let releaseZones;
  try{
   if(lang==='ru'&&!mobile&&!offline){
    const gate=new Promise(resolve=>{releaseZones=resolve});
    await context.route('**/natural-zones.json',async route=>{await gate;await route.continue();});
   }
   const page=await context.newPage(),error=[];
   page.on('pageerror',e=>error.push(e.message));
   await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const file of ['natural-zones.json','natural-zones.js'])assert(await page.evaluate(async file=>!!await caches.match(new URL('globus/'+file,location.href)),file));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/7');
   const frame=page.frameLocator('#geographyGlobe'),stage=frame.locator('#stage'),gesture=frame.locator('#gesture');
   if(releaseZones){
    const search=frame.locator('#search');await search.fill(rainforest);
    assert.equal(await frame.locator('#groups button[data-obj]').count(),0,'The zone has not arrived yet');
    releaseZones();releaseZones=null;
    await frame.locator('#groups button[data-obj="natural-zone-1"]').waitFor();
    assert.equal(await frame.locator('#groups button[data-obj]').count(),1,'Late data must replace the empty search result');
    await search.fill('');
   }
   await frame.locator('#stage[data-natural-zones-status="ready"]').waitFor();
   const idle=()=>frame.locator('#stage[data-natural-zone-visible="false"][data-selected-natural-zone=""][data-tectonic-features="0"]').waitFor();
   await idle();
   assert.equal(await frame.locator('#mapMode').textContent(),basemap);
   const group=frame.locator('#groups details').filter({has:frame.getByText(heading,{exact:true})});
   await group.locator('summary').click();
   await idle();
   assert.equal(await group.locator('button[data-obj^="natural-zone-"]').count(),11);
   const source=await stage.evaluate(async el=>await el.ownerDocument.defaultView.fetch('./natural-zones.json').then(r=>r.json()));
   for(let id=1;id<=11;id++){
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await group.locator('[data-obj="natural-zone-'+id+'"]').click();
    const active=frame.locator('#stage[data-flight="done"][data-natural-zone-visible="true"][data-tectonic-features="0"][data-selected-natural-zone="'+id+'"]');
    await active.waitFor();
    assert.equal(await frame.locator('#mapMode').textContent(),basemap);
    assert.deepEqual(await frame.locator('#factMeta dd').allTextContents(),Object.entries(source.cards[id].text[lang]).filter(([k])=>k!=='name').map(([,v])=>v));
    assert.equal(await frame.locator('#selectedCoords,#selectedKind').count(),0);
    const name=source.cards[id].text[lang].name;
    assert.equal(await frame.locator('#factName').textContent(),name);
    assert.equal(await stage.getAttribute('data-marker-label'),name);
    const mapLabels=JSON.parse(await stage.getAttribute('data-natural-zone-labels'));
    assert(mapLabels.length>0&&mapLabels.every(label=>label===name),'Missing or unrelated natural-zone outline label '+id);
    if(mobile&&lang==='be'&&id===4)assert.equal(mapLabels.length,2,'Both sizeable Mediterranean-zone components need captions on a Belarusian phone');
    await gesture.scrollIntoViewIfNeeded();
    const point=await gesture.evaluate((el,{id,source})=>{
     const doc=el.ownerDocument,w=doc.defaultView;
     const {width,height,left,top}=el.getBoundingClientRect();
     const [phi0,lam0]=source.anchors[id],r=Math.PI/180;
     const scale=.445*Math.min(width,height)*Number(doc.querySelector('#stage').dataset.zoom);
     const sin0=Math.sin(phi0*r),cos0=Math.cos(phi0*r);
     const pins=w.GLOBE_CATALOG[7].flatMap(([,s])=>s.split(';').map(e=>e.split('|')));
     const raw=pins.map(row=>{
      const phi=+row[1]*r,d=(+row[2]-lam0)*r;
      const c=Math.cos(phi),s=Math.sin(phi),vis=sin0*s+cos0*c*Math.cos(d);
      return [width/2+scale*c*Math.sin(d),height/2-scale*(cos0*s-sin0*c*Math.cos(d)),vis];
     }).filter(p=>p[2]>.02);
     const hud=[...doc.querySelectorAll('#stage .caption,#stage .zoom,#stage #mapMode,#stage #selected')].map(e=>e.getBoundingClientRect());
     const code=(lat,lon)=>{
      let x=Math.floor((((lon+180)%360+360)%360)*4);
      const row=source.rows[Math.max(0,Math.min(719,Math.floor((90-lat)*4)))];
      for(let j=0;j<row.length;j+=2){if(x<row[j+1])return row[j];x-=row[j+1];}
      return 0;
     };
     for(let extent=0;extent<=Math.min(width,height)*.47;extent+=4){
      const moves=[];
      for(let d=-extent;d<=extent;d+=4)moves.push([-extent,d],[extent,d],[d,-extent],[d,extent]);
      for(const [dx,dy] of moves){
       const x=width/2+dx,y=height/2+dy;
       if(x<12||x>width-12||y<12||y>height-12||raw.some(([px,py])=>Math.hypot(x-px,y-py)<23))continue;
       if(hud.some(v=>left+x>v.left&&left+x<v.right&&top+y>v.top&&top+y<v.bottom))continue;
       if(doc.elementFromPoint(left+x,top+y)!==el)continue;
       const inside=(px,py)=>{
        const nx=px/scale,ny=-py/scale,z=Math.sqrt(1-nx*nx-ny*ny);
        if(!Number.isFinite(z))return false;
        const lat=Math.asin(z*sin0+ny*cos0)/r,lon=lam0+Math.atan2(nx,z*cos0-ny*sin0)/r;
        return code(lat,lon)===id;
       };
       if([[0,0],[0,-1],[0,1],[-1,0],[1,0]].every(([px,py])=>inside(dx+px,dy+py)))return {x,y};
      }
     }
     return null;
    },{id,source:{anchors:source.anchors,rows:source.rows}});
    assert(point,'No visible natural zone sample away from pins: '+id);
    await stage.evaluate(el=>{
     el.dataset.testRefocused='false';
     const obs=new MutationObserver(()=>{
      if(el.getAttribute('data-flight')!=='done'){obs.disconnect();el.dataset.testRefocused='true';}
     });
     obs.observe(el,{attributes:true,attributeFilter:['data-flight']});
     el.ownerDocument.defaultView.setTimeout(()=>obs.disconnect(),7000);
    });
    if(mobile)await gesture.tap({position:point});else await gesture.click({position:point});
    await frame.locator('#stage[data-test-refocused="true"]').waitFor({timeout:7000}).catch(error=>{
     throw new Error('Click/tap did not refocus zone '+id+' at '+JSON.stringify(point),{cause:error});
    });
    await active.waitFor();
    assert.equal(await frame.locator('#factName').textContent(),name);
    if(id===1){
     assert.equal(name,rainforest);
     if(out)await page.locator('#geographyGlobe').screenshot({path:path.join(out,'grade7_natural_zone_'+lang+'_'+width+(offline?'_offline':'')+'.png')});
     await frame.locator('#factClose').click();
     await idle();
    }else if(id===11){
     await frame.locator('#reset').click();
     await idle();
     await frame.locator('#factPanel[hidden]').waitFor({state:'attached'});
    }
    console.log('GRADE7_NATURAL_ZONE_SELECTION_OK',id,lang,width,offline?'offline':'online');
   }
   assert.deepEqual(error,[]);
   console.log('GRADE7_NATURAL_ZONES_OK',lang,width,offline?'offline':'online');
  }finally{releaseZones?.();await context.close();}
 }
}
