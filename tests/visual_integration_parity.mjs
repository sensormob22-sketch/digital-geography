/** Check actual member colors, names, legend indices and the selected title on both globe renderers. */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { localizedGlobe,globeBrowserMatrix } from './globe_browser_matrix.mjs';
import { twoBuildServer } from './pwa_upgrade_support.mjs';

const names={ru:'Международные интеграционные объединения',be:'Міжнародныя інтэграцыйныя аб’яднанні',en:'International integration groupings'};
const keys=['eu','usmca','mercosur','asean'];
const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;

export async function auditIntegrationParity(browser,base){
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width<600;
  // A phone can remain on the supported Canvas 2D path even when WebGL works on desktop.
  // Run both to prevent renderer-specific palette regressions.
  for(const canvas2d of mobile?[false,true]:[false]){
   const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,locale:lang});
   try{
    await context.addInitScript(({lang,canvas2d})=>{
     localStorage.setItem('geo_site_lang',lang);
     if(canvas2d){
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
       return /webgl/i.test(type)?null:get.call(this,type,...args);
      };
     }
     const fillText=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect;
     window.integrationTextPaint=[];
     CanvasRenderingContext2D.prototype.clearRect=function(...args){
      if(this.canvas.id==='labelLayer')window.integrationTextPaint=[];
      return clear.apply(this,args);
     };
     CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
      if(this.canvas.id==='labelLayer'){
       const metrics=this.measureText(text);
       const width=Math.min(metrics.width,args[0]??Infinity),left=x-(this.textAlign==='center'?width/2:0);
       window.integrationTextPaint.push({text,left,top:y-8,right:left+width,bottom:y+8,centered:this.textAlign==='center'});
      }
      return fillText.call(this,text,x,y,...args);
     };
    },{lang,canvas2d});
    const page=await context.newPage();
    if(offline){
     await page.goto(base+'/');
     await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
     await context.setOffline(true);
    }
    await page.goto(base+'/#nomenclature/10');
    const frame=await localizedGlobe(page,10,lang);
    await frame.locator('html[data-geodata="50m"]').waitFor({state:'attached'});
    const summary=frame.getByText(names[lang],{exact:true}).filter({visible:true}).first();
    await (mobile?summary.tap():summary.click());
    const rows=frame.locator('#groups details[open]').filter({has:frame.getByText(names[lang],{exact:true})}).locator('button.place');
    assert.equal(await rows.count(),keys.length,'All four integration groupings must be available');
    for(const [i,key] of keys.entries()){
     const row=rows.nth(i),title=(await row.locator('strong').textContent()).trim();
     await (mobile?row.tap():row.click());
     const stage=frame.locator('#stage[data-flight="done"][data-integration-key="'+key+'"]');
     await stage.waitFor();
     const result=await stage.evaluate((el,key)=>{
      const win=el.ownerDocument.defaultView,d=win.GLOBE_INTEGRATIONS[key];
      const points=el.querySelector('#points'),ctx=points.getContext('2d');
      const [r,g,b]=d.color.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16));
      const data=ctx.getImageData(0,0,points.width,points.height).data;
      let pixels=0;
      for(let j=0;j<data.length;j+=4)if(data[j]===r&&data[j+1]===g&&data[j+2]===b&&data[j+3]===255)pixels++;
      // A test that claims fallback parity must exercise the actual fallback path.
      const gl=Boolean(el.querySelector('#canvas').getContext('2d')===null);
      const rect=el.getBoundingClientRect();
      // Match the catalogue label, not a country/population annotation.
      const text=win.integrationTextPaint;
      const hud=[...el.querySelectorAll('.caption,#mapMode,#hint,#selected,.zoom')].map(e=>{
       const b=e.getBoundingClientRect();
       return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top};
      });
      return {pixels,gl,text,hud,color:d.color,w:rect.width,h:rect.height,marker:el.dataset.markerLabel,
       labels:JSON.parse(el.dataset.integrationLabels),numbers:JSON.parse(el.dataset.integrationNumbers)};
     },key);
     assert.equal(result.gl,!canvas2d);
     assert(result.pixels>250,key+' has no correctly colored vector member polygons');
     assert.equal(result.marker,title);
     const titlePaint=result.text.filter(x=>!x.centered);
     const memberPaint=result.text.filter(x=>x.centered);
     assert.equal(titlePaint.map(x=>x.text).join(' '),title,'Visible Canvas title is truncated or contains an unrelated label');
     assert.deepEqual(memberPaint.map(x=>x.text).sort(),[
      ...result.labels.map(l=>l.name),...result.numbers.map(l=>String(l.number))
     ].sort(),'All map annotations must be painted on the canvas');
     assert(result.labels.length+result.numbers.length>0,key+' must show member annotations');
     if(!mobile){
      assert(result.labels.length>0,key+' must show names where they fit on desktop');
      if(key==='eu')assert(result.numbers.length>0,'Compact European members must have indices on desktop');
     }
     for(const line of result.text){
      assert(line.left>=0&&line.top>=0&&line.right<=result.w&&line.bottom<=result.h,'Text must stay on the globe');
      assert(!result.hud.some(box=>overlap(box,line)),key+' integration title must not be hidden by map controls or cards: '+JSON.stringify({line,hud:result.hud}));
     }
     const legend=frame.locator('.integration-legend');
     const entries=await legend.locator('li').allTextContents();
     assert.equal(entries.length,{eu:27,usmca:3,mercosur:5,asean:11}[key]);
     for(const l of result.labels)assert(entries.some(e=>e.replace(/^\d+ /u,'')===l.name));
     for(const n of result.numbers)assert.equal(entries[n.number-1],n.number+' '+n.name);
     assert.equal(await legend.locator('i').evaluate(el=>el.style.backgroundColor),`rgb(${result.color.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16)).join(', ')})`);
     console.log('INTEGRATION_PARITY_OK',lang,width,offline?'offline':'online',result.gl?'webgl':'canvas2d',key,result.pixels,result.labels.length,result.numbers.length);
    }
    await frame.locator('#factClose').click();
    await frame.locator('#stage[data-integration-key=""][data-marker-label=""]').waitFor();
    assert.equal(await frame.locator('.integration-legend').count(),0);
    await frame.locator('#stage[data-integration-labels="[]"][data-integration-numbers="[]"]').waitFor();
   }finally{await context.close();}
  }
 }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dist=process.argv[2]||'dist';
 const server=await twoBuildServer(dist,dist);
 let browser;
 try{
  browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
  await auditIntegrationParity(browser,server.base);
 }finally{await browser?.close();await server.close();}
}
