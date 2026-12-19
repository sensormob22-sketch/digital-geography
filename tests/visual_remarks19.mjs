import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
const server=await twoBuildServer(process.argv[2]||'dist',process.argv[2]||'dist');
const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const host=server.base+'/globus/';
const page=await browser.newPage({viewport:{width:1365,height:870},reducedMotion:'reduce'});
const errs=[];
page.on('pageerror',x=>{errs.push(String(x));console.error('PAGE ERROR',String(x));});
const goto=(n)=>page.goto(host+'?grade='+n);
const panel=(s)=>page.locator('summary').filter({hasText:s}).first();
const pick=(name)=>page.getByRole('button',{name}).click();
const fly=()=>page.locator('#stage[data-flight="done"]').waitFor({timeout:18000});
const log=(s)=>console.log('REMARK19',s);
try{
 await goto(6);
 assert.equal(await page.locator('#groups #graticulePanel>summary').textContent(),'Точки и линии градусной сети');
 await page.locator('#graticulePanel>summary').click();
 await page.locator('#graticulePanel button[data-graticule-id="parallel-0"]').click();
 await fly();assert.equal(await page.locator('#stage').getAttribute('data-selected-graticule'),'parallel-0');
 assert.equal(await page.locator('#stage').getAttribute('data-volcano-markers'),'0');log('grade6 degree grid inside object panel, no volcano overlays');
 await panel(/океаническое дно и тектонические структуры/i).click();
 await pick(/Тихоокеанское вулканическое/);await fly();
 assert.match(await page.locator('#stage').getAttribute('data-pacific-outline'),/кольцо/);
 await pick(/Марианский желоб/);await fly();
 assert.equal(await page.locator('#stage').getAttribute('data-pacific-outline'),'Марианский желоб');
 await panel(/^Литосфера — вулканы/).click();
 await pick(/Везувий/);await fly();
 assert(Number(await page.locator('#stage').getAttribute('data-volcano-markers'))>0);
 log('Grade6 Pacific Fire, Mariana and selection-gated volcano layer');
 await goto(7); await panel(/^Африка/).click();
 const pos=page.locator('details.group[data-id="1"] .regional-section[data-region-section="0"]');
 const rel=page.locator('details.group[data-id="1"] .regional-section[data-region-section="1"]');
 await pos.locator('summary').click();
 await pos.getByRole('button',{name:/Остров Мадагаскар/}).waitFor();
 await pos.getByRole('button',{name:/Полуостров Сомали/}).waitFor();
 await rel.locator('summary').click();
 assert.equal(await pos.evaluate(e=>e.open),false);
 await rel.getByRole('button',{name:/Килиманджаро/}).click();await fly();
 assert.equal(await pos.evaluate(e=>e.open),false);
 assert.equal(await rel.evaluate(e=>e.open),true);log('grade7 geographical group and accordion');
 await panel(/^Мировой океан/).click();
 for(const n of ['Зондский жёлоб','Чилийский жёлоб']){
  await pick(new RegExp(n));await fly();
  assert.equal(await page.locator('#stage').getAttribute('data-pacific-outline'),n);
 }
 await panel(/^Тектоническое строение Земли/).click();
 await pick(/Тихоокеанский складчатый пояс/);await fly();
 assert.equal(await page.locator('#stage').getAttribute('data-tectonic-selected'),'Тихоокеанский складчатый пояс');
 log('Grade7 trench contours and selected fold-belt render');
 await panel(/^Северная Америка/).click();
 const na=page.locator('details.group[data-id="5"] [data-region-section="0"]');
 await na.locator('summary').click();
 await na.getByRole('button',{name:/Полуостров Лабрадор/}).click();await fly();
 assert.equal(await page.locator('#stage').getAttribute('data-peninsula-outline'),'Полуостров Лабрадор');
 log('Grade7 selected Labrador Peninsula renders the traced outline');
 await goto(9);
 assert.equal(await page.locator('#legendPanel input[type=checkbox]').count(),0);
 await panel(/Рельеф.*гряда и возвышенности/).click().catch(()=>{});
 if(!await page.getByRole('button',{name:/Минская возвышенность/}).isVisible())await panel(/Рельеф.*гряда и возвышенности/).click();
 await pick(/Минская возвышенность/);await fly();
 assert((await page.locator('#factMeta').textContent()).includes('Высшая точка'));
 assert((await page.locator('#factMeta').textContent()).includes('345 м'));
 log('grade9 summit metadata');
 await panel(/^Агломерации Беларуси/).click();await pick(/Минская агломерация/);await fly();
 const stage=page.locator('#stage');
 const expected=Number(await stage.getAttribute('data-belarus-default-zoom'))*5;
 const z=Number(await stage.getAttribute('data-zoom'));
 assert(Math.abs(z-expected)<.01,JSON.stringify({z,expected}));
 const names=JSON.parse(await stage.getAttribute('data-minsk-satellites'));
 assert.deepEqual(names,[]);
 assert.equal(Number(await stage.getAttribute('data-minsk-satellite-markers')),6);
 log('grade9 Minsk 5x and six unlabelled satellite markers');
 await panel(/^Каналы Беларуси/).click();
 for(const name of ['Днепровско-Бугский канал','Августовский канал']){
  await pick(new RegExp(name));await fly();
  assert.equal(await stage.getAttribute('data-active-water'),name);
  assert(await page.locator('#canalCredit').isVisible());
 }
 log('Grade9 both sourced canal centerlines loaded and highlighted');
 await goto(10);await panel(/^Транснациональные корпорации/).click();
 for(const [name,key] of [['Toyota Motor','toyota'],['Volkswagen Group','volkswagen-group'],['Daimler','daimler']]){
  await pick(new RegExp(name));await fly();
  await page.locator('#stage[data-tnc-emblem="'+key+'"]').waitFor({state:'attached'});
 }
 log('Grade10 three TNC corporate emblems drawn');
 assert.deepEqual(errs,[]);
}finally{await browser.close();await server.close();}
