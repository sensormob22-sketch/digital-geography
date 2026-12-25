import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
const a=await twoBuildServer('dist','dist');
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const copy={ru:['Население городской зоны','Источник','ru-RU'],be:['Насельніцтва гарадской зоны','Крыніца','be-BY'],en:['Urban centre population','Source','en-GB']};
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const c=await b.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:a.base});
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);}
   await p.goto(a.base+'/globus/index.html?grade=8');
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
   const payload=await p.evaluate(lang=>{const d=window.GLOBE_GRADE8_DATA,t=window.GLOBE_TRANSLATIONS;return Object.entries(d.economicPopulation).map(([k,v])=>[t.name(k,lang),v]);},lang);
   assert.equal(payload.length,16);
   for(const [name,n] of payload){
    const row=p.locator('#groups button[data-obj]').filter({has:p.getByText(name,{exact:true})}).first();
    for(const group of await row.locator('xpath=ancestor::details').all())
     if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();
    await (mobile?row.tap():row.click());
    const key=p.locator('#factMeta dt').filter({hasText:copy[lang][0]});
    const v=key.locator('xpath=following-sibling::dd[1]');
    const fmt=String(n).replace(/\B(?=(\d{3})+(?!\d))/g,lang==='en'?',':'\u00a0');
    const pop=await v.textContent();
    assert(pop.includes(fmt)&&pop.includes('2025'),name+' '+pop);
    const link=v.getByRole('link',{name:copy[lang][1],exact:true});assert.match(await link.getAttribute('href'),/population\.un\.org/);
   }
   assert.deepEqual(errors,[]);
   console.log('GRADE8_POPULATION_BROWSER',lang,mobile?'phone':'desktop',offline?'offline':'online',payload.length,'cards');
  } finally {await c.close();}
 }
} finally {await b.close();await a.close();}
