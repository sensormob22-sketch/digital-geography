/** Run the thematic and graticule suites on a built Astro dist. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { chromium, webkit } from 'playwright';
import { auditClimateBelts } from './visual_climate_belts.mjs';
import { auditNaturalZones } from './visual_natural_zones.mjs';
import { auditBelarusProvinces } from './visual_belarus_provinces.mjs';
import { auditGraticule } from './visual_graticule.mjs';
import { auditMicroplateCaptions } from './visual_microplate_captions.mjs';
import { auditIntegrationParity } from './visual_integration_parity.mjs';
import { auditSchoolPlatforms } from './visual_school_platforms.mjs';
import { globeBrowserMatrix, localizedGlobe } from './globe_browser_matrix.mjs';
// Verify the real embedded globe's paint order, not just CSS declarations.
async function auditGlobeCaption(browser,base){
 const cases=process.env.GLOBE_QA_SMALL==='1'?['ru','be','en'].map(lang=>[lang,320,false]):globeBrowserMatrix();
 for(const [lang,width,offline] of cases){
  const mobile=width<600;
  const context=await browser.newContext({viewport:{width,height:width===320?568:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  try{
   await context.addInitScript(locale=>{
    localStorage.setItem('geo_site_lang',locale);
    window.mapTextByLayer={};
    const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText;
    proto.clearRect=function(...args){
     if(['points','labelLayer'].includes(this.canvas.id))window.mapTextByLayer[this.canvas.id]=[];
     return clear.apply(this,args);
    };
    proto.fillText=function(text,...args){
     if(['points','labelLayer'].includes(this.canvas.id)){
      (window.mapTextByLayer[this.canvas.id]??=[]).push(String(text));
     }
     return fill.call(this,text,...args);
    };
   },lang);
   const page=await context.newPage();
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
   }
   for(const grade of [6,7,8,9,10,11]){
    if(grade===9){
     // The public navigation helper renders synchronously. Then the browser
     // may deliver both history events while the iframe's request is pending.
     const retained=await page.evaluate(()=>{
      const previous=document.querySelector('#geographyGlobe');
      window.GeographySite.navigate('nomenclature',9);
      const frame=document.querySelector('#geographyGlobe');
      window.dispatchEvent(new PopStateEvent('popstate'));
      const during=document.querySelector('#geographyGlobe');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      return previous===frame&&frame===during&&frame===document.querySelector('#geographyGlobe')&&frame?.isConnected;
     });
     assert(retained,'Grade changes and repeated history events must retain one iframe browsing context');
    }
    await page.goto(base+'/#nomenclature/'+grade);
    const globe=await localizedGlobe(page,grade,lang);
    const stageLocator=globe.locator('#stage');
    const expectCleanMap=async()=>{
     await globe.locator('#stage[data-catalog-pins="[]"][data-marker-label=""][data-volcano-markers="0"]').waitFor({state:'attached'});
     const rendered=await stageLocator.evaluate(stage=>{
      const win=stage.ownerDocument.defaultView;
      const hidden=['#points','#focusLayer','#labelLayer'].every(selector=>win.getComputedStyle(stage.querySelector(selector)).visibility==='hidden');
      return {hidden,flagHidden:stage.querySelector('#grade8MapFlag').hidden,labelHidden:stage.querySelector('#graticuleMapLabel').hidden,
       tectonic:stage.dataset.tectonicFeatures,provinces:stage.dataset.provinceOutlines,deposits:stage.dataset.belarusDepositAreas,
       water:stage.dataset.waterHighlight,region:stage.dataset.belarusRegion,climate:stage.dataset.selectedClimateBelt};
     });
     assert.deepEqual(rendered,{hidden:true,flagHidden:true,labelHidden:true,tectonic:'0',provinces:'0',deposits:'0',water:'none',region:'',climate:''},
      'No thematic layer, symbols, or contours before selection or after reset: '+lang+'/'+width+'/'+grade);
    };
    await expectCleanMap();
    const baseGrid=async()=>{
     return stageLocator.evaluate(stage=>{
      const layer=stage.querySelector('#baseGrid'),labels=stage.querySelector('#gridEdgeLabels');
      const pixels=canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===3&&v>0);
      return {enabled:stage.dataset.baseGridVisible==='true',lines:+stage.dataset.baseGridLines,labels:JSON.parse(stage.dataset.baseGridLabels||'[]'),
       interval:JSON.parse(stage.dataset.baseGridStep||'null'),linePixels:pixels(layer),labelPixels:pixels(labels),
       width:layer.clientWidth,height:layer.clientHeight};
     });
    };
    await globe.locator('#stage[data-base-grid-visible="'+(grade<=9?'true':'false')+'"]').waitFor({state:'attached'});
    const initialGrid=await baseGrid();
    assert.equal(initialGrid.enabled,grade<=9);
    assert.equal(initialGrid.linePixels,grade<=9);assert.equal(initialGrid.labelPixels,grade<=9);
    if(grade<=9){
     assert(initialGrid.lines>=2&&initialGrid.labels.length>=2);
     assert(initialGrid.labels.every(a=>a.text.includes('°')&&a.x>=0&&a.x<initialGrid.width&&a.y>=0&&a.y<=initialGrid.height));
     for(let i=0;i<3;i++)await (mobile?globe.locator('#plus').tap():globe.locator('#plus').click());
     await stageLocator.evaluate(e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const zoomed=await baseGrid();
     assert(zoomed.linePixels&&zoomed.labelPixels&&zoomed.interval[0]<initialGrid.interval[0],JSON.stringify({initialGrid,zoomed}));
     await globe.locator('#gesture').press('ArrowRight');
     await stageLocator.evaluate(e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const rotated=await baseGrid();
     assert(rotated.linePixels&&rotated.labelPixels&&JSON.stringify(rotated.labels)!==JSON.stringify(zoomed.labels),'Grid updates with rotation');
     await (mobile?globe.locator('#reset').tap():globe.locator('#reset').click());
     await expectCleanMap();
    }else assert(!initialGrid.labels.length&&!initialGrid.lines);
    const sub=globe.locator('#captionSub');
    assert.equal(await globe.locator('#caption').count(),0);
    await sub.waitFor();
    assert.match(await sub.innerText(),{ru:/выберите объект/i,be:/выберы аб’ект/i,en:/pick an object/i}[lang]);
    const hint=globe.locator('#hint');
    if(mobile)assert(await hint.isHidden(),'Mobile guide must be hidden');
    else{assert(await hint.isVisible());assert.match(await hint.innerText(),{ru:/перетаскивайте/i,be:/перацягвайце/i,en:/drag to rotate/i}[lang]);}
    const control=grade===6
     ?globe.locator('#groups button.place').filter({hasText:{ru:'Берингов пролив',be:'Берынгаў праліў',en:'Bering Strait'}[lang]}).first()
     :globe.locator('#groups button.place').first();
    for(const group of await control.locator('xpath=ancestor::details').all()){
     if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();
    }
    await (mobile?control.tap():control.click());
    await globe.locator('#selected:not([hidden])').waitFor();
    await globe.locator('#stage[data-flight="done"]').waitFor();
    await stageLocator.scrollIntoViewIfNeeded();
    const state=await stageLocator.evaluate(stage=>{
     const doc=stage.ownerDocument,win=doc.defaultView;
     const hud=['#captionSub','#mapMode','#hint','#selected'].map(s=>stage.querySelector(s));
     const canvas=['#canvas','#baseGrid','#points','#focusLayer','#gridEdgeLabels','#labelLayer','#gesture'].map(s=>stage.querySelector(s));
     const mobileLayout=win.matchMedia('(max-width:970px)').matches;
     const visibleHud=hud.filter(node=>win.getComputedStyle(node).display!=='none');
     const windows=[...new Set(visibleHud.map(e=>e.closest('.caption')||e)),...canvas];
     const natural=windows.map(e=>e.style.pointerEvents);
     const passThrough=hud.every(e=>win.getComputedStyle(e).pointerEvents==='none');
     windows.forEach(e=>e.style.pointerEvents='auto');
     try{
      const probes=visibleHud.map(node=>{
       const b=node.getBoundingClientRect(),stack=doc.elementsFromPoint(b.x+b.width/2,b.y+b.height/2);
       const i=stack.indexOf(node);
       return i>=0&&canvas.filter(layer=>win.getComputedStyle(layer).visibility!=='hidden').every(layer=>stack.indexOf(layer)>i);
      });
      const z=e=>Number(win.getComputedStyle(e).zIndex);
      const captionBox=hud[0].getBoundingClientRect();
      const [mode,hint,card]=hud.slice(1).map(node=>node.getBoundingClientRect());
      const rect=stage.getBoundingClientRect();
      const transparent=hud.every(e=>{
       const style=win.getComputedStyle(e);
       return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.backgroundImage==='none'
        &&style.borderTopWidth==='0px'&&style.outlineWidth==='0px'&&style.boxShadow==='none';
      });
      return {passThrough,probes,transparent,hintVisible:hint.height>0,separate:captionBox.bottom<=mode.top&&(mobileLayout||mode.bottom<=hint.top),
       placement:mobileLayout?Math.abs(card.left-captionBox.left)<1&&Math.abs(rect.bottom-card.bottom-(win.matchMedia('(max-width:570px)').matches?8:12))<=1&&card.top>mode.bottom:hint.bottom<=card.top&&card.top-hint.bottom<=9&&Math.abs(hint.left-card.left)<1&&card.top-rect.top<145,
       upper:captionBox.top-rect.top<20&&mode.top-rect.top<75&&(mobileLayout||hint.top-rect.top<110),
       aboveDOM:hud.every(e=>z(e.closest('.caption')||e)>Math.max(...['#grade8MapFlag','#graticuleMapLabel','#labelLayer'].map(sel=>z(stage.querySelector(sel))))),
       selectedAbove:z(hud[3])>z(hud[1]),
       geographicOrder:z(stage.querySelector('#labelLayer'))>Math.max(...['#canvas','#baseGrid','#points','#focusLayer','#gridEdgeLabels','#grade8MapFlag'].map(sel=>z(stage.querySelector(sel)))),
       noCreditsOnMap:!stage.querySelector('#mapCredits,#canalCredit,#highlandCredit,#indoLandformCredit,#pacificCredit,#transsibCredit')};
     }finally{windows.forEach((e,i)=>e.style.pointerEvents=natural[i]);}
    });
    assert.deepEqual(state,{passThrough:true,probes:mobile?[true,true,true]:[true,true,true,true],transparent:true,hintVisible:!mobile,separate:true,placement:true,upper:true,aboveDOM:true,selectedAbove:true,geographicOrder:true,noCreditsOnMap:true},lang+'/'+width+'/'+grade);
    const reset=globe.locator('#reset');
    await (mobile?reset.tap():reset.click());
    await globe.locator('#selected[hidden]').waitFor({state:'attached'});
    await expectCleanMap();
    // Actual area/line and actual point in each grade; no selection card type or anchor on either layout.
    const coordinateExamples={6:['Африка','Килиманджаро'],7:['Остров Мадагаскар','Килиманджаро'],
     8:['Бразилия','Дуйсбург'],9:['Днепр','Минск'],10:['Китай','Порт Сингапур'],
     11:['Канада','Штаб-квартира ООН']};
    for(const rawName of coordinateExamples[grade]){
     const localizedName=await stageLocator.evaluate((stage,{rawName,lang})=>stage.ownerDocument.defaultView.GLOBE_TRANSLATIONS.name(rawName,lang),{rawName,lang});
     const candidate=globe.locator('#groups button.place').filter({has:globe.locator('strong').filter({hasText:new RegExp('^'+localizedName.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')+'$')})}).first();
     for(const group of await candidate.locator('xpath=ancestor::details').all()){
      if(await group.getAttribute('open')===null)await group.locator(':scope > summary').click();
     }
     await (mobile?candidate.tap():candidate.click());
     await globe.locator('#selected:not([hidden])').waitFor();
     await globe.locator('#stage[data-flight="done"]').waitFor();
     const paint=await stageLocator.evaluate(e=>e.ownerDocument.defaultView.mapTextByLayer);
     assert(!(paint.points||[]).some(t=>/\p{L}{2}/u.test(t)),'Geographic names must not be painted on the geometry canvas: '+JSON.stringify(paint));
     assert((paint.labelLayer||[]).some(t=>/\p{L}{2}/u.test(t)),lang+'/'+width+'/'+grade+'/'+rawName+' actual foreground label');
     assert.equal(await globe.locator('#selectedCoords,#selectedKind').count(),0,lang+'/'+width+'/'+grade+'/'+rawName+' no HUD anchor/type');
     assert((await globe.locator('#factKind').textContent()).trim());
     const isPhysical=(await globe.locator('#mapMode').textContent())===({ru:'Физический глобус',be:'Фізічны глобус',en:'Physical globe'}[lang]);
     const selectedGrid=await baseGrid();
     assert.equal(selectedGrid.enabled,isPhysical);
     assert.equal(selectedGrid.linePixels,isPhysical,lang+'/'+width+'/'+grade+'/'+rawName+' grid backing store must fully clear on political mode');
     if(!isPhysical)assert(!selectedGrid.labelPixels&&!selectedGrid.lines&&!selectedGrid.labels.length);
     await (mobile?reset.tap():reset.click());
     await expectCleanMap();
    }
    console.log('GLOBE_CAPTION_STACK_OK',lang,width,offline?'offline':'online',grade);
   }
  }finally{await context.close();}
 }
}

const selected=process.argv.slice(2);
const work=[
 ['caption',auditGlobeCaption],
 ['integration-parity',auditIntegrationParity],
 ['graticule',auditGraticule],
 ['tectonic-labels',auditMicroplateCaptions],
 ['school-platforms',auditSchoolPlatforms],
 ['climate',auditClimateBelts],
 ['zones',auditNaturalZones],
 ['provinces',(browser,base)=>auditBelarusProvinces(browser,base)]
];
assert(selected.every(name=>work.some(([key])=>key===name)), 'Unknown thematic suite');
const out='visual-output';
const app=await twoBuildServer('dist','dist');
const base=app.base;
let browser;
try{
 await mkdir(out,{recursive:true});
 browser=process.env.GLOBE_QA_WEBKIT==='1'?await webkit.launch():await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 for(const [name,fn] of work)if(!selected.length||selected.includes(name))await fn(browser,base,out);
 console.log('THEMATIC_BROWSER_TESTS_PASSED');
}finally{
 await browser?.close();
 await app.close();
}
