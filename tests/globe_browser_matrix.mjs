/** Set GLOBE_QA_MATRIX=full for the complete locale/device/network matrix. */
const quick=[['ru',1365,false],['be',390,false],['en',390,true]];
const full=['ru','be','en'].flatMap(lang=>[1365,390].flatMap(width=>[false,true].map(offline=>[lang,width,offline])));
export function globeBrowserMatrix(){
 const one=process.env.GLOBE_QA_CASE;
 if(one){
  const found=full.find(([lang,width,offline])=>one===lang+'-'+width+(offline?'-offline':'-online'));
  if(!found)throw new Error('Unknown GLOBE_QA_CASE: '+one);
  return [found];
 }
 return process.env.GLOBE_QA_MATRIX==='full'?full:quick;
}

/** Wait for the loaded, localized globe, not the iframe's src or static markup. */
export async function localizedGlobe(page, grade, lang){
 const selector='iframe#geographyGlobe';
 try{await page.waitForFunction(({selector,grade,lang})=>{
  const frame=document.querySelector(selector);
  const doc=frame?.contentDocument;
  // An iframe navigation can expose a Document before its root exists.
  if(!doc||doc.readyState==='loading'||doc.documentElement?.lang!==lang
   ||new URL(doc.URL).searchParams.get('grade')!==String(grade))return false;
  return doc.querySelector('#gradeButtons button[data-grade="'+grade+'"][aria-pressed="true"]')
   &&doc.querySelector('#groups button[data-obj]')
   &&typeof frame.contentWindow?.GLOBE_TRANSLATIONS?.name==='function';
 },{selector,grade,lang});}catch(error){
  const state=await page.evaluate(selector=>{const frame=document.querySelector(selector),doc=frame?.contentDocument;return {url:location.href,frameSrc:frame?.getAttribute('src'),frameUrl:doc?.URL,frameReady:doc?.readyState,lang:doc?.documentElement?.lang,selectedGrade:doc?.querySelector('#gradeButtons button[aria-pressed="true"]')?.dataset.grade,rows:doc?.querySelectorAll('#groups button[data-obj]').length,translations:typeof frame?.contentWindow?.GLOBE_TRANSLATIONS?.name,status:doc?.querySelector('#status')?.textContent};},selector).catch(e=>({diagnosticError:String(e)}));
  console.error('Localized globe readiness failed',JSON.stringify({grade,lang,state}));throw error;
 }
 return page.frameLocator(selector);
}
