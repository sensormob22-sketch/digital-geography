/** Two-real-build PWA update gate. Import runUpgrade(browser, paths, verifyCandidate). */
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
export async function twoBuildServer(oldDir,newDir) {
  let root=resolve(oldDir);
  const errors=[];
  const server=createServer(async(req,res)=>{
    try{
      const p=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
      let file=resolve(root,'.'+p);
      if(!file.startsWith(root+sep)&&file!==root){res.writeHead(403).end();return;}
      if((await stat(file)).isDirectory())file=resolve(file,'index.html');
      res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
      res.end(await readFile(file));
    }catch{errors.push(req.url);res.writeHead(404).end();}
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  return {base:'http://127.0.0.1:'+server.address().port,errors,
    switch:()=>{root=resolve(newDir);}, close:()=>new Promise(done=>server.close(done))};
}
const cacheNames=page=>page.evaluate(async()=>await caches.keys());
const workerState=page=>page.evaluate(async()=>({
  controlled:!!navigator.serviceWorker.controller,
  waiting:!!(await navigator.serviceWorker.getRegistration())?.waiting,
}));
export async function runUpgrade(browser,paths,verifyCandidate){
  assert(paths.oldDir&&paths.newDir&&paths.oldCore&&paths.newCore&&paths.candidateAssets?.length);
  assert.notEqual(paths.oldCore,paths.newCore,'Need distinct SW releases');
  assert.equal(typeof verifyCandidate,'function','Require the three-layer interaction assertions');
  const app=await twoBuildServer(paths.oldDir,paths.newDir);
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  context.on('page',p=>p.on('pageerror',e=>errors.push(String(e))));
  const page=await context.newPage();
  const work=app.base+'/works/9/3/index.html';
  try {
    await page.goto(app.base+'/');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert((await cacheNames(page)).includes(paths.oldCore));
    assert(!(await cacheNames(page)).includes(paths.newCore));
    assert(!(await page.evaluate(async url=>!!await caches.match(url),work)));
    // Save with the actual page button if visible, otherwise the public
    // worker operation. Never seed CacheStorage from test code.
    const save=page.locator('[data-offline-action="save"]').first();
    if(await save.isVisible())await save.click();
    else await page.evaluate(()=>new Promise((resolve,reject)=>{
      const {port1,port2}=new MessageChannel();
      const timeout=setTimeout(()=>reject(Error('Meteolab download did not reply')),8000);
      port1.onmessage=e=>{clearTimeout(timeout);e.data?.downloaded?resolve():reject(Error('Meteolab download failed'));};
      navigator.serviceWorker.controller.postMessage({type:'CACHE_WORK'},[port2]);
    }));
    await page.waitForFunction(async url=>!!await caches.match(url),work);
    const epoch=await page.evaluate(()=>performance.timeOrigin);
    app.switch();
    await page.evaluate(async()=>{(await navigator.serviceWorker.getRegistration()).update();});
    await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);
    assert((await workerState(page)).controlled);
    assert.equal(await page.evaluate(()=>performance.timeOrigin),epoch,'Old page must not reload before confirmation');
    await page.locator('#updateAppButton').click();
    await page.waitForFunction(async ({epoch,oldCore,newCore})=>{
      if(performance.timeOrigin===epoch||document.readyState!=='complete'||!window.GeographyPWA||
        !navigator.serviceWorker.controller)return false;
      const registration=await navigator.serviceWorker.getRegistration();
      const names=await caches.keys();
      return !!registration?.active&&!registration.waiting&&names.includes(newCore)&&!names.includes(oldCore);
    },{epoch,oldCore:paths.oldCore,newCore:paths.newCore});
    await context.setOffline(true);
    await page.close();
    const cold=await context.newPage();
    await cold.goto(app.base+'/#nomenclature/7');
    assert((await workerState(cold)).controlled);
    for(const asset of paths.candidateAssets)
      assert(await cold.evaluate(async asset=>!!await caches.match(new URL(asset,location.origin).href),asset),asset);
    // Must exercise list/select/label/card of climate+natural zones then grade-9 provinces.
    await verifyCandidate(cold,app.base);
    const savedWork=await cold.goto(app.base+'/works/9/3/');
    assert(savedWork?.ok(),'Saved work did not return a successful offline response');
    await cold.waitForFunction(()=>/Метеолаб|Метэалаб|Meteolab/i.test(document.title)&&typeof window.Meteolab?.getState==='function');
    assert(await cold.locator('h1[data-i18n=title]').isVisible(),'Meteolab heading is hidden');
    assert(await cold.evaluate(async url=>!!await caches.match(url),work));
    assert.deepEqual(errors,[]);
  } finally {await context.close();await app.close();}
}
