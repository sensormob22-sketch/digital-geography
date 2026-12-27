/* Reusable hosted regression and standalone browser test for circular power-plant markers. */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import {localizedGlobe} from './globe_browser_matrix.mjs';

const cases = [
 { lang:'ru', width:1365, labels:['Гидроэлектростанции (ГЭС)','Атомные электростанции (АЭС)','Тепловые электростанции (ТЭС)','Электростанции на альтернативных источниках энергии'] },
 { lang:'en', width:390, labels:['Hydroelectric power stations','Nuclear power stations','Thermal power stations','Alternative-energy power stations'] },
 { lang:'be', width:1365, labels:['Гідраэлектрастанцыі (ГЭС)','Атамныя электрастанцыі (АЭС)','Цеплавыя электрастанцыі (ЦЭС)','Электрастанцыі на альтэрнатыўных крыніцах энергіі'] },
];
const rgb = [[19,93,183],[0,0,0],[189,30,40],[20,118,74]];
const types = ['hydro','nuclear','thermal','alternative'];
const hydro = 'ГЭС «Три ущелья»', nuclear = 'АЭС «Касивадзаки-Карива»', itaipu = 'ГЭС «Итайпу»';
const hosts = {
 ru:{[hydro]:'Китай',[nuclear]:'Япония',[itaipu]:'Бразилия и Парагвай'},
 be:{[hydro]:'Кітай',[nuclear]:'Японія',[itaipu]:'Бразілія і Парагвай'},
 en:{[hydro]:'China',[nuclear]:'Japan',[itaipu]:'Brazil and Paraguay'}
};

export async function auditPowerPlantMarkers(browser, base, filter = null) {
 assert(!filter || cases.some(c=>c.lang===filter),'Unknown browser variant: '+filter);
 for(const {lang,width,labels} of cases.filter(c=>!filter||c.lang===filter)){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.addInitScript(locale=>{
    localStorage.setItem('geo_site_lang',locale);
    const {clearRect,fillText}=CanvasRenderingContext2D.prototype;
    window.pointLabels=[];
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
     if(this.canvas.id==='labelLayer')window.pointLabels=[];
     return clearRect.apply(this,args);
    };
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,maxWidth){
     if(this.canvas.id==='labelLayer')window.pointLabels.push({text,x,y,w:Math.min(this.measureText(text).width,maxWidth??Infinity)});
     return fillText.apply(this,arguments);
    };
   },lang);
   if(mobile){
    await page.goto(base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>!!await caches.match(new URL('globus/power-plant-markers.js',location.href))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/10');
   const globe=await localizedGlobe(page,10,lang);
   const legend=globe.locator('#legendPanel'),stage=globe.locator('#stage');
   const entries=legend.locator('[data-power-plant-kind]');
   assert.equal(await entries.count(),0,'Unselected globe must not show the power-plant legend');
   async function checkActiveLegend(){
    if(await legend.getAttribute('open')===null)await legend.locator(':scope > summary').click();
    assert.deepEqual(await entries.evaluateAll(rows=>rows.map(el=>el.dataset.powerPlantKind)),types);
    assert.deepEqual(await entries.locator('span').allTextContents(),labels);
    assert.equal(await entries.locator('a').count(),0);
    for(let i=0;i<types.length;i++){
     const canvas=entries.nth(i).locator('canvas');
     const icon=await canvas.evaluate((el,target)=>{
      const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
      let bolt=0,white=0;
      for(let j=0;j<data.length;j+=4){
       if(data[j+3]!==255)continue;
       if(data[j]===target[0]&&data[j+1]===target[1]&&data[j+2]===target[2])bolt++;
       if(data[j]===255&&data[j+1]===255&&data[j+2]===255)white++;
      }
      const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
      return {bolt,white,width:rect.width,height:rect.height,cssWidth:css.width,cssHeight:css.height};
     },rgb[i]);
     assert(icon.bolt>24&&icon.white>250,JSON.stringify(icon));
     assert.deepEqual([icon.cssWidth,icon.cssHeight],['22px','22px'],JSON.stringify(icon));
     // DOMRect uses floating-point coordinates; allow one Chromium layout unit.
     assert([icon.width,icon.height].every(size=>Math.abs(size-22)<=1/64),JSON.stringify(icon));
    }
    await legend.locator(':scope > summary').click();
   }
   async function pick(name,groupPrefix=null){
    const text=await stage.evaluate((el,{name,lang})=>el.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(name,lang),{name,lang});
    await globe.locator('#search').fill(text);
    let list=globe.locator('#groups details.group');
    if(groupPrefix)list=list.filter({has:globe.locator('summary').filter({hasText:groupPrefix})});
    const row=list.locator('button.place').filter({has:globe.getByText(text,{exact:true})}).first();
    const group=row.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await row.click();
    await globe.locator('#stage[data-flight="done"]').waitFor({timeout:30000});
    const suffix=hosts[lang][name],expected=suffix?text+' ('+suffix+')':text;
    const factName=globe.locator('#factName');
    assert.equal(await factName.textContent(),expected);
    assert(await factName.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Card title must not clip horizontally');
    const selected=await globe.locator('#selectedName').textContent();
    if(suffix)assert.equal(selected,expected);
    else assert(selected===text||selected.startsWith(text+' ('),'Country rows may carry a thematic value');
    await stage.evaluate(el=>new Promise(resolve=>el.ownerDocument.defaultView.requestAnimationFrame(resolve)));
    if(suffix){
     const paint=await stage.evaluate(el=>({width:el.getBoundingClientRect().width,lines:el.ownerDocument.defaultView.pointLabels}));
     assert.equal(paint.lines.map(l=>l.text).join(' '),expected,'Full country suffix must be drawn on the globe');
     assert(paint.lines.every(l=>l.x>=0&&l.x+l.w<=paint.width),'Canvas marker label must fit the viewport');
     if(lang==='en'&&name===nuclear)assert(paint.lines.length>1,'Long station title should wrap, not ellipsize');
    }
    return expected;
   }
   async function measureMarker(target){
    return await globe.locator('#points').evaluate((el,color)=>{
     const size=20,x=Math.floor(el.width/2)-size/2,y=Math.floor(el.height/2)-size/2;
     const data=el.getContext('2d').getImageData(x,y,size,size).data;
     let bolt=0,white=0;
     for(let i=0;i<data.length;i+=4){
      if(data[i+3]!==255)continue;
      if(data[i]===color[0]&&data[i+1]===color[1]&&data[i+2]===color[2])bolt++;
      if(data[i]===255&&data[i+1]===255&&data[i+2]===255)white++;
     }
     return {bolt,white};
    },target);
   }
   async function checkMapIcon(target){
    const sample=await measureMarker(target);
    assert(sample.bolt>=6&&sample.white>=100,'Station symbol not rendered at its geographic marker: '+JSON.stringify(sample));
   }
   const first=await pick(hydro);await checkMapIcon(rgb[0]);
   await checkActiveLegend();
   if(lang==='ru'){
    const gesture=globe.locator('#gesture');
    const size=await gesture.evaluate(el=>({width:el.clientWidth,height:el.clientHeight}));
    await stage.evaluate(el=>{
     el.dataset.testStationRefocus='false';
     const watch=new MutationObserver(records=>{
      if(records.some(r=>r.oldValue==='out')){el.dataset.testStationRefocus='true';watch.disconnect();}
     });
     watch.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['data-flight']});
    });
    await gesture.click({position:{x:size.width/2,y:size.height/2}});
    await globe.locator('#stage[data-test-station-refocus="true"][data-flight="done"]').waitFor();
    assert.equal(await globe.locator('#factName').textContent(),first,'Clicking the visible marker must select the station');
    await globe.locator('#factClose').click();
    await globe.locator('#factPanel').waitFor({state:'hidden'});
    assert.equal(await entries.count(),0,'Closing the selection must turn off the thematic legend');
    const cleared=await measureMarker(rgb[0]);
    assert(cleared.bolt<6 || cleared.white<100,'The selection-scoped marker must not remain after close');
   }
   await pick(nuclear);await checkMapIcon(rgb[1]);
   if(lang==='ru'||mobile){await pick(itaipu);await checkMapIcon(rgb[0]);}
   if(lang==='ru'){
    await pick('Китай','солнечная электроэнергетика');
    assert.equal(await entries.count(),0,'A country ranking must not show the power-plant legend');
    const sample=await measureMarker(rgb[3]);
    assert.equal(sample.bolt,0,'A country ranking is not a power station');
   }
   assert.deepEqual(errors,[]);
   console.log('POWER_PLANT_MARKERS_OK',lang,width,mobile?'offline':'online');
  }finally{await context.close();}
 }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const base=process.argv[2];assert(base,'A local Astro build URL is required');
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 try{await auditPowerPlantMarkers(browser,base,process.env.POWER_MARKER_TEST_LANG);}finally{await browser.close();}
}
