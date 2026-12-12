import assert from 'node:assert/strict';

export async function auditVolcanoMarkers(browser,base){
 for(const [width,grade,rawName] of [[1365,6,'Везувий'],[1365,6,'Килиманджаро'],[390,7,'Килиманджаро'],[390,8,'Килиманджаро']]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(()=>{
   localStorage.setItem('geo_site_lang','ru');
   const original=CanvasRenderingContext2D.prototype.drawImage;
   window.volcanoDrawSizes=new Set();
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(image instanceof HTMLImageElement&&image.src.endsWith('/volcano-marker.png')&&this.canvas.id==='points')
     window.volcanoDrawSizes.add(args.slice(-2).join('×'));
    return original.call(this,image,...args);
   };
  });
  const page=await context.newPage();
  try{
   if(width===390){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/volcano-marker.png',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/'+grade);
   const globe=page.frameLocator('iframe#geographyGlobe');
   const stage=globe.locator('#stage');
   await stage.waitFor();
   const search=globe.locator('#search');
   await search.fill(rawName);
   const entry=globe.locator('button.place').filter({has:globe.getByText(rawName,{exact:true})});
   const group=entry.locator('xpath=ancestor::details').first();
   if(await group.getAttribute('open')===null)await group.locator('summary').click();
   await entry.click();
   await globe.locator('#stage[data-flight="done"]').waitFor({timeout:20000});
   assert.equal(await globe.locator('#factName').textContent(),rawName);
   if(rawName==='Килиманджаро')assert.equal(await entry.locator('small').textContent(),'Горная вершина');
   const results=async()=>await stage.evaluate(el=>({
    icons:Number(el.dataset.volcanoMarkers),sizes:[...el.ownerDocument.defaultView.volcanoDrawSizes],
    zoom:Number(el.dataset.zoom)
   }));
   const first=await results();
   assert(first.icons>=1);
   assert.deepEqual(first.sizes,['24×24']);
   await globe.locator('#plus').click();
   const second=await results();
   assert(second.zoom>first.zoom,'The camera must actually zoom');
   assert(second.icons>=1);
   assert.deepEqual(second.sizes,['24×24']);
   if(grade===6){
    await search.fill('Тихоокеанское вулканическое');
    await globe.locator('#stage[data-volcano-markers="0"]').waitFor();
   }
   console.log('VOLCANO_MARKER_OK',grade,width,width===390?'offline':'online');
  }finally{await context.close();}
 }
}
