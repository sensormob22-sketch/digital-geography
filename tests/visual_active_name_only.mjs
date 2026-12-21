import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {twoBuildServer} from './pwa_upgrade_support.mjs';
const a=await twoBuildServer('dist','dist');
let browser;
const buildName=s=>String(s).replace(/…$/,'').replace(/\s+/g,' ').trim();
const cases=[
 [6,'Килиманджаро'],
 [7,'Тихоокеанская литосферная плита'],
 [8,'Аргентина'],
 [9,'Витебская возвышенность'],
 [9,'Минская агломерация'],
 [9,'Жлобинская седловина'],
 [9,'Речицкое'],
 [10,'Ассоциация государств Юго-Восточной Азии (АСЕАН)'],
 [11,'Бассейн реки Конго']
];
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1365,height:870},reducedMotion:'reduce'});
 try{
  await ctx.addInitScript(()=>{
   if(location.pathname.includes('/globus/'))localStorage.setItem('geo_site_lang','ru');
   const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText;
   window.paintedLabels=[];
   proto.clearRect=function(...args){
    if(this.canvas.id==='points')window.paintedLabels=[];
    return clear.apply(this,args);
   };
   proto.fillText=function(text,...args){
    if(this.canvas.id==='points')window.paintedLabels.push(String(text));
    return fill.call(this,text,...args);
   };
  });
  const page=await ctx.newPage(),error=[];
  page.on('pageerror',err=>error.push(err.message));
  let prev;
  for(const [grade,name] of cases){
   const stage=page.locator('#stage');
   if(prev!==grade){
    await page.goto(a.base+'/globus/index.html?grade='+grade,{waitUntil:'domcontentloaded'});
    await page.locator('#stage[data-marker-label=""]').waitFor({state:'attached'});
    assert.deepEqual(await stage.evaluate(()=>window.paintedLabels),[],'No default background labels in Grade '+grade);
   }
   prev=grade;
   await page.locator('#search').fill(name);
   const item=page.locator('#groups button[data-obj]').filter({has:page.getByText(name,{exact:true})}).first();
   await item.click();
   await page.locator('#stage[data-flight="done"]').waitFor();
   const info=await stage.evaluate(e=>({
    words:window.paintedLabels,active:e.querySelector('#selectedName').textContent,
    satelliteMarkers:Number(e.dataset.minskSatelliteMarkers),capitals:e.dataset.grade8Labels,
    deposits:JSON.parse(e.dataset.belarusDeposits||'[]')
   }));
   // Non-letter one-character pictograms (e.g. river or tree symbols) are pins, not labels.
   const words=info.words.filter(s=>!/^\P{L}$/u.test(s)||/^\d$/u.test(s)).map(buildName);
   const active=buildName(info.active);
   assert(words.length>0&&words.every(line=>line&&active.includes(line)),JSON.stringify({name,active,words}));
   if(name==='Минская агломерация')assert.equal(info.satelliteMarkers,6);
   if(name==='Аргентина')assert.equal(info.capitals,'[]');
   if(name==='Речицкое')assert(info.deposits.some(row=>row[0]===name&&row[2])&&info.deposits.every(row=>!row[2]||row[0]===name));
   console.log('ACTIVE_NAME_ONLY',grade,name,JSON.stringify(words));
  }
  await page.locator('#factClose').click();
  await page.locator('#stage[data-marker-label=""]').waitFor({state:'attached'});
  // Reset clears canvases by resetting their width, so it needn't call the clearRect spy.
  const overlays=await page.locator('#stage').evaluate(stage=>[...stage.querySelectorAll('#points,#focusLayer')].map(canvas=>{
   const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return [canvas.id,getComputedStyle(canvas).visibility,pixels.some((value,index)=>index%4===3&&value!==0)];
  }));
  assert.deepEqual(overlays,[['focusLayer','hidden',false],['points','hidden',false]],'Reset hides and actually clears both thematic canvases');
  assert.deepEqual(error,[]);
 }finally{await ctx.close();}
}finally{await browser?.close();await a.close();}
