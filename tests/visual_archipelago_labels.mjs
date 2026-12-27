/* Browser regression for the selected archipelago's island callouts. */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const inventory = [
 ['Гавайские острова',3],['Новая Зеландия',3],['Большие Зондские острова',3],
 ['Японские острова',3],['Канадский Арктический архипелаг',3]
];
const overlap=(a,b)=>a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]&&a[2]<b[2]+b[4]&&a[2]+a[4]>b[2];

export async function auditArchipelagoLabels(browser,base,{language=null,pacificOnly=false}={}){
 const cases=[['ru',1365],['en',390],['be',390]];
 assert(!language||cases.some(([lang])=>lang===language),'Unknown archipelago test variant');
 for(const [lang,width] of cases.filter(([lang])=>!language||language===lang)){
  const mobile=width===390,offline=lang==='en';
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let releaseZones;
  try{
   if(lang==='ru'){
    const gate=new Promise(resolve=>{releaseZones=resolve});
    await context.route('**/natural-zones.json',async route=>{await gate;await route.continue();});
   }
   await page.addInitScript(locale=>{
    localStorage.setItem('geo_site_lang',locale);
    const {clearRect,fillText}=CanvasRenderingContext2D.prototype;
    window.pointLabelPaint=[];
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
     if(this.canvas.id==='labelLayer')window.pointLabelPaint=[];
     return clearRect.apply(this,args);
    };
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,maxWidth){
     if(this.canvas.id==='labelLayer')window.pointLabelPaint.push({text,x,y,w:Math.min(this.measureText(text).width,maxWidth??Infinity)});
     return fillText.apply(this,arguments);
    };
   },lang);
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const file of ['archipelago-islands.js','archipelago-labels.js']){
     assert(await page.evaluate(async path=>!!await caches.match(new URL('globus/'+path,location.href)),file));
    }
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/7');
   const frameFor=grade=>page.frameLocator('iframe#geographyGlobe[src*="grade='+grade+'"]');
   let globe=frameFor(7),stage=globe.locator('#stage');
   await globe.locator('#stage[data-archipelago-labels="[]"]').waitFor();
   assert(await globe.locator('#archipelagoIslandNames').evaluate(el=>el.hidden));
   async function pick(rawName,type=null){
    const text=await stage.evaluate((el,n)=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(n,el.ownerDocument.documentElement.lang),rawName);
    await globe.locator('#search').fill(text);
    let list=globe.locator('#groups button.place').filter({has:globe.getByText(text,{exact:true})});
    if(type==='country')list=list.filter({has:globe.getByText(({ru:'Государство',be:'Дзяржава',en:'Country'})[lang],{exact:true})});
    const row=list.first(),group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    if(releaseZones){
     await row.scrollIntoViewIfNeeded();
     const box=await row.boundingBox();assert(box);
     await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
     releaseZones();releaseZones=null;
     await globe.locator('#stage[data-natural-zones-status="ready"]').waitFor();
     await page.mouse.up();
     assert.equal(await globe.locator('#factName').textContent(),text,'Late natural-zone data must not lose the actual pointer click');
     assert.equal(await globe.locator('#groups button[data-obj^="natural-zone-"]').count(),11,'The full natural-zone group must still appear after selection clears the filter');
    }else await row.click();
    await globe.locator('#stage[data-flight="done"]').waitFor({timeout:30000});
    assert.equal(await globe.locator('#factName').textContent(),text);
    await stage.evaluate(el=>new Promise(resolve=>el.ownerDocument.defaultView.requestAnimationFrame(resolve)));
   }
   let total=0;
   for(const [name,count] of pacificOnly?inventory.slice(0,2):lang==='be'?inventory.slice(-1):inventory){
    await pick(name);
    const {records,paint,rect,ui,data,screenReader}=await stage.evaluate((el,name)=>{
     const win=el.ownerDocument.defaultView,root=el.getBoundingClientRect();
     const ui=[el.querySelector('.zoom'),el.querySelector('.caption'),el.querySelector('#mapMode'),el.querySelector('#selected'),el.querySelector('#hint')].filter(e=>e&&!e.hidden).map(x=>{
      const b=x.getBoundingClientRect();return ['ui',b.left-root.left,b.top-root.top,b.width,b.height];
     });
     return {records:JSON.parse(el.dataset.archipelagoLabels),paint:win.pointLabelPaint,
      rect:{w:root.width,h:root.height},ui,data:win.GLOBE_ARCHIPELAGO_ISLANDS[name][0]?
       win.GLOBE_ARCHIPELAGO_ISLANDS[name].slice().sort((a,b)=>(b.areaKm2||0)-(a.areaKm2||0)).slice(0,3).map(i=>i[el.ownerDocument.documentElement.lang]):[],
      screenReader:Array.from(el.querySelectorAll('#archipelagoIslandNames li'),x=>x.textContent)};
    },name);
    assert.equal(records.length,count,`${lang}/${width}: ${name} must paint all ${count} islands`);
    assert.deepEqual(records.map(x=>x[0]).sort(),data.sort());
    assert.deepEqual(screenReader,records.map(x=>x[0]));
    const stacking=await stage.evaluate(el=>{
     const win=el.ownerDocument.defaultView,selected=el.querySelector('#selected');
     const style=win.getComputedStyle(selected),z=Number(style.zIndex);
     const allowed=Array.from(el.querySelectorAll('canvas,.gesture,.zoom,.caption,#mapMode,#hint,#status,#transsibCredit'));
     return {z,otherZ:Math.max(...allowed.map(e=>Number(win.getComputedStyle(e).zIndex)||0)),pointer:style.pointerEvents};
    });
    assert(stacking.z>stacking.otherZ&&stacking.pointer==='none','The object title must sit over the in-globe stack without blocking gestures');
    for(const [i,b] of records.entries()){
     const [text,x,y,w,h,anchorX,anchorY]=b;
     assert(x>=0&&y>=0&&x+w<=rect.w&&y+h<=rect.h&&anchorX>=0&&anchorY>=0&&anchorX<=rect.w&&anchorY<=rect.h);
     assert(!ui.some(r=>overlap(b,r))&&!records.slice(i+1).some(r=>overlap(b,r)),'Island label must not overlap any other label or UI control: '+text);
     const lines=paint.filter(r=>r.x>=x&&r.y>=y&&r.x+r.w<=x+w+.01&&r.y<=y+h);
     assert.equal(lines.map(p=>p.text).join(' '),text,'Actual Canvas text must match '+text);
    }
    total+=count;
    if(name==='Гавайские острова'&&lang==='ru'){
     const gesture=globe.locator('#gesture');await gesture.focus();
     for(let step=0;step<24;step++)await gesture.press('ArrowLeft');
     await globe.locator('#stage[data-archipelago-labels="[]"]').waitFor();
    }
   }
   await globe.locator('#factClose').click();
   await globe.locator('#stage[data-archipelago-labels="[]"]').waitFor();
   assert(await globe.locator('#archipelagoIslandNames').evaluate(el=>el.hidden));
   if(lang==='ru'){
    await pick('Охотское море');
    await globe.locator('#stage[data-archipelago-labels="[]"]').waitFor();
    await page.goto(base+'/#nomenclature/8');
    // Reacting to the iframe's src alone can still evaluate against the old
    // document or a new document whose translation script has not run yet.
    await page.waitForFunction(()=>{
     const frame=document.querySelector('iframe#geographyGlobe');
     const doc=frame?.contentDocument;
     return !!doc && new URL(doc.URL).searchParams.get('grade')==='8'
      && typeof frame.contentWindow.GLOBE_TRANSLATIONS?.name==='function'
      && !!doc.getElementById('search');
    });
    globe=frameFor(8);stage=globe.locator('#stage');
    await pick('Новая Зеландия','country');
    await globe.locator('#stage[data-archipelago-labels="[]"]').waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('ARCHIPELAGO_LABELS_OK',lang,width,offline?'offline':'online',total);
  }finally{releaseZones?.();await context.close();}
 }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const base=process.argv[2];assert(base,'A local build URL is required');
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 try{await auditArchipelagoLabels(browser,base,{language:process.env.ARCHIPELAGO_TEST_LANG,pacificOnly:process.env.ARCHIPELAGO_PACIFIC_ONLY==='1'});}finally{await browser.close();}
}
