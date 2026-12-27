// Run after npm run build, with Playwright and Chromium installed.
import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const expected={
 ru:[['Гренландия','Королевство Дания'],['Пуэрто-Рико','США'],['Гуам','США'],['Бермудские Острова','Великобритания'],['Новая Каледония','Франция'],['Фолклендские Острова','адм. Великобритания'],['Гибралтар','адм. Великобритания']],
 be:[['Грэнландыя','Каралеўства Данія'],['Пуэрта-Рыка','ЗША'],['Гуам','ЗША'],['Бермудскія астравы','Вялікабрытанія'],['Новая Каледонія','Францыя'],['Фалклендскія астравы','адм. Вялікабрытанія'],['Гібралтар','адм. Вялікабрытанія']],
 en:[['Greenland','Kingdom of Denmark'],['Puerto Rico','United States'],['Guam','United States'],['Bermuda','United Kingdom'],['New Caledonia','France'],['Falkland Islands','UK-administered'],['Gibraltar','UK-administered']]
};
export async function auditDependentTerritories(browser,base){
 async function check(lang,mobile,offline){
  const c=await browser.newContext({...mobile?{...devices['Pixel 7'],viewport:{width:320,height:780}}:{viewport:{width:1365,height:900}},reducedMotion:'reduce'});
  await c.addInitScript(lang=>{
   localStorage.setItem('geo_site_lang',lang);
   window.__markerText=[];
   const fill=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
    if(this.canvas.id==='labelLayer'&&args.length===1){
     window.__markerText.push({text:String(text),x,y});
     if(window.__markerText.length>240)window.__markerText.shift();
    }
    return fill.call(this,text,x,y,...args);
   };
  },lang);
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const go=grade=>p.goto(base+'/#nomenclature/'+grade,{waitUntil:'domcontentloaded'});
  const globe=p.frameLocator('#geographyGlobe');const status=globe.locator('#status');
  await go(10);
  await globe.locator('#groups .place').first().waitFor({state:'attached'});
  await status.waitFor({state:'hidden',timeout:30000});
  if(offline){
   await p.waitForFunction(()=>navigator.serviceWorker.controller);
   const covered=await p.evaluate(async()=>{
    const k=(await caches.keys()).find(x=>x.startsWith('geo-core-'));
    const cache=await caches.open(k);
    return Boolean(await cache.match('globus/program-nomenclature.js')&&await cache.match('globus/index.html'));
   });
   assert(covered,'Territory data and globe must be precached');
   await c.setOffline(true);
   await p.reload({waitUntil:'domcontentloaded'});
   await globe.locator('#groups .place').first().waitFor({state:'attached'});
   await status.waitFor({state:'hidden',timeout:30000});
  }
  const search=globe.locator('#search');
  const stage=globe.locator('#stage');
  for(const [i,[name,suffix]] of expected[lang].entries()){
   const full=name+' ('+suffix+')';
   await search.fill(i===6&&lang==='en'?'United Kingdom':i%2===0?name:suffix);
   const b=globe.locator('#groups .place').filter({has:globe.getByText(full,{exact:true})});
   assert.equal(await b.count(),1,lang+' '+full);
   const group=b.locator('xpath=ancestor::details').first();
   if(await group.getAttribute('open')===null)await group.locator('summary').click();
   await stage.evaluate(el=>el.ownerDocument.defaultView.__markerText.length=0);
   await b.click();
   assert.equal(await globe.locator('#factName').textContent(),full);
   assert.equal(await globe.locator('#factExtra a').count(),0);
   if(i>=5)assert.match(await globe.locator('#factDescription').textContent(),/суверенитета|суверэнітэту|sovereignty/);
   // With the mobile catalogue below the globe, scroll back to inspect the map.
   await stage.scrollIntoViewIfNeeded();
   await globe.locator('#stage[data-flight="done"][data-marker-label='+JSON.stringify(full)+']').waitFor({timeout:60000});
   // The renderer may wrap long territory names. Match actual consecutive canvas
   // lines at the same left edge, not just the marker's unwrapped data attribute.
   assert(await stage.evaluate((el,full)=>{
    const rows=el.ownerDocument.defaultView.__markerText;
    return rows.some((first,i)=>{
     let text=first.text;
     for(let j=i+1;text!==full&&full.startsWith(text+' ')&&j<rows.length;j++){
      const row=rows[j],prev=rows[j-1];
      if(row.x!==first.x||Math.abs(row.y-prev.y-17)>0.01)break;
      text+=' '+row.text;
     }
     return text===full;
    });
   },full),'Canvas rendered the full text '+full);
  }
  await go(7);
  const island={ru:'Остров Гренландия',be:'Востраў Грэнландыя',en:'Greenland'}[lang];
  await search.fill(island);
  assert.equal(await globe.locator('#groups .place strong').filter({hasText:island}).textContent(),island,'Physical Greenland must remain unqualified');
  assert.deepEqual(errors,[]);
  console.log(lang,mobile?'320px phone':'desktop',offline?'offline':'online','all seven names, search, canvas and card OK');
  await c.close();
 }
 for(const lang of ['ru','be','en'])for(const mobile of [false,true])for(const offline of [false,true])await check(lang,mobile,offline);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=4297,base='http://127.0.0.1:'+port;
 const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory','dist'],{stdio:'ignore'});
 let browser;
 try{
  await new Promise(resolve=>setTimeout(resolve,400));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
  await auditDependentTerritories(browser,base);
 }finally{
  await browser?.close();
  server.kill();
 }
}
