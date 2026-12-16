/** Run the thematic and graticule suites on a built Astro dist. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { twoBuildServer } from './pwa_upgrade_support.mjs';
import { chromium } from 'playwright';
import { auditClimateBelts } from './visual_climate_belts.mjs';
import { auditNaturalZones } from './visual_natural_zones.mjs';
import { auditBelarusProvinces } from './visual_belarus_provinces.mjs';
import { auditGraticule } from './visual_graticule.mjs';
import { auditMicroplateCaptions } from './visual_microplate_captions.mjs';
import { auditSchoolPlatforms } from './visual_school_platforms.mjs';
const selected=process.argv.slice(2);
const work=[
 ['graticule',auditGraticule],
 ['tectonic-labels',auditMicroplateCaptions],
 ['school-platforms',auditSchoolPlatforms],
 ['climate',auditClimateBelts],
 ['zones',auditNaturalZones],
 ['provinces',(browser,base)=>auditBelarusProvinces(browser,base)]
];
assert(selected.every(name=>work.some(([key])=>key===name)), 'Unknown thematic suite');
const out='visual-output';
const app=await twoBuildServer('dist','dist');
const base=app.base;
let browser;
try{
 await mkdir(out,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 for(const [name,fn] of work)if(!selected.length||selected.includes(name))await fn(browser,base,out);
 console.log('THEMATIC_BROWSER_TESTS_PASSED');
}finally{
 await browser?.close();
 await app.close();
}
