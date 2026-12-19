import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';

export async function auditClimateBelts(browser,base,out){
 const ids=['1',...[2,3,4,5,6,7].flatMap(n=>[n+'n',n+'s'])];
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,
   hasTouch:mobile,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
   await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const f of ['climate-belts.json','climate-belts.js','climate-belt-facts.js'])
     assert(await page.evaluate(async p=>Boolean(await caches.match(new URL('globus/'+p,location.href))),f),f);
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/7');
   const globe=page.frameLocator('iframe#geographyGlobe'),panel=globe.locator('#climateBeltsPanel');
   const stage=globe.locator('#stage'),fact=globe.locator('#factPanel');
   await panel.waitFor();assert.equal(await globe.locator('#climateBeltsControls').getAttribute('data-active'),'false');
   await panel.locator('summary').click();
   assert.equal(await panel.locator('button[data-climate-belt]').count(),13);
   assert.equal(await globe.locator('#climateBeltsControls').getAttribute('data-active'),'false');
   assert.equal(await panel.locator('input[type=checkbox]').count(),0);
   assert.equal(await panel.evaluate(el=>el.parentElement.id),'groups');
   await panel.locator('button[data-climate-belt="1"]').click();
   await globe.locator('#stage[data-selected-climate-belt="1"][data-flight="done"]').waitFor();
   const enabled=globe.locator('#climateBeltsControls[data-active="true"]');
   await enabled.waitFor();
   assert.equal(await enabled.locator('button[data-climate-belt]').count(),13);
   for(const id of ids){
    const button=enabled.locator('button[data-climate-belt="'+id+'"]');
    const name=(await button.innerText()).trim();
    if(id!=='1')await button.click(); // The first belt was selected with the initially disabled overview above.
    const selected=globe.locator('#stage[data-selected-climate-belt="'+id+'"][data-flight="done"]');
    await selected.waitFor();
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.equal((await fact.locator('#factName').innerText()).trim(),name);
    assert.equal(await selected.getAttribute('data-marker-label'),name);
    const card=await fact.locator('#factMeta').innerText();
    assert(card.length>100,'Missing climate characteristics');
    assert.match(await fact.locator('#factMeta dd').first().textContent(),/^≈ .*°.* – .*°/);
    const src=await stage.evaluate((el,{id,lang})=>el.ownerDocument.defaultView.GLOBE_CLIMATE_FACTS.get(id,lang).source,{id,lang});
    assert.equal(await fact.locator('#factExtra a').getAttribute('href'),src);
    assert.match(await fact.locator('#factMeta dd').nth(3).textContent(),/[0-9].*(мм|mm)/i);
    if(id==='5s'&&out)await page.screenshot({path:path.join(out,'grade7_climate_'+lang+'_'+width+(offline?'_offline':'')+'.png')});
    const gesture=globe.locator('#gesture');
    // Find a genuinely interior cell not covered by a catalogue pin or HUD.
    // Use known camera focus and an independent projection/cell lookup,
    // not the climate layer's hit handler.
    const point=await gesture.evaluate(async (el,id)=>{
     const doc=el.ownerDocument,win=doc.defaultView;
     const payload=await win.fetch('./climate-belts.json').then(r=>r.json());
     const api=win.GLOBE_CLIMATE_BELTS;
     const rows=payload.rows.map(row=>{
      const result=[];
      for(let i=0;i<row.length;i+=2)
       for(let j=0;j<row[i+1];j++)result.push(row[i]);
      return result;
     });
     const {lat,lon}=api.anchorFor(api.decode(payload),id),r=Math.PI/180;
     const {width,height,left,top}=el.getBoundingClientRect();
     const scale=.445*Math.min(width,height)*Number(doc.querySelector('#stage').dataset.zoom);
     const sin0=Math.sin(lat*r),cos0=Math.cos(lat*r);
     const project=(phi,lambda)=>{
      const d=(lambda-lon)*r,p=phi*r;
      const cos=Math.cos(p),sin=Math.sin(p),z=sin0*sin+cos0*cos*Math.cos(d);
      return [width/2+scale*cos*Math.sin(d),height/2-scale*(cos0*sin-sin0*cos*Math.cos(d)),z];
     };
     const raw=win.GLOBE_CATALOG[7].flatMap(([,rows])=>rows.split(';').map(s=>s.split('|')))
      .map(row=>project(+row[1],+row[2])).filter(p=>p[2]>.02);
     const hit=(phi,lambda)=>{
      const x=Math.floor(((lambda+180)%360+360)%360);
      const y=Math.max(0,Math.min(179,Math.floor(90-phi)));
      const c=rows[y][x];return c===1?'1':String(c)+(phi>=0?'n':'s');
     };
     for(let extent=0;extent<=30;extent+=2)for(let dy=-extent;dy<=extent;dy+=2)for(let dx=-extent;dx<=extent;dx+=2){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==extent)continue;
      const phi=lat+dy,lambda=lon+dx;
      if(Math.abs(phi)>89.5||![[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([p,q])=>
       Math.abs(phi+p)<90&&hit(phi+p,lambda+q)===id))continue;
      const [x,y,z]=project(phi,lambda);
      if(z<.1||x<15||x>width-15||y<15||y>height-15)continue;
      if(raw.some(([px,py])=>Math.hypot(x-px,y-py)<28))continue;
      if(doc.elementFromPoint(left+x,top+y)!==el)continue;
      return {x,y};
     }
     return null;
    },id);
    assert(point,'No visible interior climate cell away from map markers: '+id);
    await stage.evaluate(e=>{
     const v=e.ownerDocument.defaultView;v.__beltFlightStarted=false;
     const watch=new v.MutationObserver(entries=>{
      if(entries.some(r=>r.oldValue==='out')){v.__beltFlightStarted=true;watch.disconnect();}
     });watch.observe(e,{attributes:true,attributeOldValue:true,attributeFilter:['data-flight']});
    });
    if(mobile)await gesture.tap({position:point});
    else await gesture.click({position:point});
    await stage.evaluate(e=>new Promise((resolve,reject)=>{
     const v=e.ownerDocument.defaultView,start=v.performance.now();
     const tick=()=>v.__beltFlightStarted?resolve():v.performance.now()-start>8000?reject(Error('Climate tap did not start a fresh focus')):v.requestAnimationFrame(tick);
     tick();
    }));
    await selected.waitFor();
    assert.equal((await fact.locator('#factName').innerText()).trim(),name);
    assert.equal(await fact.locator('#factMeta').innerText(),card);
    console.log('CLIMATE_BELT_SELECTION_OK',id,lang,width,offline?'offline':'online');
   }
   await fact.locator('#factClose').click();
   await globe.locator('#stage[data-selected-climate-belt=""]').waitFor();
   assert(!await fact.isVisible());
   assert.equal(await globe.locator('#climateBeltsControls').getAttribute('data-active'),'false');
   // In the embedded UI the parent route controls the grade; the iframe's
   // own grade buttons are intentionally hidden.
   await page.goto(base+'/#nomenclature/10');
   await globe.locator('#gradeButtons [data-grade="10"][aria-pressed="true"]').waitFor({state:'attached'});
   const political={ru:'Политический глобус',be:'Палітычны глобус',en:'Political globe'}[lang];
   await globe.locator('#mapMode').filter({hasText:political}).waitFor();
   assert(!await panel.isVisible(),'Hide climate controls on the political globe');
   assert.equal(await globe.locator('#climateBeltsToggle').count(),0,'Do not mount the climate switch for grade 10');
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
}
