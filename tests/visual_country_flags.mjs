/* Country selection flag across desktop, mobile and cached PWA navigation. */
import assert from 'node:assert/strict';

export async function auditCountryFlags(browser,base,screenshotDirectory=null){
 const seen=[];
 async function open(page,grade){
  const res=await page.goto(base+'/globus/index.html?grade='+grade,{waitUntil:'domcontentloaded'});
  assert(res?.ok(),'Grade '+grade+' globe not available');
  await page.waitForFunction(()=>document.documentElement.dataset.geodata==='50m');
 }
 async function pick(page,name){
  await page.locator('#search').fill(name);
  const title=page.locator('#groups .place strong').getByText(name,{exact:true}).first();
  const group=title.locator('xpath=ancestor::details');
  if(!await group.evaluate(n=>n.open))await group.locator('summary').click();
  await title.click();
  await page.waitForFunction(()=>document.getElementById('stage').dataset.flight==='done');
 }
 async function evidence(page,code){
  const flag=page.locator('#countryMapFlag');
  await page.waitForFunction(c=>{
   const f=document.getElementById('countryMapFlag'),i=f.querySelector('img');
   return !f.hidden&&f.dataset.iso===c&&!i.hidden&&i.complete&&i.naturalWidth>0;
  },code);
  assert.equal(await flag.count(),1);
  const box=await flag.boundingBox(),stage=await page.locator('#stage').boundingBox();
  assert.equal(box.width,26);assert.equal(box.height,20);
  assert(box.x+13>=stage.x&&box.x+13<=stage.x+stage.width);
  assert(box.y+10>=stage.y&&box.y+10<=stage.y+stage.height);
  assert.equal(await flag.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  const flagLayer=await flag.evaluate(el=>+getComputedStyle(el).zIndex);
  assert(flagLayer<await page.locator('#selected').evaluate(el=>+getComputedStyle(el).zIndex));
  assert(new URL(await flag.locator('img').getAttribute('src'),page.url()).href===base+'/assets/flags/'+code+'.svg');
  return box;
 }
 const desktop=await browser.newContext({viewport:{width:1365,height:940},locale:'ru-RU',reducedMotion:'reduce'});
 try{
  const page=await desktop.newPage();
  await open(page,8);
  await pick(page,'Украина');const first=await evidence(page,'ua');
  const labels=await page.locator('#stage').getAttribute('data-grade8-labels');assert(JSON.parse(labels).includes('Киев'),'Grade 8 capital label lost');
  await pick(page,'Индия');await evidence(page,'in');
  const india=JSON.parse(await page.locator('#stage').getAttribute('data-grade8-labels'));
  assert(india.some(x=>/Нью.Дели/.test(x))&&india.includes('Мумбаи'),'Grade 8 capital/economic labels lost');
  await page.locator('#plus').click();const enlarged=await evidence(page,'in');
  assert.equal(enlarged.width,first.width);assert.equal(enlarged.height,first.height);
  if(screenshotDirectory)await page.locator('#globeLayout').screenshot({path:screenshotDirectory+'/country-flags-desktop.jpg',type:'jpeg'});
  for(let i=0;i<24;i++)await page.locator('#gesture').press('ArrowRight');
  await page.waitForFunction(()=>document.getElementById('countryMapFlag').hidden);
  await pick(page,'Киев');assert(await page.locator('#countryMapFlag').isHidden(),'city selected: country marker should be hidden');
  await open(page,10);
  await pick(page,'Монако');await evidence(page,'mc');
  await pick(page,'Ватикан');await evidence(page,'va');
  await page.locator('#factClose').click();await page.waitForFunction(()=>document.getElementById('countryMapFlag').hidden);
  await pick(page,'Сан-Марино');await evidence(page,'sm');
  seen.push('grade 8 Ukraine/India (capital+economic); fixed size at zoom; back/city hidden; grade 10 Monaco/Vatican/San Marino');
 }finally{await desktop.close();}
 const mobile=await browser.newContext({viewport:{width:393,height:873},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'});
 try{
  const page=await mobile.newPage();
  const homepage=await page.goto(base+'/',{waitUntil:'domcontentloaded'});assert(homepage?.ok());
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  const precached=await page.evaluate(async()=>Boolean(await caches.match('/globus/country-flag-anchors.js'))&&Boolean(await caches.match('/assets/flags/nz.svg')));
  assert(precached,'Country flag anchors/image not precached');
  await mobile.setOffline(true);
  await open(page,8);await pick(page,'Новая Зеландия');await evidence(page,'nz');
  assert(JSON.parse(await page.locator('#stage').getAttribute('data-grade8-labels')).includes('Веллингтон'));
  if(screenshotDirectory)await page.locator('#globeLayout').screenshot({path:screenshotDirectory+'/country-flags-mobile-offline.jpg',type:'jpeg'});
  await page.reload({waitUntil:'domcontentloaded'});await pick(page,'Алжир');await evidence(page,'dz');
  await open(page,7);await pick(page,'Новая Зеландия');
  assert(await page.locator('#countryMapFlag').isHidden(),'Grade 7 archipelago must not show sovereign flag');
  seen.push('mobile DPR 2: cold offline globe navigation, reload, local New Zealand/Algeria flags; grade 7 archipelago excluded');
 }finally{await mobile.close();}
 return seen;
}
