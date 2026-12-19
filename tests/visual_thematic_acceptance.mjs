/** Run the thematic and graticule suites on a built Astro dist. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { chromium } from 'playwright';
import { auditClimateBelts } from './visual_climate_belts.mjs';
import { auditNaturalZones } from './visual_natural_zones.mjs';
import { auditBelarusProvinces } from './visual_belarus_provinces.mjs';
import { auditGraticule } from './visual_graticule.mjs';
import { auditMicroplateCaptions } from './visual_microplate_captions.mjs';
import { auditSchoolPlatforms } from './visual_school_platforms.mjs';
import { globeBrowserMatrix } from './globe_browser_matrix.mjs';
// Verify the real embedded globe's paint order, not just CSS declarations.
async function auditGlobeCaption(browser,base){
 for(const [lang,width,offline] of globeBrowserMatrix()){
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   await context.addInitScript(locale=>localStorage.setItem('geo_site_lang',locale),lang);
   const page=await context.newPage();
   if(offline){
    await page.goto(base+'/');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
   }
   for(const grade of [6,7,8,9,10,11]){
    await page.goto(base+'/#nomenclature/'+grade);
    const globe=page.frameLocator('iframe#geographyGlobe');
    await globe.locator('#gradeButtons [data-grade="'+grade+'"][aria-pressed="true"]').waitFor({state:'attached'});
    const caption=globe.locator('#caption'),sub=globe.locator('#captionSub');
    await caption.waitFor();
    await sub.waitFor();
    assert.match(await caption.innerText(),{ru:/исследуй землю/i,be:/даследуй зямлю/i,en:/explore/i}[lang]);
    const state=await globe.locator('#stage').evaluate(stage=>{
     const doc=stage.ownerDocument,win=doc.defaultView;
     const hud=['#caption','#captionSub','#mapMode'].map(s=>stage.querySelector(s));
     const canvas=['#canvas','#points','#focusLayer','#gesture'].map(s=>stage.querySelector(s));
     const windows=[...new Set(hud.map(e=>e.closest('.caption')||e)),...canvas];
     const natural=windows.map(e=>e.style.pointerEvents);
     const passThrough=hud.every(e=>win.getComputedStyle(e).pointerEvents==='none');
     windows.forEach(e=>e.style.pointerEvents='auto');
     try{
      const probes=hud.map(node=>{
       const b=node.getBoundingClientRect(),stack=doc.elementsFromPoint(b.x+b.width/2,b.y+b.height/2);
       const i=stack.indexOf(node);
       return i>=0&&canvas.every(layer=>stack.indexOf(layer)>i);
      });
      const z=e=>Number(win.getComputedStyle(e).zIndex);
      const captionBox=hud[0].closest('.caption').getBoundingClientRect();
      return {passThrough,probes,separate:captionBox.bottom<hud[2].getBoundingClientRect().top,
       aboveDOM:hud.every(e=>z(e.closest('.caption')||e)>Math.max(...['#grade8MapFlag','#graticuleMapLabel','.canal-credit'].map(sel=>z(stage.querySelector(sel))))),
       selectedAbove:z(stage.querySelector('#selected'))>z(hud[2])};
     }finally{windows.forEach((e,i)=>e.style.pointerEvents=natural[i]);}
    });
    assert.deepEqual(state,{passThrough:true,probes:[true,true,true],separate:true,aboveDOM:true,selectedAbove:true},lang+'/'+width+'/'+grade);
    console.log('GLOBE_CAPTION_STACK_OK',lang,width,offline?'offline':'online',grade);
   }
  }finally{await context.close();}
 }
}

const selected=process.argv.slice(2);
const work=[
 ['caption',auditGlobeCaption],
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
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 for(const [name,fn] of work)if(!selected.length||selected.includes(name))await fn(browser,base,out);
 console.log('THEMATIC_BROWSER_TESTS_PASSED');
}finally{
 await browser?.close();
 await app.close();
}
