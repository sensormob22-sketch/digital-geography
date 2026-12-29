import assert from 'node:assert/strict';
import {join} from 'node:path';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import '../public/globus/graticule.js';
const g=globalThis.GLOBE_GRATICULE;
const evidence=new Set(['parallel-0','meridian-0','meridian-180','north-tropic','north-pole','south-pole','date-line']);
const headings={ru:'Точки и линии градусной сети',be:'Пункты і лініі градуснай сеткі',en:'Graticule points and lines'};
const basemap={ru:'Физический глобус',be:'Фізічны глобус',en:'Physical globe'};
export async function auditGraticule(browser,base,out){
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:base});
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/graticule.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/6');
   const frame=page.frameLocator('#geographyGlobe'), gesture=frame.locator('#gesture');
   const stage=frame.locator('#stage'),panel=frame.locator('#graticulePanel');
   const mapLabel=frame.locator('#graticuleMapLabel'),select=id=>panel.locator('[data-graticule-id="'+id+'"]');
   const hit=async(el,options)=>mobile?el.tap(options):el.click(options);
   const idle=state=>frame.locator('#stage[data-graticule-visible="'+state+'"][data-selected-graticule=""]').waitFor();
   const active=id=>frame.locator('#stage[data-flight="done"][data-graticule-visible="true"][data-selected-graticule="'+id+'"][data-marker-label]:not([data-marker-label=""])').waitFor();
   await idle(false);
   assert.equal(await frame.locator('#mapMode').textContent(),basemap[lang]);
   assert.equal(await panel.locator(':scope > summary').textContent(),headings[lang]);
   await hit(panel.locator(':scope > summary'));
   assert.equal(await panel.locator('input,details,.map-legend').count(),0);
   assert.equal(await frame.locator('#grade6MapModeToggle').count(),0);
   assert.equal(await frame.locator('#globeSidebar > :last-child').getAttribute('id'),'legendPanel');
   assert.equal(await frame.locator('#groups #graticulePanel').count(),1,'Degree grid belongs inside the object list');
   assert.deepEqual(await panel.locator('#graticuleGroups > li > button.place strong').allTextContents(),g.entries.map(e=>g.label(e,lang)));
   assert.deepEqual(await panel.locator('#graticuleGroups > li > button.place small').allTextContents(),g.entries.map(e=>g.type(e,lang)));
   await idle(false);
   await select('parallel-0').focus();await select('parallel-0').press('Enter');await active('parallel-0');
   let n=0;
   for(const entry of g.entries){
    await hit(select(entry.id));await active(entry.id);
    assert.equal(await select(entry.id).getAttribute('aria-pressed'),'true');
    assert.equal(await panel.locator('button[aria-pressed=true]').count(),1);
    assert.equal(await frame.locator('#selectedCoords,#selectedKind').count(),0,'Type and anchor coordinates belong to fact card');
    assert.equal(await frame.locator('#factMeta dd').textContent(),g.coordinates(entry,lang));
    assert.equal(await frame.locator('#factKind').textContent(),g.type(entry,lang));
    assert.equal(await stage.getAttribute('data-base-grid-visible'),'true');
    assert(+await stage.getAttribute('data-base-grid-lines')>=2);
    assert.equal(await mapLabel.textContent(),g.mapLabel(entry,lang));
    const drawn=await stage.evaluate((el,check)=>{
     const doc=el.ownerDocument, w=doc.defaultView;
     const a=el.getBoundingClientRect(),lbl=doc.querySelector('#graticuleMapLabel'),b=lbl.getBoundingClientRect(),hud=doc.querySelector('#selected'),c=hud.getBoundingClientRect();
     const fit=b.left>=a.left+5&&b.right<=a.right-5&&b.top>=a.top+5&&b.bottom<=a.bottom-5;
     const hint=doc.querySelector('#hint'),h=hint.getBoundingClientRect();
     const upper=doc.querySelector('.globe-hud'),u=upper.getBoundingClientRect();
     const mobileLayout=w.matchMedia('(max-width:970px)').matches;
     const mode=doc.querySelector('#mapMode').getBoundingClientRect();
     const cardPlaced=mobileLayout?Math.abs(a.bottom-c.bottom-(w.matchMedia('(max-width:570px)').matches?8:12))<=1&&c.top>mode.bottom:c.top>=h.bottom&&c.top-h.bottom<=9;
     const hudVisible=u.top>=a.top&&u.top<a.top+20&&c.left<a.left+22&&
      (mobileLayout?h.height===0&&w.getComputedStyle(hint).display==='none':h.height>0&&w.getComputedStyle(hint).visibility==='visible')&&cardPlaced&&
      c.bottom<=a.bottom&&+w.getComputedStyle(upper).zIndex>+w.getComputedStyle(lbl).zIndex;
     const overlap=b.left<c.right&&c.left<b.right&&b.top<c.bottom&&c.top<b.bottom;
     const canvas=doc.querySelector('#points'), data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
     let gold=0,minX=canvas.width,minY=canvas.height,maxX=0,maxY=0;
     for(let i=0;i<data.length;i+=4){
      if(data[i]<240||data[i+1]<190||data[i+1]>223||data[i+2]<43||data[i+2]>65||data[i+3]<215)continue;
      gold++;
      const x=(i/4)%canvas.width,y=Math.floor(i/4/canvas.width);
      minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
     }
     return {fit,hudVisible,overlap,gold,zoom:+el.dataset.zoom,point:check,
      margin:Math.min(minX,minY,canvas.width-1-maxX,canvas.height-1-maxY),
      centreError:Math.hypot((minX+maxX-canvas.width)/2,(minY+maxY-canvas.height)/2)};
    },entry.kind===2);
    assert(drawn.fit&&drawn.hudVisible&&!drawn.overlap,'Label or upper HUD: '+entry.id+' '+JSON.stringify(drawn));
    assert(drawn.gold>(drawn.point?22:220),'Highlight not drawn: '+entry.id+' '+JSON.stringify(drawn));
    assert(drawn.margin>=6,'Clipped painted highlight: '+entry.id+' '+JSON.stringify(drawn));
    if(drawn.point)assert(drawn.zoom>=1.6&&drawn.centreError<3,'Point was not magnified and centered: '+entry.id);
    if(evidence.has(entry.id)){
     await gesture.scrollIntoViewIfNeeded();
     await stage.screenshot({path:join(out,'graticule-'+lang+'-'+width+'-'+Number(offline)+'-'+entry.id+'.png')});
    }
    n++;
   }
   await hit(select('north-pole'));await active('north-pole');
   const poleTop=await mapLabel.evaluate(el=>el.style.top);
   await gesture.press('ArrowUp');
   await stage.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal(await mapLabel.evaluate(el=>el.style.top),poleTop,'Outward rotation moved camera away from a focused pole');
   await hit(select('parallel-0'));await active('parallel-0');
   await hit(frame.locator('#factClose'));await idle(false);assert(!await mapLabel.isVisible());
   await hit(select('date-line'));await active('date-line');
   await hit(frame.locator('#reset'));await idle(false);assert(!await mapLabel.isVisible());
   assert.equal(await panel.getAttribute('open'),null,'Reset folds the graticule list');
   await hit(panel.locator(':scope > summary'));
   await hit(select('parallel-0'));await active('parallel-0');
   await gesture.scrollIntoViewIfNeeded();
   const linePoint=await gesture.evaluate(el=>({x:el.clientWidth/2+el.clientWidth*.106,y:el.clientHeight/2}));
   const full=frame.locator('#fullscreen');
   await hit(full);
   await frame.locator('#fullscreen[aria-pressed=true]').waitFor();await active('parallel-0');
   await hit(full);
   await frame.locator('#fullscreen[aria-pressed=false]').waitFor();await active('parallel-0');
   let zoom=Number(await stage.getAttribute('data-zoom'));
   await hit(frame.locator('#minus'));
   await stage.evaluate((el,zoom)=>new Promise((resolve,reject)=>{
    const start=performance.now();const tick=()=>Number(el.dataset.zoom)<zoom?resolve():performance.now()-start>2000?reject(new Error('Minus did not zoom out')):requestAnimationFrame(tick);tick();
   }),zoom);
   zoom=Number(await stage.getAttribute('data-zoom'));
   if(!mobile){
    await gesture.hover({position:linePoint});await page.mouse.wheel(0,-100);
   }else await hit(frame.locator('#plus'));
   assert(Number(await stage.getAttribute('data-zoom'))>zoom||await stage.evaluate((el,zoom)=>new Promise((resolve,reject)=>{
    const start=performance.now();const tick=()=>Number(el.dataset.zoom)>zoom?resolve(true):performance.now()-start>2000?reject(new Error('Zoom did not increase')):requestAnimationFrame(tick);tick();
   }),zoom));
   await gesture.scrollIntoViewIfNeeded();
   const b=await gesture.boundingBox();
   const x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
   const projected=await mapLabel.evaluate(el=>el.style.top);
   if(mobile){
    const cdp=await context.newCDPSession(page);
    const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    try{
     await touch('touchStart',[{x,y}]);await touch('touchMove',[{x:x-60,y:y+35}]);await touch('touchEnd',[]);
    }finally{await cdp.detach();}
   }else{
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-60,y+35,{steps:5});await page.mouse.up();
   }
   await mapLabel.evaluate((el,top)=>new Promise((resolve,reject)=>{
    const start=performance.now();const tick=()=>el.style.top!==top?resolve():performance.now()-start>2000?reject(new Error('Manual drag did not rotate globe')):requestAnimationFrame(tick);tick();
   }),projected);
   await frame.locator('#reset').press('Enter');await idle(false);assert(!await mapLabel.isVisible());
   for(const grade of [7,8,9,10,11,6]){
    await page.goto(base+'/#nomenclature/'+grade);
    if(grade===6){await idle(false);await panel.waitFor();}else await panel.waitFor({state:'hidden'});
   }
   assert.deepEqual(errors,[]);
   console.log('GRATICULE_BROWSER',lang,width,offline?'offline':'online',n,'objects; keyboard/touch; date line; reset; grades 6–11');
  }finally{await context.close();}
 }
}
