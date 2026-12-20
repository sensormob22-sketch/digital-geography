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
 await page.waitForFunction(({selector,grade,lang})=>{
  const frame=document.querySelector(selector);
  const doc=frame?.contentDocument;
  // An iframe navigation can expose a Document before its root exists.
  if(!doc||doc.readyState==='loading'||doc.documentElement?.lang!==lang
   ||new URL(doc.URL).searchParams.get('grade')!==String(grade))return false;
  return doc.querySelector('#gradeButtons button[data-grade="'+grade+'"][aria-pressed="true"]')
   &&doc.querySelector('#groups button[data-obj]')
   &&typeof frame.contentWindow?.GLOBE_TRANSLATIONS?.name==='function';
 },{selector,grade,lang});
 return page.frameLocator(selector);
}
