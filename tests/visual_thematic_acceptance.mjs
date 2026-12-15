/** Run only #24's thematic suites on a built Astro dist. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { auditClimateBelts } from './visual_climate_belts.mjs';
import { auditNaturalZones } from './visual_natural_zones.mjs';
import { auditBelarusProvinces } from './visual_belarus_provinces.mjs';
const selected=process.argv.slice(2);
const work=[
 ['climate',auditClimateBelts],
 ['zones',auditNaturalZones],
 ['provinces',(browser,base)=>auditBelarusProvinces(browser,base)]
];
assert(selected.every(name=>work.some(([key])=>key===name)), 'Unknown thematic suite');
const port=process.env.GLOBE_QA_PORT||'4188', base='http://127.0.0.1:'+port, out='visual-output';
const server=spawn('python3',['-m','http.server',port,'--bind','127.0.0.1','--directory','dist'],{stdio:'ignore'});
let browser;
try{
 let ready=false;
 for(let attempt=0;attempt<30;attempt++){
  try{const res=await fetch(base+'/globus/index.html');if(res.ok){ready=true;break;}}catch{}
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 assert(ready,'Built site fixture unavailable');
 await mkdir(out,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 for(const [name,fn] of work)if(!selected.length||selected.includes(name))await fn(browser,base,out);
 console.log('ISSUE24_THEMATIC_BROWSER_TESTS_PASSED');
}finally{
 await browser?.close();
 server.kill('SIGTERM');
}
