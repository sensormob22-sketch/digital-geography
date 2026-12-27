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
// Label connected pieces of the actual visible mask rather than repeating
// a single camera anchor. An edge is emitted only between unlike pixels.
function outlineAndAnchors(pixels,w,h){
  const n=w*h,mask=new Uint8Array(n),visited=new Uint8Array(n),queue=new Int32Array(n);
  for(let i=0;i<n;i++)mask[i]=pixels[i*4+3]>0;
  const labels=[], minArea=Math.max(84,Math.round(n*.003));
  for(let i=0;i<n;i++){
    if(!mask[i])continue;
    const x=i%w,y=Math.floor(i/w),k=i*4;
    if((x>0&&!mask[i-1])||(x<w-1&&!mask[i+1])||(y>0&&!mask[i-w])||(y<h-1&&!mask[i+w])){
      pixels[k]=255;pixels[k+1]=222;pixels[k+2]=122;pixels[k+3]=255;
    }
    if(visited[i])continue;
    visited[i]=1;queue[0]=i;
    let end=1,sx=0,sy=0;
    for(let j=0;j<end;j++){
      const p=queue[j],px=p%w,py=Math.floor(p/w);
      sx+=px;sy+=py;
      const push=q=>{if(mask[q]&&!visited[q]){visited[q]=1;queue[end++]=q;}};
      if(px>0)push(p-1);if(px<w-1)push(p+1);if(py>0)push(p-w);if(py<h-1)push(p+w);
    }
    if(end<minArea)continue;
    let best=i,score=Infinity;const cx=sx/end,cy=sy/end;
    for(let j=0;j<end;j++){
      const p=queue[j],px=p%w,py=Math.floor(p/w);
      const nearEdge=(px<12||px>w-13||py<12||py>h-13)?n:0;
      const value=(px-cx)**2+(py-cy)**2+nearEdge;
      if(value<score){score=value;best=p;}
    }
    labels.push({x:best%w,y:Math.floor(best/w),area:end});
  }
  return labels.sort((a,b)=>b.area-a.area);
}
function renderer(doc){
  const surface=doc.createElement('canvas'), ctx=surface.getContext('2d');
  let frame,key=null,anchors=[];
  return function draw(out,w,h,zoom,lon,lat,id,lang='ru',deferLabels=false){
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
      anchors=outlineAndAnchors(frame.data,sw,sh);
      ctx.putImageData(frame,0,0);key=now;
    }
    out.drawImage(surface,0,0,w,h);
    const name=data.cards.get(id).text[lang in copy?lang:'ru'].name;
    function drawLabels(labelCtx=out){
      labelCtx.save();labelCtx.font='700 11px system-ui, sans-serif';labelCtx.textAlign='center';labelCtx.textBaseline='middle';
      const width=Math.min(w-14,labelCtx.measureText(name).width+14);
      const reserved=[[0,0,Math.min(w*.53,220),75],[Math.max(0,w-58),0,58,224],[4,Math.max(0,h-82),Math.min(w*.77,540),82]];
      const drawn=[];
      for(const a of anchors){
        const ax=(a.x+.5)*w/sw,ay=(a.y+.5)*h/sh;
        const clampX=x=>Math.max(width/2+6,Math.min(w-width/2-6,x));
        const clampY=y=>Math.max(14,Math.min(h-14,y));
        const xs=[clampX(ax),clampX(0),clampX(w)];
        const ys=[clampY(ay),clampY(0),clampY(h)];
        for(const [rx,ry,rw,rh] of reserved){
          xs.push(clampX(rx-width/2-4),clampX(rx+rw+width/2+4));
          ys.push(clampY(ry-14),clampY(ry+rh+14));
        }
        let best,score=Infinity;
        for(const x of xs)for(const y of ys){
          const distance=(x-ax)**2+(y-ay)**2,left=x-width/2,top=y-10;
          if(distance>=score||reserved.some(([rx,ry,rw,rh])=>left<rx+rw+2&&left+width+2>rx&&top<ry+rh+2&&top+22>ry))continue;
          best={x,y,left,top};score=distance;
        }
        if(!best)continue;
        const {x,y,left,top}=best;
        if(ax<left||ax>left+width||ay<top||ay>top+20){
          labelCtx.beginPath();labelCtx.moveTo(ax,ay);
          labelCtx.lineTo(Math.max(left,Math.min(left+width,ax)),Math.max(top,Math.min(top+20,ay)));
          labelCtx.strokeStyle='#ffde7a';labelCtx.lineWidth=1;labelCtx.stroke();
        }
        labelCtx.beginPath();labelCtx.roundRect(left,top,width,20,5);labelCtx.fillStyle='#102842f5';labelCtx.fill();
        labelCtx.strokeStyle='#ffde7a';labelCtx.lineWidth=1;labelCtx.stroke();labelCtx.fillStyle='#fff';labelCtx.fillText(name,x,y,width-10);
        reserved.push([left,top,width,20]);drawn.push(name);
      }
      labelCtx.restore();
      return drawn;
    }
    return deferLabels?{drawLabels}:{labels:drawLabels()};
  };
}
root.GLOBE_NATURAL_ZONES=Object.freeze({load,group,fact,renderer,hitSelected,decodeZoneGrid,zoneAt,camera,pick,renderZoneColors,outlineAndAnchors,zoneCodes});
})(typeof window==='undefined'?globalThis:window);
