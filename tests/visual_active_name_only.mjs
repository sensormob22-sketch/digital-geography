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
   window.paintedLabelRecords=[];
   proto.clearRect=function(...args){
    if(this.canvas.id==='labelLayer'){window.paintedLabels=[];window.paintedLabelRecords=[];}
    return clear.apply(this,args);
   };
   proto.fillText=function(text,...args){
    if(this.canvas.id==='labelLayer'){
     window.paintedLabels.push(String(text));
     window.paintedLabelRecords.push({text:String(text),centered:this.textAlign==='center'});
    }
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
    deposits:JSON.parse(e.dataset.belarusDeposits||'[]'),
    integrationKey:e.dataset.integrationKey,
    integrationLabels:JSON.parse(e.dataset.integrationLabels||'[]'),
    integrationNumbers:JSON.parse(e.dataset.integrationNumbers||'[]'),
    legend:[...document.querySelectorAll('.integration-legend li')].map(li=>li.textContent.trim()),
    painted:window.paintedLabelRecords
   }));
   // Non-letter one-character pictograms (e.g. river or tree symbols) are pins, not labels.
   const words=info.words.filter(s=>!/^\P{L}$/u.test(s)||/^\d$/u.test(s)).map(buildName);
   const active=buildName(info.active);
   if(grade===10&&name==='Ассоциация государств Юго-Восточной Азии (АСЕАН)'){
    // The chosen union is an explicit exception: its own members can be
    // annotated, but never unrelated names or numbers from a different legend.
    assert.equal(info.integrationKey,'asean');
    assert.equal(active,buildName(name));
    const title=info.painted.filter(row=>!row.centered).map(row=>row.text).join(' ');
    assert.equal(title,active,'Complete selected integration title');
    assert.equal(info.legend.length,11,'ASEAN member legend');
    const annotations=info.painted.filter(row=>row.centered).map(row=>row.text);
    assert(annotations.length>0,'Selected union must paint member annotations');
    const expected=[
     ...info.integrationLabels.map(row=>row.name),
     ...info.integrationNumbers.map(row=>String(row.number))
    ];
    assert.deepEqual(annotations.slice().sort(),expected.sort(),'Only recorded member annotations may be painted');
    const members=new Map(info.legend.map((entry,i)=>{
     assert(entry.startsWith((i+1)+' '),'Numbered legend order');
     return [entry.slice(String(i+1).length+1),i+1];
    }));
    for(const row of info.integrationLabels)assert(members.has(row.name),'Member name belongs to selected legend');
    for(const row of info.integrationNumbers)assert.equal(members.get(row.name),row.number,'Number identifies the same member in the selected legend');
    assert.equal(new Set([...info.integrationLabels,...info.integrationNumbers].map(row=>row.name)).size,annotations.length,'Each painted annotation represents a distinct member');
   }else{
    assert(words.length>0&&words.every(line=>line&&active.includes(line)),JSON.stringify({name,active,words}));
   }
   if(name==='Минская агломерация')assert.equal(info.satelliteMarkers,6);
   if(name==='Аргентина')assert.equal(info.capitals,'[]');
   if(name==='Речицкое')assert(info.deposits.some(row=>row[0]===name&&row[2])&&info.deposits.every(row=>!row[2]||row[0]===name));
   console.log('ACTIVE_NAME_ONLY',grade,name,JSON.stringify(words));
  }
  await page.locator('#factClose').click();
  await page.locator('#stage[data-marker-label=""]').waitFor({state:'attached'});
  // Reset clears canvases by resetting their width, so it needn't call the clearRect spy.
  const overlays=await page.locator('#stage').evaluate(stage=>[...stage.querySelectorAll('#points,#focusLayer,#labelLayer')].map(canvas=>{
   const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return [canvas.id,getComputedStyle(canvas).visibility,pixels.some((value,index)=>index%4===3&&value!==0)];
  }));
  assert.deepEqual(overlays,[['focusLayer','hidden',false],['points','hidden',false],['labelLayer','hidden',false]],'Reset hides and actually clears all thematic canvases');
  assert.deepEqual(error,[]);
 }finally{await ctx.close();}
}finally{await browser?.close();await a.close();}
