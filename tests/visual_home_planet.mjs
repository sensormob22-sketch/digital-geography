/** Test the welcome hero's rendered planet, not merely its orbit rings. */
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';

export async function auditHomePlanet(browser,base){
 for(const [width,height] of [[1365,900],[390,844]]){
  const mobile=width<600;
  for(const reducedMotion of ['no-preference','reduce']){
   const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion});
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    const photo=page.waitForResponse(response=>response.url().endsWith('/globus/relief-nasa-8192.jpg'));
    await page.goto(base+'/#home');
    assert((await photo).ok(),'The desktop/mobile planet texture must load');
    const earth=page.locator('.home-earth');
    await earth.scrollIntoViewIfNeeded();
    await page.evaluate(async()=>{
     const image=new Image();image.src='./globus/relief-nasa-8192.jpg';await image.decode();
    });
    // Freeze only the other animated decorations so a pixel change proves
    // motion of the mapped surface rather than an orbit, dot, or floating label.
    await page.addStyleTag({content:'.home-orbit,.home-point,.home-floating{animation-play-state:paused!important}'});
    const capture=async()=>await sharp(await earth.screenshot())
     .extract({left:65,top:65,width:70,height:70}).removeAlpha().raw().toBuffer();
    const transform=()=>earth.evaluate(el=>{
     const tx=getComputedStyle(el,'::before').transform;
     return tx==='none'?0:new DOMMatrixReadOnly(tx).m41;
    });
    if(reducedMotion==='reduce'){
     // Chromium can initially rasterize the already decoded JPEG at a lower
     // sampling quality, then sharpen the same stationary image. Prime the
     // actual compositor before measuring pixel motion, without disabling spin.
     assert.equal(await earth.evaluate(el=>getComputedStyle(el,'::before').animationName),'none');
     await capture();
     await page.waitForTimeout(600);
    }
    const first=await transform(),before=await capture();
    await page.waitForTimeout(600);
    const second=await transform(),after=await capture();
    const different=before.filter((value,index)=>Math.abs(value-after[index])>5).length;
    if(reducedMotion==='reduce'){
     assert.equal(first,0);assert.equal(second,0);
     assert.equal(different,0,'Reduced motion must keep the actual Earth pixels still');
    }else{
     assert(Math.abs(second-first)>8,'Planet surface must visibly translate with desktop and mobile settings');
     assert(different>300,'Planet screenshot is static even though the CSS transform changes');
     const cycle=await earth.evaluate(async el=>{
      const animation=el.getAnimations({subtree:true}).find(a=>a.animationName==='home-spin');
      if(!animation)return null;
      animation.pause();await animation.ready;
      const duration=animation.effect.getTiming().duration;
      const x=()=>{const t=getComputedStyle(el,'::before').transform;return t==='none'?0:new DOMMatrixReadOnly(t).m41;};
      animation.currentTime=0;const start=x();
      animation.currentTime=duration-.01;const end=x();
      return {delta:start-end,width:el.getBoundingClientRect().width};
     });
     assert(cycle&&Math.abs(cycle.delta-cycle.width*2)<.01,'One spin must end exactly one visible texture period from its start');
    }
    assert.deepEqual(errors,[]);
    console.log('HOME_PLANET_OK',width,reducedMotion,different);
   }finally{await context.close();}
  }
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dist=process.argv[2]||'dist',app=await twoBuildServer(dist,dist);
 let browser;
 try{
  browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
  await auditHomePlanet(browser,app.base);
 }finally{await browser?.close();await app.close();}
}
