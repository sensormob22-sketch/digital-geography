import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer(process.argv[2]||'dist',process.argv[2]||'dist');
const b=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const width=Number(process.env.REMARKS19_WIDTH||1365),mobile=width<=480;
const context=await b.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
const p=await context.newPage(),errors=[];
p.setDefaultTimeout(22000);
p.on('pageerror',e=>errors.push(String(e)));
const loc=s=>p.locator(s);
const opened=()=>loc('#groups details[open]').count();
const markerNames=async()=>JSON.parse(await loc('#stage').getAttribute('data-catalog-pins'));
const load=async grade=>{
 console.log('grade',grade,width);
 await p.goto(a.base+'/globus/index.html?grade='+grade,{waitUntil:'domcontentloaded',timeout:65000});
 await loc('#stage[data-catalog-pins]').waitFor({state:'attached'});
 assert.equal(await opened(),0,'All lists start collapsed for Grade '+grade);
 assert.deepEqual(await markerNames(),[],'Catalogue markers start hidden for Grade '+grade);
 assert.equal(await loc('#mapMode').textContent(),grade<10?'Физический глобус':'Политический глобус');
};
const choose=async name=>{
 console.log('choose',name);
 await loc('#search').fill(name);
 const button=loc('#groups button[data-obj]').filter({has:loc('strong').filter({hasText:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')})}).first();
 if(mobile)await button.tap();else await button.click();
 await loc('#stage[data-flight="done"]').waitFor({state:'attached'});
};
try{
 for(let g=6;g<=11;g++)await load(g);
 await load(6);
 const volcano=loc('#groups details[data-id="4"]>summary');
 await volcano.click();
 assert.deepEqual(await markerNames(),[],'Opening a volcano list does not activate any markers');
 await choose('Килиманджаро');
 const height=await loc('#factMeta dd').last().textContent();
 assert.equal(height.replace(/\D/g,''),'5895');
 assert.equal(await loc('#selectedName').textContent(),'Килиманджаро ('+height+')');
 assert((await markerNames()).includes('Везувий'));
 assert(!(await markerNames()).includes('Гималаи'));
 await choose('Байкал');
 assert.equal(await loc('#stage').getAttribute('data-volcano-markers'),'0');
 assert(!((await markerNames()).includes('Везувий')));
 assert.equal((await loc('#factMeta dd').last().textContent()).replace(/\D/g,''),'1642');
 for(const ocean of ['Тихий океан','Северный Ледовитый океан','Атлантический океан','Индийский океан']){
  await choose(ocean);
  await loc('#stage[data-ocean-outline="'+ocean+'"]').waitFor({state:'attached'});
 }
 await load(7);
 const climate=loc('#climateBeltsPanel');
 await climate.locator('summary').click();
 assert.equal(await loc('#climateBeltsControls').getAttribute('data-active'),'false');
 await climate.locator('[data-climate-belt="1"]').click();
 await loc('#climateBeltsControls[data-active="true"]').waitFor({state:'attached'});
 await choose('Пустыня Сахара');
 assert.equal(await loc('#climateBeltsControls').getAttribute('data-active'),'false');
 await load(9);
 assert.equal(await loc('#belarusLayersControls').getAttribute('data-relief'),'true');
 await choose('Жлобинская седловина');
 await loc('#stage[data-belarus-tectonic-outlines="9"]').waitFor({state:'attached'});
 assert.match(await loc('#belarusTectonicControls .saddle').evaluate(e=>getComputedStyle(e).backgroundImage),/repeating-linear-gradient/);
 await choose('Днепр');
 assert.equal(await loc('#stage').getAttribute('data-belarus-tectonic-outlines'),'0');
 assert.equal(await loc('#belarusLayersControls').getAttribute('data-relief'),'true');
 assert((await markerNames()).includes('Березина'));
 assert(!(await markerNames()).includes('Гора Дзержинская'));
 await load(11);
 await choose('Аральское море');
 assert.equal(await loc('#mapMode').textContent(),'Физический глобус');
 for(const [name,mode] of [['Река Ганг','river'],['Исландская вулканическая зона','lines'],['Бассейн реки Конго','area'],['Карьер Чукикамата','area']]){
  await choose(name);
  await loc('#stage[data-geoeco-geometry="'+mode+'"]').waitFor({state:'attached'});
  assert.equal(await loc('#stage').getAttribute('data-geoeco-outline'),name);
 }
 await choose('Большое тихоокеанское мусорное пятно');
 assert.equal(await loc('#mapMode').textContent(),'Физический глобус');
 await loc('#stage[data-geoeco-geometry=marker]').waitFor({state:'attached'});
 await loc('#factClose').click();
 await loc('#factPanel').waitFor({state:'hidden'});
 // Clearing the Canvas publishes marker state on the next animation frame.
 await loc('#stage[data-catalog-pins="[]"][data-geoeco-geometry=""]').waitFor({state:'attached'});
 assert.deepEqual(await markerNames(),[]);
 assert.equal(await loc('#mapMode').textContent(),'Политический глобус');
 assert.deepEqual(errors,[]);
 console.log('REMARK19_PART2_DISPLAY_OK',width);
}finally{await b.close();await a.close();}
