import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { globeBrowserMatrix } from './globe_browser_matrix.mjs';
const a=await twoBuildServer('dist','dist');
const b=await chromium.launch();
const names=[
 'Канско-Ачинский буроугольный бассейн',
 'Печорский угольный бассейн',
 'Тунгусский угольный бассейн',
 'Аппалачский угольный бассейн',
];
const nonArea='Транссибирская железнодорожная магистраль';
const source={ru:'Источник',be:'Крыніца',en:'Source'};
try {
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const c=await b.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  try{
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(45000);
   await c.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:a.base});
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);}
   await p.goto(a.base+'/globus/index.html?grade=8');
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
   const stage=p.locator('#stage');
   await p.locator('#stage[data-resource-outline=""]').waitFor();
   async function select(raw){
    const t=await p.evaluate(([raw,lang])=>window.GLOBE_TRANSLATIONS.name(raw,lang),[raw,lang]);
    const row=p.locator('#groups button[data-obj]').filter({has:p.getByText(t,{exact:true})});
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await (mobile?row.tap():row.click());
    await p.locator('#stage[data-flight="done"]').waitFor();
   }
   for (const name of names) {
    await select(name);
    await p.waitForFunction(name=>document.querySelector('#stage').dataset.resourceOutline===name,name);
    assert.equal(await stage.getAttribute('data-resource-outline'),name);
    const link=p.locator('#factDescription a');
    assert.equal(await link.count(),1,name);
    assert.equal(await link.textContent(),source[lang]);
    const expected=await p.evaluate(name=>(window.GLOBE_GRADE8_COAL_AREAS[name]
       ||window.GLOBE_GRADE8_COAL_SUPPLEMENT[name]).source,name);
    assert.equal(await link.getAttribute('href'),expected);
    if(name===names[0])assert.equal(expected,'https://rosnedra.gov.ru/data/Files/File/7992.pdf#page=85');
    const pixels=await p.locator('#points').evaluate(cv=>{
     const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
     let n=0;for(let i=0;i<d.length;i+=4) if(d[i]<145&&d[i+1]>230&&d[i+2]>235&&d[i+3]>235)n++;
     return n;
    });
    assert(pixels>40,name+': '+pixels+' contour pixels');
    console.log('GRADE8_COAL_BROWSER',lang,width,offline?'offline':'online',name,pixels,'contour pixels');
   }
   await select(nonArea);
   await p.locator('#stage[data-resource-outline=""]').waitFor();
   assert.deepEqual(errors,[]);
  }finally{await c.close();}
 }
}finally{await b.close();await a.close();}
