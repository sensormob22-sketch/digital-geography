import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {globeBrowserMatrix} from './globe_browser_matrix.mjs';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const names={ru:['Общая протяжённость','Водный режим','Точка-ориентир','Площадь водной поверхности','Максимальная глубина'],be:['Агульная працягласць','Водны рэжым','Кропка-арыенцір','Плошча воднай паверхні','Максімальная глыбіня'],en:['Total length','Flow regime','Reference point','Surface area','Maximum depth']};
const cases=[
 [6,'Конго','river'],[6,'Муррей','river'],[6,'Янцзы','river'],[6,'Байкал','lake'],[6,'Мертвое море','lake'],
 [7,'Река Муррей','river'],[7,'Озеро Чад','lake'],[7,'Великие озёра','group'],
 [8,'Янцзы','river'],[8,'Женевское озеро','lake'],
 [9,'Вилия','river'],[9,'Нарочь','lake'],
 [11,'Река Ганг','river'],[11,'Аральское море','lake'],[11,'Бассейн реки Конго','other']
];
try{
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width<600,c=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});c.setDefaultTimeout(60000);
  try{
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(lang=>localStorage.setItem('geo_site_lang',lang),lang);
   if(offline){await p.goto(a.base+'/');await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);}
   let prev=0;
   for(const [grade,name,kind] of cases){
    if(prev!==grade){await p.goto(a.base+'/globus/index.html?grade='+grade);await p.waitForFunction(()=>document.documentElement.dataset.geodata==='50m'&&document.getElementById('status').hidden);}
    prev=grade;
    const local=await p.evaluate(([n,l])=>window.GLOBE_TRANSLATIONS.name(n,l),[name,lang]);
    await p.locator('#search').fill(local);
    const button=p.locator('#groups button[data-obj]').filter({has:p.getByText(local,{exact:true})});
    assert.equal(await button.count(),1,name);
    await (mobile?button.tap():button.click());
    assert.equal(await p.locator('#factName').textContent(),local);
    const rows=await p.locator('#factMeta dt').allTextContents(),k=names[lang];
    if(kind==='river'){
     assert(rows.includes(k[0])&&rows.includes(k[1]),name+' '+rows);assert(!rows.includes(k[2]),name+' still has anchor row');
     for(const label of k.slice(0,2)){const row=p.locator('#factMeta dt').filter({hasText:label}).locator('xpath=following-sibling::dd[1]');assert((await row.innerText()).length>5);}
     assert(await p.locator('#factMeta dd a[href^="https://"]').count()>0);
    }else if(kind==='lake'){assert(rows.includes(k[3])&&rows.includes(k[4]),name+' '+rows);assert.equal(rows.filter(x=>x===k[3]).length,1);assert.equal(rows.filter(x=>x===k[4]).length,1);}
    else if(kind==='group')assert(!rows.includes(k[4]),'No invented group depth');
    else assert(!rows.includes(k[0])&&!rows.includes(k[1]),'Basin not a river: '+name);
    if(grade===11)assert((await p.locator('#factDescription').innerText()).length>0,'Ecological description remains for '+name);
   }
   assert.deepEqual(errors,[]);
   console.log('HYDRO_FACTS_BROWSER',lang,width,offline?'offline':'online',cases.length);
  }finally{await c.close();}
 }
}finally{await browser.close();await a.close();}
