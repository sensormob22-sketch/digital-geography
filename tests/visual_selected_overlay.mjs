import assert from 'node:assert/strict';
import sharp from 'sharp';

const examples=[
 [6,'Гималаи'],
 [7,'Килиманджаро'],
 [8,'Индия','in'],
 [9,'Минск'],
 [10,'Лесото','ls'],
 [11,'Черногория','me']
];

export async function auditSelectedOverlay(browser,base){
 for(const [width,lang] of [[1365,'ru'],[393,'be']]){
  const mobile=width<500;
  const context=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'});
  await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  try{
   if(mobile){
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('globus/index.html',location.href)))));
    await context.setOffline(true);
   }
   const frame=page.frameLocator('iframe#geographyGlobe');
   async function audit(title){
    const block=frame.locator('#selected');
    await block.waitFor({state:'visible'});
    assert.equal(await block.locator('#selectedName').textContent(),title);
    const snapshot=await block.evaluate(el=>{
     const stage=el.parentElement,view=el.ownerDocument.defaultView,style=view.getComputedStyle(el);
     const s=stage.getBoundingClientRect(),r=el.getBoundingClientRect();
     const others=[...stage.querySelectorAll('*')].filter(n=>n!==el&&!el.contains(n));
     const layers=others.map(n=>[n.id||String(n.className)||n.nodeName,Number(view.getComputedStyle(n).zIndex)||0]);
     return {parent:stage.id,z:Number(style.zIndex),position:style.position,pointer:style.pointerEvents,
      left:r.left-s.left,bottom:s.bottom-r.bottom,stageWidth:s.width,blockWidth:r.width,
      cssLeft:parseFloat(style.left),cssBottom:parseFloat(style.bottom),layers};
    });
    const check=JSON.stringify(snapshot);
    assert.equal(snapshot.parent,'stage',check);
    assert.equal(snapshot.position,'absolute',check);
    assert.equal(snapshot.pointer,'none',check);
    assert(snapshot.z>Math.max(...snapshot.layers.map(layer=>layer[1])),check);
    for(const id of ['canvas','points','focusLayer','countryMapFlag','zoom','plus','gesture'])assert(snapshot.layers.some(([layer])=>layer===id),id);
    assert.equal(snapshot.cssLeft,mobile?9:16,check);
    assert.equal(snapshot.cssBottom,mobile?9:16,check);
    assert(Math.abs(snapshot.left-snapshot.cssLeft)<1.1&&Math.abs(snapshot.bottom-snapshot.cssBottom)<1.1&&snapshot.blockWidth<snapshot.stageWidth,check);
    return snapshot;
   }
   async function auditOverlapPixel(){
    const block=frame.locator('#selected'),stage=frame.locator('#stage');
    await stage.scrollIntoViewIfNeeded();
    const z=await block.evaluate(el=>{
     const doc=el.ownerDocument,win=doc.defaultView,stage=el.parentElement;
     const r=el.getBoundingClientRect(),sr=stage.getBoundingClientRect();
     const probe=doc.createElement('button');
     probe.id='selected-overlay-pixel-probe';
     const level=Number(win.getComputedStyle(el).zIndex)-1;
     Object.assign(probe.style,{position:'absolute',left:(r.right-sr.left-34)+'px',top:(r.top-sr.top+9)+'px',
      zIndex:String(level),width:'8px',height:'8px',padding:'0',border:'0',background:'rgb(255,0,255)',pointerEvents:'auto'});
     stage.append(probe);
     const hit=doc.elementFromPoint(r.right-30,r.top+13);
     if(hit!==probe)throw Error('Selected title blocked the underlying interaction');
     return level;
    });
    const probe=frame.locator('#selected-overlay-pixel-probe');
    const mean=async()=>{
     const bytes=await probe.screenshot({animations:'disabled'});
     const sample=await sharp(bytes).removeAlpha().stats();
     return sample.channels.slice(0,3).map(x=>Math.round(x.mean));
    };
    try{
     const shown=await mean();
     await block.evaluate(el=>{el.style.visibility='hidden';});
     const hidden=await mean();
     assert(hidden[0]>245&&hidden[1]<10&&hidden[2]>245,'Lower layer must actually paint magenta: '+hidden);
     assert(shown[0]<hidden[0]-100&&shown[2]<hidden[2]-70,'Title must visibly paint above the competing layer: '+shown+' vs '+hidden);
     console.log('SELECTED_OVERLAY_PIXEL_OK',width,z,shown,hidden);
    }finally{
     await block.evaluate(el=>el.style.removeProperty('visibility'));
     await probe.evaluate(el=>el.remove());
    }
   }
   for(const [grade,rawName,flag] of examples){
    await page.goto(base+'/#nomenclature/'+grade,{waitUntil:'domcontentloaded'});
    await page.locator('iframe#geographyGlobe[src*="grade='+grade+'"]').waitFor({state:'attached'});
    await frame.locator('html[data-geodata="50m"]').waitFor({state:'attached',timeout:45000});
    assert.equal(await frame.locator('html').getAttribute('lang'),lang);
    assert(await frame.locator('#selected').isHidden(),'No title overlay before selecting an object');
    const title=await frame.locator('html').evaluate((el,n)=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(n,el.lang),rawName);
    if(grade===8)await frame.locator('#grade8Filter').selectOption('country');
    await frame.locator('#search').fill(title);
    const button=frame.locator('button.place').filter({has:frame.getByText(title,{exact:true})}).first();
    const group=button.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await button.click();
    await frame.locator('#stage').scrollIntoViewIfNeeded();
    if(flag){
     const visibleFlag=frame.locator('#countryMapFlag[data-iso="'+flag+'"]:not([hidden]) img');
     await visibleFlag.evaluate(img=>img.decode(),null,{timeout:35000});
    }
    const position=await audit(title);
    if(grade===8){
     await auditOverlapPixel();
     const fullscreen=frame.locator('#fullscreen');
     await fullscreen.click();
     await frame.locator('#fullscreen[aria-pressed="true"]').waitFor({state:'attached'});
     await audit(title);
     await auditOverlapPixel();
     const mode=await frame.locator('html').evaluate(el=>el.ownerDocument.fullscreenElement?'native':'layout fallback');
     assert.equal(mode,'native','Playwright should exercise the browser fullscreen, not only CSS');
     await fullscreen.click();
     await frame.locator('#fullscreen[aria-pressed="false"]').waitFor({state:'attached'});
     await audit(title);
     console.log('SELECTED_OVERLAY_FULLSCREEN_OK',width,mode);
    }
    console.log('SELECTED_OVERLAY_OK',grade,lang,width,mobile?'offline':'online',title,position.z);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 }
}
