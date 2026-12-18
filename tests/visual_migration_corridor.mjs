import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { globeBrowserMatrix } from './globe_browser_matrix.mjs';
const a=await twoBuildServer('dist','dist');
const b=await chromium.launch();
const names={ru:'Украина — Россия',be:'Украіна — Расія',en:'Ukraine–Russia corridor'};
const search={ru:'Украина → Россия',be:'Украіна - Расія',en:'Ukraine → Russia'};
const metricNames={ru:'Международные мигранты на середину года',be:'Міжнародныя мігранты на сярэдзіну года',en:'International migrant stock at mid-year'};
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
   await p.goto(a.base+'/globus/index.html?grade=10');
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
   await p.locator('#search').fill(search[lang]);
   const row=p.locator('#groups button[data-obj]').filter({has:p.getByText(names[lang],{exact:true})});
   const group=row.locator('xpath=ancestor::details').first();
   if(await group.getAttribute('open')===null)await group.locator('summary').click();
   await (mobile?row.tap():row.click());
   await p.locator('#stage[data-flight="done"][data-migration-route="Украина — Россия"]').waitFor();
   assert.equal(await p.locator('#factName').textContent(),names[lang]);
   assert.equal(await p.locator('#factProgram dt').textContent(),metricNames[lang]);
   assert.match(await p.locator('#factProgram dd').textContent(),/2[\s,]?872[\s,]?612.*2024/);
   assert.doesNotMatch(await p.locator('#factPanel').innerText(),/World Migration Report 2026|точный маршрут|дакладны маршрут|exact migration route/);
   assert.doesNotMatch(await p.locator('#mapLegend').innerText(),/точный маршрут|дакладны маршрут|exact migration route/);
   await p.locator('#factClose').click();
   await p.locator('#stage[data-migration-route=""]').waitFor();
   assert.deepEqual(errors,[]);
   console.log(lang,width,offline?'offline':'online','ok');
  } finally {await c.close();}
 }
} finally {await b.close();await a.close();}
