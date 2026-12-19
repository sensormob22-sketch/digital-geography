/* Country facts and additional capital markers, including microstates and offline. */
import assert from 'node:assert/strict';
import path from 'node:path';
const scenarios=[
 [10,'Лесото','ls','Maseru'],[10,'Ватикан','va','Vatican City'],
 [10,'Китай','cn','Beijing'],[11,'Катар','qa','Doha'],
 [8,'Алжир','dz','Algiers'],[8,'Нигерия','ng','Abuja'],
];
export async function auditSovereignProfiles(browser,base,resultDir,{lang='en',width=390,offline=false}={}){
 const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
 try{
  if(offline){
   await page.goto(base+'/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>navigator.serviceWorker.controller);
   await context.setOffline(true);
  }
  for(const [grade,rawName,iso,english] of scenarios){
   await page.goto(base+'/globus/index.html?grade='+grade,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.documentElement.dataset.geodata==='50m');
   const expected=await page.evaluate(([rawName,iso,lang])=>({
    name:window.GLOBE_TRANSLATIONS.name(rawName,lang),cap:window.GLOBE_CAPITALS.get(iso,lang)[0].name,
    en:window.GLOBE_CAPITALS.get(iso,'en')[0].name
   }),[rawName,iso,lang]);
   assert.equal(expected.en,english);
   const button=page.locator('#groups button.place').filter({has:page.getByText(expected.name,{exact:true})}).first();
   for(const group of await button.locator('xpath=ancestor::details').all())
    if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();
   await button.click();
   await page.locator('#stage[data-flight=done]').waitFor();
   await page.waitForFunction(([expected,iso])=>{
    const f=document.querySelector('#grade8MapFlag');
    const text=JSON.parse(document.querySelector('#stage').dataset.countryCapitalLabels||'[]');
    return !f.hidden&&f.dataset.iso===iso&&f.naturalWidth>0&&text.length===0&&Number(document.querySelector('#stage').dataset.countryCapitalMarkers)>0;
   },[expected.cap,iso]).catch(e=>{throw new Error(rawName+' missing visible flag or capital on '+width+' '+lang+' '+offline,{cause:e});});
   assert.equal(await page.locator('#factMeta dt').count(),6);
   assert((await page.locator('#factMeta dd').first().textContent()).includes(expected.cap));
   assert((await page.locator('#factMeta dd').last().textContent()).match(/\([A-Z]{3}\)/));
   assert.equal(await page.locator('#factFootnote').textContent(),'');
   assert.match(await page.locator('#factIcon img').getAttribute('src'),new RegExp('/'+iso+'\\.svg$'));
   if(resultDir&&(iso==='ls'||iso==='va'))await page.screenshot({timeout:90000,path:path.join(resultDir,'sovereign-'+iso+'-'+lang+'-'+width+'-'+offline+'.png')});
   await page.locator('#factClose').click();
   await page.waitForFunction(()=>{
    const f=document.querySelector('#grade8MapFlag');
    return f.hidden&&document.querySelector('#stage').dataset.countryCapitalLabels==='[]';
   });
  }
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
}
