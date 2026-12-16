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
