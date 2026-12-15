/* Grade 7 digital natural-zone grid and orthographic overlay. */
(function(root){
'use strict';
const W = 1440, H = 720, N = 11;
const RAD = Math.PI / 180;
const palette = [
  0, 0x167749, 0x9ea636, 0xd8a656, 0xb4703b, 0xd0b64b,
  0x5ca54b, 0x5c9e8d, 0x26767e, 0x978dac, 0x99b3ce, 0x99b3ce
];
const zoneCodes = Object.freeze(Array.from({ length: N }, (_, i) => i + 1));
const wrap = lon => ((lon % 360 + 540) % 360) - 180;
function decodeZoneGrid(input) {
  if (input?.version !== 1 || input.width !== W || input.height !== H ||
      !Array.isArray(input.rows) || input.rows.length !== H) throw new Error('zone grid dimensions');
  const grid = new Uint8Array(W * H);
  const seen = new Uint32Array(N + 1);
  for (const [y, row] of input.rows.entries()) {
    if (!Array.isArray(row) || row.length % 2 !== 0) throw new Error('zone row format');
    let x = 0;
    for (let i = 0; i < row.length; i += 2) {
      const code = row[i], count = row[i + 1];
      if (!Number.isInteger(code) || code < 0 || code > N ||
          !Number.isInteger(count) || count < 1 || count > W - x) throw new Error('zone run');
      grid.fill(code, y * W + x, y * W + x + count);
      x += count;
      seen[code] += count;
    }
    if (x !== W) throw new Error('zone row width');
  }
  if (seen.some(n => !n)) throw new Error('zone class missing');
  const anchors = new Map(), cards = new Map();
  for (const id of zoneCodes) {
    const anchor = input.anchors?.[id], card = input.cards?.[id];
    if (!Array.isArray(anchor) || anchor.length !== 2 ||
        zoneAt(grid, anchor[0], anchor[1]) !== id) throw new Error('zone camera anchor');
    if (card?.curriculumId !== Math.min(id, 10) ||
        !['ru', 'be', 'en'].every(l => typeof card.text?.[l]?.name === 'string')) throw new Error('zone card');
    anchors.set(id, Object.freeze({lat: anchor[0], lon: anchor[1]}));
    cards.set(id, card);
  }
  return {grid, anchors, cards};
}
function zoneAt(grid, lat, lon) {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon)) return 0;
  const y = Math.min(H - 1, Math.floor((90 - lat) * 4));
  const x = Math.floor((wrap(lon) + 180) * 4);
  return grid[y * W + x];
}
function camera(width, height, zoom, centerLon, centerLat) {
  if (![width,height,zoom,centerLon,centerLat].every(Number.isFinite) ||
      width <= 0 || height <= 0 || zoom <= 0 || Math.abs(centerLat) > Math.PI / 2) return null;
  return {cx: width / 2, cy: height / 2, radius: Math.min(width, height) * 0.445 * zoom,
    centerLon, sin0: Math.sin(centerLat), cos0: Math.cos(centerLat)};
}
function codeAtNormalized(grid, x, y, cam) {
  const d = 1 - x*x - y*y;
  if (d < 0) return 0;
  const z = Math.sqrt(d);
  const lat = Math.asin(Math.max(-1, Math.min(1, z*cam.sin0 + y*cam.cos0))) / RAD;
  const lon = (cam.centerLon + Math.atan2(x, z*cam.cos0 - y*cam.sin0)) / RAD;
  return zoneAt(grid, lat, lon);
}
function pick(grid, cam, x, y) {
  if (!cam || !Number.isFinite(x) || !Number.isFinite(y)) return 0;
  return codeAtNormalized(grid, (x-cam.cx)/cam.radius, (cam.cy-y)/cam.radius, cam);
}
function renderZoneColors(grid, output, pixelsW, pixelsH, width, height, cam, selected) {
  if (!cam || !Number.isInteger(pixelsW) || !Number.isInteger(pixelsH) ||
      pixelsW <= 0 || pixelsH <= 0 || output.length !== 4 * pixelsW * pixelsH)
    throw new Error('zone frame dimensions');
  const rowStep = height / (pixelsH * cam.radius), colStep = width / (pixelsW * cam.radius);
  for (let y = 0, i = 0; y < pixelsH; y++) {
    const ny = cam.cy / cam.radius - (y+.5)*rowStep;
    for (let x = 0; x < pixelsW; x++, i += 4) {
      const mapped = codeAtNormalized(grid, (x+.5)*colStep - cam.cx/cam.radius, ny, cam);
      const code = mapped === selected ? mapped : 0;
      const c = palette[code];
      output[i] = c >> 16;
      output[i+1] = (c >> 8) & 255;
      output[i+2] = c & 255;
      output[i+3] = code ? 185 : 0;
    }
  }
  return output;
}

const copy = {
  ru: {group:'Природные зоны мира', type:'Природная зона', source:'Источник'},
  be: {group:'Прыродныя зоны свету', type:'Прыродная зона', source:'Крыніца'},
  en: {group:'Natural zones of the world', type:'Natural zone', source:'Source'}
};
const factKeys=['position','climate','soils','vegetationLandscape','animals'];
const sourceUrl=[
  'https://developers.google.com/earth-engine/datasets/catalog/RESOLVE_ECOREGIONS_2017',
  'https://doi.org/10.5285/96ffb7ba-69a9-4ec3-aede-07e746f1555a'
];
let data, labels, pending;
function load(){
  if(data)return Promise.resolve();
  if(!pending)pending=fetch('./natural-zones.json').then(response=>{
    if(!response.ok)throw new Error('zone data unavailable');
    return response.json();
  }).then(input=>{
    const checked=decodeZoneGrid(input);
    for(const lang of Object.keys(copy)){
      if(!factKeys.every(key=>typeof input.labels?.[lang]?.[key]==='string'))throw new Error('zone fact labels');
      for(const card of checked.cards.values()){
        if(!factKeys.every(key=>typeof card.text[lang][key]==='string'&&card.text[lang][key].trim()))throw new Error('zone fact text');
      }
    }
    data=checked;labels=input.labels;
  }).finally(()=>{pending=null;});
  return pending;
}
function group(id, locale){
  const lang=copy[locale]?locale:'ru';
  return {id,name:copy[lang].group,objects:data?zoneCodes.map(code=>({
    id:'natural-zone-'+code, group:id, naturalZone:code,
    ...data.anchors.get(code),
    name:data.cards.get(code).text[lang].name, rawName:data.cards.get(code).text.ru.name,
    type:copy[lang].type, rawType:'Природная зона'
  })):[]};
}
function fact(id,locale){
  const lang=copy[locale]?locale:'ru';
  const content=data?.cards.get(id)?.text[lang];
  return content&&{rows:factKeys.map(key=>[labels[lang][key],content[key]]),
    source:sourceUrl[id===11?1:0], sourceLabel:copy[lang].source};
}
function hitSelected(x,y,w,h,zoom,lon,lat,selected){
  if(!selected||!data?.anchors.has(selected))return false;
  return pick(data.grid,camera(w,h,zoom,lon,lat),x,y)===selected;
}
function renderer(doc){
  const surface=doc.createElement('canvas'), ctx=surface.getContext('2d');
  let frame,key=null;
  return function draw(out,w,h,zoom,lon,lat,id){
    if(!ctx||!data?.anchors.has(id)||!w||!h)return false;
    const cam=camera(w,h,zoom,lon,lat);
    if(!cam)return false;
    const scale=Math.min(1,580/Math.max(w,h)), sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale));
    if(surface.width!==sw||surface.height!==sh||!frame){
      surface.width=sw;surface.height=sh;frame=ctx.createImageData(sw,sh);key=null;
    }
    const now=[w,h,zoom,lon,lat,id].join('/');
    if(now!==key){
      renderZoneColors(data.grid,frame.data,sw,sh,w,h,cam,id);
      ctx.putImageData(frame,0,0);key=now;
    }
    out.drawImage(surface,0,0,w,h);
    return true;
  };
}
root.GLOBE_NATURAL_ZONES=Object.freeze({load,group,fact,renderer,hitSelected,decodeZoneGrid,zoneAt,camera,pick,renderZoneColors,zoneCodes});
})(typeof window==='undefined'?globalThis:window);
