import assert from 'node:assert/strict';
import { globeBrowserMatrix } from './globe_browser_matrix.mjs';

export async function auditSchoolPlatforms(browser,base){
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390,context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({lang,origin})=>{
    if(location.origin!==origin)return;
    localStorage.setItem('geo_site_lang',lang);
    window.schoolPlatformPaints=0;
    const fill=CanvasRenderingContext2D.prototype.fill;
    CanvasRenderingContext2D.prototype.fill=function(...args){
     if(this.canvas.id==='points'&&this.fillStyle==='#ffe4a0'&&Math.abs(this.globalAlpha-.30)<.001&&args[0]==='evenodd')++window.schoolPlatformPaints;
     return fill.apply(this,args);
    };
   },{lang,origin:base});
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/tectonic-platforms.json',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/globus/index.html?grade=7&lang='+lang);
   const info=await page.evaluate(async()=>{
    const payload=await fetch('./tectonic-platforms.json').then(r=>r.json());
    return Object.entries(payload.schoolOutlines).map(([name,data])=>({name,translated:window.GLOBE_TRANSLATIONS.name(name,document.documentElement.lang),href:data.source.url}));
   });
   const stage=page.locator('#stage');
   assert.equal(info.length,8);
   await page.locator('#stage[data-tectonic-features="0"]').waitFor();
   const text={ru:'Источник',be:'Крыніца',en:'Source'}[lang];
   for(const {name,translated,href} of info){
    const item=page.locator('#groups button[data-obj]').filter({hasText:translated}).first();
    while(await item.locator('xpath=ancestor::details[not(@open)][last()]/summary').count()){
     await item.locator('xpath=ancestor::details[not(@open)][last()]/summary').click();
    }
    await page.evaluate(()=>{window.schoolPlatformPaints=0;});
    if(mobile)await item.tap();else await item.click();
    await page.waitForFunction(name=>{
     const s=document.querySelector('#stage');return s.dataset.flight==='done'&&s.dataset.tectonicSelected===name;
    },name);
    assert(await page.evaluate(()=>window.schoolPlatformPaints)>0,'Platform must paint a translucent geometry path');
    const labels=JSON.parse(await stage.getAttribute('data-tectonic-context-labels'));
    assert.deepEqual(labels,[[`school-platform:${name}`,translated,'platform-outline']],JSON.stringify({name,labels,lang,mobile}));
    const link=page.locator('#factDescription a');
    assert.equal(await link.textContent(),text);
    assert.equal(await link.getAttribute('href'),href);
    if(name==='Северо-Американская платформа')assert.match(await page.locator('#factDescription').innerText(),/Гренланди|Грэнланды|Greenland/);
   }
   // The existing reference-only fallback is not rendered as a polygon.
   const fallback=await page.evaluate(async()=>{
    const p=await fetch('./tectonic-platforms.json').then(r=>r.json());
    const n=Object.keys(p.referenceAnchors).find(n=>!(n in p.schoolOutlines));
    return n&&window.GLOBE_TRANSLATIONS.name(n,document.documentElement.lang);
   });
   if(fallback){
    const item=page.locator('#groups button[data-obj]').filter({hasText:fallback}).first();
    while(await item.locator('xpath=ancestor::details[not(@open)][last()]/summary').count())await item.locator('xpath=ancestor::details[not(@open)][last()]/summary').click();
    await item.click();
    await page.waitForFunction(()=>{const s=document.querySelector('#stage');return s.dataset.flight==='done'&&s.dataset.tectonicSelected==='';});
    assert.equal(await page.locator('#factDescription a').count(),0);
   }
   assert.deepEqual(errors,[]);
   console.log('SCHOOL_PLATFORMS_BROWSER',lang,width,offline?'offline':'online',info.length+' outlines');
  }finally{await context.close();}
 }
}
