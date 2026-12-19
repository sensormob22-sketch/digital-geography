/* Supplemental sovereign capital points; Grade 8 remains linked to its own catalogue. */
(function(){
'use strict';
const rad=Math.PI/180;
function get(iso,language){
 const profile=window.GLOBE_COUNTRY_PROFILE_DATA?.profiles?.[iso];
 const rows=window.GLOBE_COUNTRY_CAPITAL_COORDINATES?.[iso];
 if(!profile||!rows)return [];
 const names=[profile.capital,...(profile.relatedCapitals||[]).filter(r=>r.type==='legislative-capital'||r.type==='judicial-capital').map(r=>r.name)];
 const i=language==='en'?2:language==='be'?1:0;
 return rows.map(([lat,lon,sourceId],j)=>({lat,lon,sourceId,name:names[j][i],role:'capital'}));
}
const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function draw(ctx,items,project,w,h,obstacles=[],showLabels=true){
 const points=items.map(o=>({o,p:project(o.lat*rad,o.lon*rad)})).filter(({p})=>p.vis>.04&&p.x>=5&&p.x<=w-5&&p.y>=5&&p.y<=h-5);
 const occupied=obstacles.slice(),placed=[];
 ctx.save();ctx.font='700 12px system-ui,"Segoe UI",sans-serif';ctx.textBaseline='middle';
 for(const {o,p} of points){
  ctx.beginPath();ctx.arc(p.x,p.y,5.6,0,Math.PI*2);ctx.fillStyle='#fff2b0';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle='#112941';ctx.stroke();
  ctx.beginPath();ctx.arc(p.x,p.y,2.1,0,Math.PI*2);ctx.fillStyle='#9e4f0e';ctx.fill();
  if(!showLabels){placed.push(o);continue;}
  const width=ctx.measureText(o.name).width+14,height=23;
  const corners=[[p.x+12,p.y-height-9],[p.x+12,p.y+9],[p.x-width-12,p.y-height-9],[p.x-width-12,p.y+9],[p.x-width/2,p.y-height-20],[p.x-width/2,p.y+20]];
  for(const [x,y] of corners){
   const box={x,y,w:width,h:height};
   if(x<3||y<3||x+width>w-3||y+height>h-3||occupied.some(b=>intersects(b,box)))continue;
   ctx.fillStyle='#092642';ctx.strokeStyle='#fff2b0';ctx.lineWidth=1;
   ctx.beginPath();ctx.roundRect(x,y,width,height,5);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff';ctx.fillText(o.name,x+7,y+height/2);
   occupied.push(box);placed.push(o.name);break;
  }
 }
 ctx.restore();return placed;
}
window.GLOBE_CAPITALS={get,draw};
})();
