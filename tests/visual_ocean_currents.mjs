import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

const all=[
 [6,'Гольфстрим','warm'],[6,'Течение Западных ветров','cold'],
 [7,'Мозамбикское течение','warm'],[7,'Бенгельское течение','cold'],[7,'Течение Куросио','warm'],
 [7,'Северное Пассатное течение','warm'],[7,'Южное Пассатное течение','warm'],
 [7,'Северо-Атлантическое течение','warm'],[7,'Лабрадорское течение','cold'],
 [7,'Перуанское течение','cold'],[7,'Бразильское течение','warm'],
 [7,'Калифорнийское течение','cold'],[7,'Аляскинское течение','warm']
];
const a=await twoBuildServer('dist','dist');
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const ctx=await browser.newContext({viewport:{width,height:844},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  try{
   const p=await ctx.newPage(),error=[];
   p.on('pageerror',err=>error.push(err.message));
   await ctx.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:a.base});
   if(offline){
    await p.goto(a.base+'/');
    await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    assert(await p.evaluate(async()=>Boolean(await caches.match(new URL('/globus/ocean-current-data.js',location.origin)))));
    await ctx.setOffline(true);
   }
   let prev;
   const cases=!mobile?all:[all[0],all[1],all[2],all[5],all[9]];
   for(const [grade,raw,kind] of cases){
    if(prev!==grade){
     await p.goto(a.base+'/globus/index.html?grade='+grade,{waitUntil:'domcontentloaded'});
     await p.locator('#stage[data-ocean-current=""]').waitFor({state:'attached'});
    }
    prev=grade;
    const name=await p.evaluate(([raw,lang])=>window.GLOBE_TRANSLATIONS.name(raw,lang),[raw,lang]);
    await p.locator('#search').fill(name);
    const item=p.locator('#groups button[data-obj]').filter({has:p.getByText(name,{exact:true})}).first();
    if(mobile)await item.tap();else await item.click();
    await p.locator('#stage[data-flight="done"][data-ocean-current-kind="'+kind+'"][data-ocean-current-arrow]:not([data-ocean-current-arrow=""])').waitFor();
    assert.equal(await p.locator('#factName').textContent(),name);
    const result=await p.evaluate(({raw,kind})=>{
     const c=document.querySelector('#points'),d=document.querySelector('#stage').dataset;
     const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     let matches=0;
     for(let i=0;i<a.length;i+=4){
      if(a[i+3]<45)continue;
      if(kind==='warm'?a[i]>215&&a[i+1]<89&&a[i+2]<85:a[i]<110&&a[i+1]>193&&a[i+2]>225)matches++;
     }
     return {matches,id:d.oceanCurrent,expected:window.GLOBE_OCEAN_CURRENT_DATA.records[raw].id,pixels:+d.oceanCurrentPixels,head:JSON.parse(d.oceanCurrentArrow)};
    },{raw,kind});
    assert.equal(result.id,result.expected);
    assert(result.matches>75&&result.pixels>120,JSON.stringify({name,...result}));
    assert(Math.abs(Math.hypot(result.head.dx,result.head.dy)-1)<1e-4);
    if(raw==='Течение Западных ветров')assert(result.head.dx>.4,'ACC arrow must point eastward in the opening view');
    if(raw==='Северное Пассатное течение')assert(result.head.dx<-.6,'North Equatorial arrow must point westward across 180°');
    const fact=await p.locator('#factMeta dt').allTextContents();
    assert(fact.includes({ru:'Преобладающее направление',be:'Пераважны напрамак',en:'Predominant direction'}[lang]));
    console.log('OCEAN_CURRENT_OK',lang,width,offline?'offline':'online',result.id,result.pixels);
   }
   await p.locator('#factClose').click();
   await p.locator('#stage[data-ocean-current=""][data-ocean-current-arrow=""]').waitFor({state:'attached'});
   assert.deepEqual(error,[]);
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await a.close();}
