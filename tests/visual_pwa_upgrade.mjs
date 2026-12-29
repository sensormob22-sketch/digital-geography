import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {runUpgrade} from './pwa_upgrade_support.mjs';
const [oldDir,newDir,oldCore,newCore]=process.argv.slice(2);
assert(oldDir&&newDir&&oldCore&&newCore,'Pass OLD_DIST NEW_DIST OLD_CACHE NEW_CACHE');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const remarks29=/remarks29-v[1234]-grid/.test(newCore);
const remarks25=remarks29||newCore.includes('remarks25-part1');
const latest=remarks29||/curriculum135-v1|remarks25-part1/.test(newCore);
const remarks19=latest||/remarks19-(part1|parts12)/.test(newCore);
const part2=latest||newCore.includes('remarks19-parts12');
const currentsV4=latest||/remarks19-parts12-v(?:[4-9]|[1-9]\d)/.test(newCore);
const reliefV3=latest||/remarks19-parts12-v(?:[3-9]|[1-9]\d)/.test(newCore);
const issue29=remarks19||newCore.includes('issue29-v1');
const coalUpgrade=issue29||newCore.includes('coal-basins-v2');
const schoolUpgrade=coalUpgrade||newCore.includes('school-platforms');
const gridUpgrade=schoolUpgrade||newCore.includes('grade6-graticule');
const selectedOnly=schoolUpgrade||newCore.includes('graticule-v3');
const names=[...(remarks29?['intermittent-water.js']:[]),...(remarks29||newCore.includes('part1-lakes')?['belarus-lake-groups.js']:[]),...(remarks25?['grade8-regional-lists.js','lake-facts.js','river-facts.js','global-river-routes.js']:[]),...(currentsV4?['ocean-current-data.js','ocean-currents.js']:[]),...(reliefV3?['belarus-highland-outlines.js','belarus-rivers-osm.json']:[]),...(part2?['grade6-ocean-areas.js','grade6-lake-records.js','peak-elevations.js','grade11-geoeco.js','grade11-geoeco-areas.js','grade11-geoeco-quarry.js']:[]),'climate-belts.json','natural-zones.json','belarus-provinces.json',...(gridUpgrade?['graticule.js']:[]),...(selectedOnly?['grade8-petroleum-areas.js','natural-zones.js']:[]),...(schoolUpgrade?['tectonic-platforms.json']:[]),...(coalUpgrade?['grade8-coal-areas.js','grade8-coal-supplement.js']:[])];
try{
 await runUpgrade(browser,{
  oldDir,newDir,oldCore,newCore,
  candidateAssets:[...names.map(n=>'/globus/'+n),...(issue29?[
   '/globus/belarus-podlasie-brest.json','/globus/grade10-urban-outlines.js','/globus/mineral-markers.js',
   '/globus/power-plant-markers.js','/globus/archipelago-labels.js','/globus/country-profiles.js',
   '/globus/territorial-profiles.js','/assets/flags/ls.svg']:[]),...(remarks19?['/globus/pacific-areas.js','/globus/belarus-canals-osm.json','/globus/belarus-summits-satellites.js','/assets/tnc/toyota.svg','/assets/tnc/volkswagen-group.svg','/assets/tnc/daimler.svg']:[])]
 },async(page,base)=>{
  const globe=page.frameLocator('#geographyGlobe');
  await globe.locator('#stage[data-natural-zones-status="ready"]').waitFor();
  await globe.getByText('Природные зоны мира',{exact:true}).click();
  await globe.locator('[data-obj="natural-zone-1"]').click();
  await globe.locator('#stage[data-flight="done"][data-selected-natural-zone="1"]').waitFor();
  assert.equal(await globe.locator('#factName').textContent(),'Влажные экваториальные леса');
  if(selectedOnly){
   const labels=JSON.parse(await globe.locator('#stage').getAttribute('data-natural-zone-labels'));
   assert(labels.length&&labels.every(label=>label==='Влажные экваториальные леса'),'Natural-zone captions must survive a cold offline upgrade');
  }
  await globe.locator('#factClose').click();
  await globe.locator('#climateBeltsPanel summary').click();
  if(!selectedOnly)await globe.locator('#climateBeltsToggle').check();
  await globe.locator('[data-climate-belt="1"]').click();
  await globe.locator('#stage[data-flight="done"][data-selected-climate-belt="1"]').waitFor();
  assert((await globe.locator('#factName').textContent()).includes('Экваториальный'));
  if(newCore.includes('graticule-v2')||selectedOnly){
   const plate=globe.locator('#groups button[data-obj]').filter({hasText:'Тихоокеанская литосферная плита'}).first();
   const group=plate.locator('xpath=ancestor::details').first();
   if(await group.getAttribute('open')===null)await group.locator('summary').click();
   await plate.click();
   await globe.locator('#stage[data-flight="done"][data-tectonic-features="1"][data-tectonic-micro-labels="0"]').waitFor();
   assert(Number(await globe.locator('#stage').getAttribute('data-tectonic-major-labels'))>0);
   if(selectedOnly)assert.equal(JSON.parse(await globe.locator('#stage').getAttribute('data-tectonic-context-labels')).length,1);
  }
  if(schoolUpgrade){
   const platform=globe.locator('#groups button[data-obj]').filter({hasText:'Индостанская платформа'}).first();
   while(await platform.locator('xpath=ancestor::details[not(@open)][last()]/summary').count())await platform.locator('xpath=ancestor::details[not(@open)][last()]/summary').click();
   await platform.click();
   await globe.locator('#stage[data-flight="done"][data-tectonic-selected="Индостанская платформа"][data-tectonic-platform-outline-labels="1"]').waitFor();
   assert.equal(await globe.locator('#factDescription a').textContent(),'Источник');
  }
  if(coalUpgrade){
   await page.goto(base+'/#nomenclature/8');
   await globe.locator('#stage[data-resource-outline=""]').waitFor();
   for(const name of ['Канско-Ачинский буроугольный бассейн','Печорский угольный бассейн',
       'Тунгусский угольный бассейн','Аппалачский угольный бассейн']){
    const row=globe.locator('#groups button[data-obj]').filter({hasText:name});
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await row.click();
    await globe.locator('#stage[data-flight="done"][data-resource-outline="'+name+'"]').waitFor();
    assert.equal(await globe.locator('#factDescription a').textContent(),'Источник');
   }
  }
  if(remarks25){
   await page.goto(base+'/#nomenclature/8');
   await globe.locator('#groups > details[data-id="1001"]').waitFor({state:'attached'});
   const region=globe.locator('#groups > details[data-id="1001"]');
   if(await region.getAttribute('open')===null)await region.locator(':scope > summary').click();
   await region.locator('.regional-section[data-region-section="2"] > summary').click();
   await region.getByRole('button',{name:/Река Муррей/}).click();
   await globe.locator('#stage[data-flight="done"][data-sourced-global-river="Муррей"]').waitFor();
   assert.match(await globe.locator('#factMeta').innerText(),/Водный режим/);
   assert.doesNotMatch(await globe.locator('#factMeta').innerText(),/Точка-ориентир/);
   await globe.locator('#factClose').click();
   await globe.locator('#search').fill('Озеро Эйр-Норт');
   await globe.getByRole('button',{name:/Озеро Эйр-Норт/}).click();
   assert.match(await globe.locator('#factMeta').innerText(),/Максимальная глубина/);
   if(remarks29){
    await globe.locator('#stage[data-flight="done"][data-active-water="Eyre North"]').waitFor();
    assert(await globe.locator('#stage').evaluate(e=>e.ownerDocument.defaultView.GLOBE_INTERMITTENT_WATER.lakes.find(f=>f.rawName==='Озеро Эйр-Норт').intermittent));
   }
  }
  await page.goto(base+'/#nomenclature/9');
  await globe.locator('#belarusProvincesControls[data-province-status="ready"]').waitFor({state:'attached'});
  const l=globe.locator('#legendPanel');if(await l.getAttribute('open')===null)await l.locator('summary').click();
  if(remarks19)assert.equal(await l.locator('input[type=checkbox]').count(),0);
  else await globe.getByRole('checkbox',{name:'Физико-географические провинции Беларуси'}).check();
  const g=globe.locator('#groups details').filter({has:globe.getByText('Белорусская Поозерская',{exact:true})});
  if(await g.getAttribute('open')===null)await g.locator('summary').click();
  await g.getByRole('button',{name:/Белорусская Поозерская/}).click();
  await globe.locator('#stage[data-flight="done"][data-selected-province="842"]').waitFor();
  assert.equal(await globe.locator('#factName').textContent(),'Белорусская Поозерская');
  if(reliefV3){
   await globe.locator('#search').fill('Витебская возвышенность');
   await globe.getByRole('button',{name:/Витебская возвышенность/}).click();
   await globe.locator('#stage[data-flight="done"][data-belarus-highland-outline="Витебская возвышенность"]').waitFor();
   await globe.locator('#search').fill('Неман');
   await globe.locator('#groups button[data-obj]').filter({has:globe.getByText('Неман',{exact:true})}).click();
   await globe.locator('#stage[data-flight="done"][data-active-water="Neman"]').waitFor();
  }
  if(gridUpgrade){
   await page.goto(base+'/#nomenclature/6');
   await globe.locator('#stage[data-graticule-visible="false"]').waitFor();
   await globe.locator('#graticulePanel > summary').click();
   await globe.locator('[data-graticule-id="north-tropic"]').click();
   await globe.locator('#stage[data-flight="done"][data-selected-graticule="north-tropic"]').waitFor();
   assert.equal(await globe.locator('#graticuleMapLabel').textContent(),'Северный тропик · 23°26′ с. ш.');
   if(remarks29){
    assert.equal(await globe.locator('#stage').getAttribute('data-base-grid-visible'),'true');
    assert(+await globe.locator('#stage').getAttribute('data-base-grid-lines')>=2);
    assert.equal(await globe.locator('#selectedKind,#selectedCoords').count(),0);
    assert(await globe.locator('#factMeta').getByText('23°26′ с. ш.',{exact:true}).isVisible());
   }
   if(remarks19){
    assert(await globe.locator('#groups #graticulePanel').count()===1);
    await globe.locator('#search').fill('Марианский желоб');
    await globe.getByRole('button',{name:/Марианский желоб/}).click();
    await globe.locator('#stage[data-flight="done"][data-pacific-outline="Марианский желоб"]').waitFor();
   }
  }
  if(part2){
   await globe.locator('#search').fill('Тихий океан');
   await globe.getByRole('button',{name:/^Тихий океан/}).click();
   await globe.locator('#stage[data-flight="done"][data-ocean-outline="Тихий океан"]').waitFor();
   if(currentsV4){
    await globe.locator('#search').fill('Гольфстрим');
    await globe.getByRole('button',{name:/Гольфстрим/}).click();
    await globe.locator('#stage[data-flight="done"][data-ocean-current="gulf-stream"]:not([data-ocean-current-arrow=""])').waitFor();
   }
   await page.goto(base+'/#nomenclature/11');
   await globe.locator('#mapMode').filter({hasText:/^Политический глобус$/}).waitFor();
   await globe.locator('#stage[data-geoeco-layer=""]').waitFor({state:'attached'});
   await globe.locator('#search').fill('Бассейн реки Конго');
   await globe.getByRole('button',{name:/Бассейн реки Конго/}).click();
   await globe.locator('#stage[data-flight="done"][data-geoeco-outline="Бассейн реки Конго"]').waitFor();
  }
 });
 console.log('PWA actual previous build -> accepted update -> cold offline: '+(coalUpgrade?7:schoolUpgrade?6:newCore.includes('graticule-v2')||selectedOnly?5:gridUpgrade?4:3)+' thematic layers and saved Meteolab passed');
}finally{await browser.close();}
