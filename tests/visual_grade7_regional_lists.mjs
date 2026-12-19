import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { globeBrowserMatrix } from './globe_browser_matrix.mjs';
const a=await twoBuildServer('dist','dist');
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const labels={
 ru:['Географическое положение','Тектоническое строение и рельеф','Внутренние воды','Научные станции'],
 be:['Геаграфічнае становішча','Тэктанічная будова і рэльеф','Унутраныя воды','Навуковыя станцыі'],
 en:['Geographical position','Tectonic structure and relief','Inland waters','Research stations']
};
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const m=width===390,c=await b.newContext({viewport:{width,height:m?844:900},isMobile:m,hasTouch:m});
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(({lang,origin})=>{if(location.origin===origin)localStorage.setItem('geo_site_lang',lang);},{lang,origin:a.base});
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await c.setOffline(true);}
   await p.goto(a.base+'/globus/index.html?grade=7&lang='+lang);
   assert.equal(await p.locator('#globeSidebar > :last-child').getAttribute('id'),'legendPanel');
   assert(!await p.locator('#disclaimer').isVisible());
   const payload=await p.evaluate(()=>{
    const moves={'Остров Гренландия':5,'Остров Великобритания':6,'Остров Исландия':6,'Большие Зондские острова':6,'Японские острова':6};
    const expected=window.GLOBE_CATALOG[7].map(()=>[]);
    for(const [id,[,rows]] of window.GLOBE_CATALOG[7].entries())for(const [i,row] of rows.split(';').entries()){
     const [name,,,type]=row.split('|');
     expected[id===2&&Object.hasOwn(moves,name)?moves[name]:id].push([id+'-'+i,type]);
    }
    return Array.from(document.querySelectorAll('#groups .group[data-id]')).map(g=>{
     const id=Number(g.dataset.id);
     return {id,subs:Array.from(g.querySelectorAll('.regional-section > summary'),s=>s.textContent),
       actual:Array.from(g.querySelectorAll('[data-obj]'),s=>s.dataset.obj).sort(),
       expected:expected[id]?.map(x=>x[0]).sort()||null,
       expectedPositions:expected[id]?.filter(x=>/^(Остров|Полуостров|Архипелаг)$/.test(x[1])).map(x=>x[0]).sort()||[],
       positionItems:Array.from(g.querySelectorAll('[data-region-section="0"] [data-obj]'),s=>s.dataset.obj).sort()};
    });
   });
   assert.deepEqual(payload.filter(r=>r.subs.length).map(r=>r.id).sort(),[1,3,4,5,6,7]);
   for(const g of payload){
    if(g.expected)assert.deepEqual(g.actual,g.expected);
    if(g.subs.length){
     assert.deepEqual(g.subs,labels[lang].slice(0,g.id===7?4:3));
     assert(g.expectedPositions.every(id=>g.positionItems.includes(id)),'Island, archipelago or peninsula in wrong subsection');
    }
   }
   // Query a cape and a station across closed sections; results are reachable.
   for(const [id,kind] of [['1',0],['7',3]]){
    const target=p.locator('#groups .group[data-id="'+id+'"] [data-region-section="'+kind+'"] [data-obj]').first();
    const word=await target.locator('strong').textContent();
    const objectId=await target.getAttribute('data-obj');
    await p.locator('#search').fill(word);
    const match=p.locator('#groups [data-obj="'+objectId+'"]');await match.waitFor();
    if(m)await match.tap();else await match.click();
    assert.equal(await p.locator('#selectedName').textContent(),word);
    await p.locator('#search').fill('');
   }
   await p.goto(a.base+'/globus/index.html?grade=6&lang='+lang);
   assert(!await p.locator('#disclaimer').isVisible());
   const atlas=p.locator('#groups [data-obj]').filter({hasText:lang==='be'?'Атлас':lang==='en'?'Atlas':'Атлас'}).first();
   const section=atlas.locator('xpath=ancestor::details').first();if(await section.getAttribute('open')===null)await section.locator('summary').click();
   await atlas.click();
   await p.locator('#stage[data-flight="done"]').waitFor();assert(!await p.locator('#disclaimer').isVisible());
   await p.locator('#factClose').click();await p.locator('#disclaimer').waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   console.log('GRADE7_REGION_LISTS',lang,width,offline?'offline':'online','six sections, stable inventory/search, no generic legend notes');
  }finally{await c.close();}
 }
}finally{await b.close();await a.close();}
