import assert from 'node:assert/strict';
import path from 'node:path';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';

const dist=path.resolve(process.argv[2]||'dist');
const app=await twoBuildServer(dist,dist),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const cases=[
 ['Речицкое','oil','Припятский прогиб',0],['Осташковичское','oil','Припятский прогиб',0],
 ['Старобинское','potash','Припятский прогиб',1],['Петриковское','potash','Припятский прогиб',1],
 ['Мозырское','rock-salt','Припятский прогиб',0],['Руба','dolomite','Оршанская впадина',42]
];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390,context=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(({origin,lang})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{origin:app.base,lang});
   if(offline){
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    for(const f of ['belarus-deposits.js','belarus-tectonics.js','belarus-deposit-areas.json'])
     assert(await page.evaluate(async f=>!!await caches.match(new URL('globus/'+f,location.href)),f));
    await context.setOffline(true);
   }
   await page.goto(app.base+'/globus/index.html?grade=9&lang='+lang);
   const hit=locator=>mobile?locator.tap():locator.click();
   async function choose(raw,kind,host){
    const {name,type}=await page.evaluate(([raw,lang])=>{
     const row=window.GLOBE_CATALOG[9].flatMap(([,items])=>items.split(';'))
      .map(item=>item.split('|')).find(item=>item[0]===raw);
     return {name:window.GLOBE_TRANSLATIONS.name(raw,lang),type:window.GLOBE_TRANSLATIONS.type(row[3],lang)};
    },[raw,lang]);
    await page.locator('#search').fill(name);
    // The deposit and city both read “Mazyr” in English.
    const row=page.locator('.place').filter({has:page.locator('strong').and(page.getByText(name,{exact:true}))})
     .filter({has:page.locator('small').and(page.getByText(type,{exact:true}))});
    assert.equal(await row.count(),1,raw+' must identify exactly one deposit in '+lang);
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await hit(group.locator(':scope > summary'));
    await hit(row);
    await page.waitForFunction(([raw,kind,host])=>{
     const d=document.getElementById('stage').dataset;
     const markers=JSON.parse(d.belarusDeposits||'[]');
     const tectonic=JSON.parse(d.belarusTectonicLabels||'[]');
     return d.flight==='done'&&tectonic.length===1&&tectonic[0]===host&&
      markers.some(r=>r[0]===raw)&&markers.every(r=>r[1]===kind);
    },[raw,kind,host]);
    assert.equal(await page.locator('#factName').textContent(),name);
    assert.equal(await page.locator('#belarusDepositsFilter').inputValue(),kind);
    assert(await page.locator('#belarusDepositsFilter').isDisabled());
   }
   const filter=page.locator('#belarusDepositsFilter'),legend=page.locator('#legendPanel');
   // Automatic focus does not change manual settings.
   await choose(...cases[0]);
   assert.equal(await page.locator('#stage').getAttribute('data-belarus-tectonic-outlines'),'0');
   await hit(page.locator('#factClose'));
   assert(!await page.locator('#belarusDepositsToggle').isChecked());
   await page.locator('#belarusDepositsToggle').check();
   assert.equal(await filter.inputValue(),'oil');
   await filter.selectOption('rock-salt');
   await page.locator('#belarusDepositAreasToggle').check();
   if(await legend.getAttribute('open')===null)await hit(legend.locator(':scope > summary'));
   await page.locator('#belarusTectonicToggle').check();
   for(const [raw,kind,host,areas] of cases){
    await choose(raw,kind,host);
    // The enabled contour layer remains independent; only its caption is scoped.
    await page.waitForFunction(areas=>{
     const d=document.getElementById('stage').dataset;
     return +d.belarusTectonicOutlines>=8&&+d.belarusDepositAreas===areas;
    },areas);
   }
   await hit(page.locator('#factClose'));
   assert.equal(await filter.inputValue(),'rock-salt');
   assert(await filter.isEnabled());
   assert(await page.locator('#belarusDepositsToggle').isChecked());
   assert(await page.locator('#belarusTectonicToggle').isChecked());
   await page.locator('#search').fill('');
   await hit(page.locator('#reset'));
   await page.waitForFunction(()=>JSON.parse(document.getElementById('stage').dataset.belarusTectonicLabels||'[]').length>1);
   assert.deepEqual(errors,[]);
   console.log('DEPOSIT_FOCUS_OK',lang,width,offline?'offline':'online');
  }finally{await context.close();}
 }
}finally{await browser.close();await app.close();}
