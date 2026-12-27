import assert from 'node:assert/strict';

export async function auditCountryMetricLabels(browser,base){
 for(const [lang,width] of [['ru',1365],['be',393],['en',320]]){
  const mobile=width<500;
  const context=await browser.newContext({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'});
  await context.addInitScript(locale=>{
   localStorage.setItem('geo_site_lang',locale);
   window.__metricText=[];
   const ctx=CanvasRenderingContext2D.prototype,fillText=ctx.fillText;
   ctx.fillText=function(text,x,y,maxWidth){
    if(this.canvas.id==='labelLayer'){
     const queue=window.__metricText;
     queue.push({text,x,y,maxWidth,actualWidth:this.measureText(text).width});
     if(queue.length>500)queue.shift();
    }
    return fillText.apply(this,arguments);
   };
  },lang);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  try{
   if(mobile){
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>Boolean(await caches.match(new URL('globus/program-nomenclature.js',location.href)))));
    await context.setOffline(true);
   }
   await page.goto(base+'/#nomenclature/10',{waitUntil:'domcontentloaded'});
   const frame=page.frameLocator('#geographyGlobe');
   await frame.locator('html[data-geodata="50m"]').waitFor({state:'attached',timeout:45000});
   assert.equal(await frame.locator('html').getAttribute('lang'),lang);
   async function pick(rawName,code){
    const row=await frame.locator('html').evaluate((element,{rawName,code})=>{
     const win=element.ownerDocument.defaultView;
     for(const [group,[,items]] of win.GLOBE_PROGRAM_NOMENCLATURE[10].entries())for(const [index,item] of items.split(';').entries()){
      const [name,,,rawType,infoCode]=item.split('|');
      if(name===rawName&&infoCode===code){
       const show=win.GLOBE_TRANSLATIONS.name(name,element.lang);
       return {id:group+'-'+index,show};
      }
     }
     return null;
    },{rawName,code});
    assert(row,rawName+' is missing from the requested catalogue group');
    const button=frame.locator('button[data-obj="'+row.id+'"]');
    const group=button.locator('xpath=ancestor::details').first();
    if(await group.getAttribute('open')===null)await group.locator('summary').click();
    await frame.locator('#stage').evaluate(el=>{el.ownerDocument.defaultView.__metricText.length=0;});
    await button.click();
    assert.equal(await frame.locator('#factName').textContent(),row.show,'Card heading must stay the bare country name');
    assert.equal(await button.locator('strong').textContent(),row.show,'Catalogue/lookup name must remain unchanged');
    return row.show;
   }
   async function current(rawName,code,metric){
    const name=await pick(rawName,code),expected=metric?name+' ('+metric+')':name;
    assert.equal(await frame.locator('#selectedName').textContent(),expected);
    const stage=frame.locator('#stage');
    await stage.scrollIntoViewIfNeeded();
    const measured=await stage.evaluate((el,target)=>new Promise((resolve,reject)=>{
     const view=el.ownerDocument.defaultView,start=performance.now();
     const done=()=>{
      const readings=view.__metricText;
      if(el.dataset.markerLabel===target&&el.dataset.flight==='done'){
       for(let start=Math.max(0,readings.length-30);start<readings.length;start++)for(let n=1;n<=4;n++){
        const lines=readings.slice(start,start+n);
        if(lines.length===n&&lines.map(x=>x.text).join(' ')===target){resolve(lines);return;}
       }
      }
      if(performance.now()-start>28000){reject(new Error('Full canvas text not seen: '+target+'; marker='+el.dataset.markerLabel+'; flight='+el.dataset.flight+'; Canvas='+JSON.stringify(readings.slice(-8))));return;}
      view.requestAnimationFrame(done);
     };
     done();
    }),expected,{timeout:35000});
    if(metric)assert(measured.every(x=>x.actualWidth<=x.maxWidth+.1),'Country value got compressed or clipped');
    if(metric)assert(await frame.locator('#selectedName').evaluate(e=>e.scrollWidth<=e.clientWidth));
    return measured;
   }
   const numbers=await frame.locator('html').evaluate((el,values)=>{
    const locale=el.lang==='be'?['be-BY','ru-RU']:el.lang==='en'?'en-GB':'ru-RU';
    return values.map(v=>new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(v));
   },[238.2,29.6,1005.1]);
   await current('Бразилия','SRC:FAO:CATTLE:2024',numbers[0]+({ru:' млн. гол.',be:' млн галоў',en:'m head'}[lang]));
   const detailed=({ru:/238\s180\s757 голов \(2024\)/,be:/238\s180\s757 галоў \(2024\)/,en:/238,180,757 head \(2024\)/})[lang];
   assert.match(await frame.locator('#factProgram').textContent(),detailed,'Detailed herd card must keep the original whole count');
   await current('Бразилия','SRC:FAO:MEAT:2024',numbers[1]+' '+(lang==='en'?'million tonnes':'млн т'));
   await current('Китай','SRC:WORLDSTEEL:CRUDE:2024',numbers[2]+' '+(lang==='en'?'million tonnes':'млн т'));
   await current('ОАЭ','SRC:WB:DEATH:2024',({ru:'0,972 на 1000 жителей',be:'0,972 на 1000 жыхароў',en:'0.972 per 1,000 residents'})[lang]);
   if(width===320){
    const reading=await current('Демократическая Республика Конго','SRC:BGS:CU:2024','2.6 million tonnes');
    assert(reading.length>1,'Long phone label must wrap rather than shrink');
   }
   await current('Лесото','SRC:CURRICULUM','');
   await pick('Порт Шанхай','SRC:PORTS:CARGO:2024');
   assert(!/861[,.]33/.test(await frame.locator('#selectedName').textContent()),'Ports must not receive country metrics');
   assert.match(await frame.locator('#factProgram').textContent(),/861[,.]33.*2024/,'The verified Shanghai cargo figure belongs in the port card');
   assert.deepEqual(errors,[]);
   console.log('COUNTRY_METRIC_LABEL_OK',lang,width,mobile?'offline':'online');
  }finally{await context.close();}
 }
}
