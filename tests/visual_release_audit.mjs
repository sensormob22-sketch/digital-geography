/* Extended release audit. Called by visual_globe.mjs against the same built site. */
import assert from 'node:assert/strict';
import path from 'node:path';

export async function auditRelease(browser,base,dir){
 const langs=['ru','be','en'];
 const local=['ru-RU','be-BY','en-GB'];
 const legend=['Условные обозначения','Умоўныя абазначэнні','Map legend'];
 const ship=['Общий грузооборот','Агульны грузаабарот','Total cargo throughput'];
 const box=['Контейнерооборот','Кантэйнерны абарот','Container throughput'];
 const robot=['Новые установки промышленных роботов','Новыя ўстаноўкі прамысловых робатаў','New industrial robot installations'];
 const captures=new Set(['1365-ru-light','1365-en-dark','390-be-dark','320-ru-light','768-en-light']);
 for(const width of [320,390,768,1365])for(const theme of ['light','dark'])for(const [i,lang] of langs.entries()){
  const label=width+'-'+lang+'-'+theme, mobile=width!==1365;
  const context=await browser.newContext({viewport:{width,height:mobile?860:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,locale:local[i]});
  await context.addInitScript(({lang,theme})=>{
   localStorage.setItem('geo_site_lang',lang);localStorage.setItem('geo_site_theme',theme);
  },{lang,theme});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(String(error)));
  function section(id){return page.locator('#'+id)}
  async function ready(grade){
   const response=await page.goto(base+'/globus/index.html?grade='+grade,{waitUntil:'domcontentloaded'});
   assert(response?.ok(),label+' could not navigate to grade '+grade);
   await page.waitForFunction(()=>document.documentElement.dataset.geodata==='50m');
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
   assert.equal(await section('legendTitle').textContent(),legend[i]);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+4),label+' overflows horizontally');
  }
  async function pick(name,group=-1){
   const translated=await page.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
   const selector=group<0?'#groups':'#groups details[data-id="'+group+'"]';
   const button=page.locator(selector+' button.place').filter({has:page.getByText(translated,{exact:true})}).first();
   assert(await button.count(),label+' missing '+name+' in group '+group);
   const detail=button.locator('xpath=ancestor::details').first();
   if(await detail.getAttribute('open')===null)await detail.locator('summary').click();
   await button.click();
   assert.equal(await section('factName').textContent(),translated);
   assert.doesNotMatch(await section('factExtra').innerText(),/\b(?:ECO|SRC):/);
  }
  async function close(){await section('factClose').click();}
  async function lookupGroup(keyword){
   return await page.evaluate(term=>window.GLOBE_PROGRAM_NOMENCLATURE[10].findIndex(x=>x[0].includes(term)),keyword);
  }
  async function metric(text,pattern,sourceLink=true){
   const value=section('factProgram');
   assert(await value.isVisible(),label+' statistic block is hidden');
   assert.equal(await value.locator('dt').textContent(),text);
   assert.match(await value.locator('dd').textContent(),pattern);
   if(sourceLink)assert.match(await section('factExtra').locator('a').getAttribute('href'),/^https:\/\//);
  }
  async function auditStatistics(){
   const data=[
    ['Ватикан','в возрасте 60 лет', ['Доля населения в возрасте 60+','Доля насельніцтва ва ўзросце ад 60 гадоў','Share of population aged 60+'], /49[,.]65.*2024/],
    ['Афганистан','трущобным характером', ['Доля городского населения, живущего в трущобах','Доля гарадскога насельніцтва, якое жыве ў трушчобах','Share of urban population living in slums'], /71[,.]59.*2022/],
    ['Россия','добыча нефти', ['Добыча сырой нефти с промысловым конденсатом','Здабыча сырой нафты з прамысловым кандэнсатам','Crude oil production including lease condensate'], /9[,.]9.*2024/],
    ['США','ведущие страны по числу прибытий', ['Международные прибытия с ночёвкой','Міжнародныя прыбыцці з начлегам','International overnight arrivals'], /72[,.]39.*2024/],
   ];
   for(const [name,group,text,value] of data){
    await pick(name,await lookupGroup(group));
    await metric(text[i],value);
    await close();
   }
  }
  try{
   if(width===390&&theme==='dark'){
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   }
   await ready(10);
   if(width===390&&theme==='dark')await auditStatistics();
   await pick('Порт Шанхай',await lookupGroup('по общему грузообороту'));
   await metric(ship[i],i===2?/861\.33.*2024/:/861,33.*2024/);
   assert.doesNotMatch(await section('factPanel').innerText(),/\bTEU\b/);
   if(captures.has(label)){
    await page.locator('#stage[data-flight="done"]').waitFor({state:'attached'});
    await page.screenshot({path:path.join(dir,'audit-cargo-'+label+'.jpg'),type:'jpeg',quality:76});
   }
   await close();
   await pick('Порт Шанхай',await lookupGroup('контейнерные порты'));
   await metric(box[i],i===2?/51\.51.*TEU.*2024/:/51,51.*TEU.*2024/);
   assert.doesNotMatch(await section('factPanel').innerText(),/861[,.]33/);
   await close();
   const robotGroup=await lookupGroup('новые установки промышленных роботов');
   assert(robotGroup>=0,'New installations group must exist');
   for(const [name,value] of [['Китай',/354[\s,]?226.*2025/],['США',/38[\s,]?428.*2025/],['Япония',/36[\s,]?219.*2025/]]){
    await pick(name,robotGroup);
    await metric(robot[i],value,false);
    assert(await section('factExtra').isHidden(),'No extra source/method prose in the installations card');
    assert(await section('selectedDetail').isHidden(),'No extra installations note on the globe');
    assert.equal(await section('factMeta').locator('dt').count(),6,'State profile must show all six facts');
    await close();
   }
   await pick('Украина — Россия');
   assert.equal(await section('factPanel').locator('a[href]').count(),0);
   assert.match(await section('factProgram').textContent(),/2[\s,\u00a0\u202f]?872[\s,\u00a0\u202f]?612.*2024/);
   assert.doesNotMatch(await section('factPanel').innerText(),/World Migration Report 2026|точный маршрут|дакладны маршрут|exact migration route/);
   assert.doesNotMatch(await section('mapLegend').innerText(),/точный маршрут|дакладны маршрут|exact migration route/);
   await page.locator('#stage[data-migration-route="Украина — Россия"]').waitFor({state:'attached'});
   await close();
   // Check a separate class and an object-specific primary reference.
   await ready(11);
   await pick('Большое тихоокеанское мусорное пятно');
   assert.match(await section('factExtra').locator('a').getAttribute('href'),/noaa\.gov/);
   await close();
   await ready(9);
   await page.locator('html[data-protected-contours="7"]').waitFor({state:'attached'});
   for(const [name,id] of [['Беловежская пуща',4096466],['Браславские озёра (нацпарк)',4520555]]){
    await pick(name);
    assert.equal(await section('factExtra').locator('a').getAttribute('href'),'https://www.openstreetmap.org/relation/'+id);
    assert(!await section('factFootnote').isVisible());
    assert(await page.locator('#groups .place.active.has-contour').count());
    if(name.startsWith('Браслав')&&captures.has(label)){
     await page.locator('#stage[data-flight="done"]').waitFor({state:'attached'});
     await page.screenshot({path:path.join(dir,'audit-park-'+label+'.jpg'),type:'jpeg',quality:76});
    }
    await close();
   }
   if(captures.has(label)){
    const controls=section('legendPanel');
    if(await controls.getAttribute('open')===null)await controls.locator('summary').click();
    await section('belarusTectonicToggle').check();
    await page.locator('#stage[data-belarus-tectonic-outlines="9"]').waitFor({state:'attached'});
    await section('belarusTectonicToggle').uncheck();
    await section('belarusDepositsToggle').check();
    await section('belarusDepositsFilter').selectOption('potash');
    await pick('Старобинское');
    assert(await section('belarusDepositsControls').locator('.deposit-key img').count()===4);
    assert.match(await page.locator('[data-deposit-fact="output"]').textContent(),/42[\s,\u00a0\u202f]?720[,.]9/);
    await page.screenshot({path:path.join(dir,'audit-deposit-'+label+'.jpg'),type:'jpeg',quality:76});
    await close();
    await pick('Днепр');
    await page.waitForFunction(()=>document.getElementById('stage').dataset.activeWater);
    await close();
   }
   if(width===390&&theme==='dark'){
    assert(await page.evaluate(()=>!!navigator.serviceWorker.controller));
    assert(await page.evaluate(async()=>!!await caches.match(new URL('./protected-belarus-osm.json',location.href))));
    await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('html[data-protected-contours="7"]').waitFor({state:'attached'});
    await pick('Браславские озёра (нацпарк)');
    await close();
    await pick('Минск');
    await page.waitForFunction(()=>document.querySelector('#factIcon img')?.naturalWidth>0);
    await close();
    await ready(7);
    assert.equal(await section('mapMode').textContent(),['Физический глобус','Фізічны глобус','Physical globe'][i]);
    await page.locator('#tectonicControls[hidden]').waitFor({state:'attached'});
    await page.locator('#stage[data-tectonic-features="0"]').waitFor();
    await pick('Евразийская литосферная плита');
    await page.locator('#tectonicControls:not([hidden])[data-tectonic-status="ready"]').waitFor({state:'attached'});
    await page.locator('#stage[data-tectonic-selected="Евразийская литосферная плита"]').waitFor();
    await page.waitForFunction(()=>Number(document.getElementById('stage').dataset.tectonicMajorLabels)>0);
    await close();
    await page.locator('#tectonicControls[hidden]').waitFor({state:'attached'});
    await page.locator('#stage[data-tectonic-features="0"]').waitFor();
    await ready(10);
    await pick('Порт Шанхай',await lookupGroup('по общему грузообороту'));
    await metric(ship[i],i===2?/861\.33.*2024/:/861,33.*2024/);
    await close();
    await auditStatistics();
   }
   assert.deepEqual(errors,[],label+' JavaScript errors');
   console.log('RELEASE_AUDIT_OK',label,width===390&&theme==='dark'?'offline reload + grade switching':'online');
  }catch(error){
   await page.screenshot({path:path.join(dir,'audit-failure-'+label+'.jpg'),type:'jpeg',quality:76}).catch(()=>{});
   throw error;
  }finally{await context.close();}
 }
}
