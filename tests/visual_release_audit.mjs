/* Extended release audit. Called by visual_globe.mjs against the same built site. */
import assert from 'node:assert/strict';
import path from 'node:path';

export async function auditRelease(browser,base,dir){
 const langs=['ru','be','en'];
 const local=['ru-RU','be-BY','en-GB'];
 const legend=['Условные обозначения','Умоўныя абазначэнні','Map legend'];
 const ship=['Общий грузооборот','Агульны грузаабарот','Total cargo throughput'];
 const box=['Контейнерооборот','Кантэйнерны абарот','Container throughput'];
 const robot=['Выпущено промышленных роботов','Выпушчана прамысловых робатаў','Industrial robots produced'];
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
  async function oilDepositFacts(){
   const notes=[
    /дата состояния запасов в архивном|реестр показывает добычу в объединённой категории/i,
    /дата стану запасаў у архіўнай|рэестр паказвае здабычу ў аб’яднанай катэгорыі/i,
    /reserve date in the historical exploration report|register gives extraction in a combined hydrocarbon category/i,
   ];
   for(const [name,year] of [['Речицкое','1967'],['Осташковичское','1969']]){
    await pick(name);
    assert.doesNotMatch(await section('factPanel').innerText(),notes[i]);
    const history=page.locator('[data-deposit-fact="history"]');
    assert.doesNotMatch(await history.innerText(),/1968-10-01/);
    assert((await history.innerText()).includes(year),label+' missing confirmed development year '+year);
    assert.equal(await page.locator('[data-deposit-fact="output"] li').count(),0);
    await close();
   }
  }
  async function lookupGroup(keyword){
   return await page.evaluate(term=>window.GLOBE_PROGRAM_NOMENCLATURE[10].findIndex(x=>x[0].includes(term)),keyword);
  }
  async function compactSource(){
   const link=section('factPanel').locator('a[href]');
   assert.equal(await link.count(),1);
   assert.equal(await link.getAttribute('class'),'fact-source');
   assert.equal(await link.textContent(),['Источник','Крыніца','Source'][i]);
  }
  async function metric(text,pattern){
   const value=section('factProgram');
   assert(await value.isVisible(),label+' statistic block is hidden');
   assert.equal(await value.locator('dt').textContent(),text);
   assert.match(await value.locator('dd').textContent(),pattern);
   await compactSource();
  }
  try{
   if(width===390&&theme==='dark'){
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   }
   await ready(10);
   await pick('Порт Шанхай',await lookupGroup('по общему грузообороту'));
   await metric(ship[i],i===2?/789\.59.*2024/:/789,59.*2024/);
   assert.doesNotMatch(await section('factPanel').innerText(),/\bTEU\b/);
   if(captures.has(label)){
    await page.locator('#stage[data-flight="done"]').waitFor({state:'attached'});
    await page.screenshot({path:path.join(dir,'audit-cargo-'+label+'.jpg'),type:'jpeg',quality:76});
   }
   await close();
   await pick('Порт Шанхай',await lookupGroup('контейнерные порты'));
   await metric(box[i],i===2?/51\.51.*TEU.*2024/:/51,51.*TEU.*2024/);
   assert.doesNotMatch(await section('factPanel').innerText(),/789[,.]59/);
   await close();
   await pick('Германия',await lookupGroup('производство промышленных роботов:'));
   await metric(robot[i],/31[\s,\u00a0\u202f]?200.*2024/);
   assert.equal(await section('factMeta').locator('dt').count(),5,'State profile must still show all five facts');
   await close();
   // Check a separate class and an object-specific primary reference.
   await ready(11);
   await pick('Большое тихоокеанское мусорное пятно');
   await compactSource();
   await close();
   await ready(9);
   await page.locator('html[data-protected-contours="7"]').waitFor({state:'attached'});
   if(captures.has(label))await oilDepositFacts();
   for(const name of ['Беловежская пуща','Браславские озёра (нацпарк)']){
    await pick(name);
    await compactSource();
    assert.match(await section('factExtra').textContent(),/© OpenStreetMap contributors/);
    assert.equal(await section('factFootnote').count(),0,'Provenance is not a map-method footnote');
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
    await page.locator('#stage[data-belarus-tectonic-outlines="8"]').waitFor({state:'attached'});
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
    await oilDepositFacts();
    await pick('Браславские озёра (нацпарк)');
    await close();
    await pick('Минск');
    await page.waitForFunction(()=>document.querySelector('#factIcon img')?.naturalWidth>0);
    await close();
    await ready(7);
    await page.locator('#tectonicControls[data-tectonic-status="ready"]').waitFor({state:'attached'});
    await page.waitForFunction(()=>Number(document.getElementById('stage').dataset.tectonicMajorLabels)>0);
    await ready(10);
    await pick('Порт Шанхай',await lookupGroup('по общему грузообороту'));
    await metric(ship[i],i===2?/789\.59.*2024/:/789,59.*2024/);
   }
   assert.deepEqual(errors,[],label+' JavaScript errors');
   console.log('RELEASE_AUDIT_OK',label,width===390&&theme==='dark'?'offline reload + grade switching':'online');
  }catch(error){
   await page.screenshot({path:path.join(dir,'audit-failure-'+label+'.jpg'),type:'jpeg',quality:76}).catch(()=>{});
   throw error;
  }finally{await context.close();}
 }
}
