/* National capitals: Natural Earth Populated Places 1:10m v5.1.2, ADM0CAP=1.
 * Public domain; representative city locations, not administrative boundaries.
 * https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/
 */
(function(){
'use strict';
const RAD=Math.PI/180;
const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const locations=Object.assign(Object.create(null),{
  "Россия":[55.75411,37.61358],
  "Канада":[45.41864,-75.70196],
  "Китай":[39.90172,116.3942],
  "США":[38.90149,-77.01136],
  "Бразилия":[-15.78139,-47.918],
  "Индия":[28.60002,77.19998],
  "Индонезия":[-6.17247,106.82749],
  "Пакистан":[33.68937,73.08063],
  "Бахрейн":[26.23614,50.58305],
  "Монголия":[47.91862,106.91467],
  "Катар":[25.28656,51.53297],
  "Папуа — Новая Гвинея":[-9.46471,147.1925],
  "Саудовская Аравия":[24.6345,46.72049],
  "Германия":[52.52376,13.3996],
  "Япония":[35.68696,139.74946],
  "Сингапур":[1.29498,103.85388],
  "Сомали":[2.06863,45.36473],
  "Нигер":[13.51865,2.11471],
  "Бангладеш":[23.72501,90.40663],
  "Нигерия":[9.05462,7.48951],
  "Норвегия":[59.91864,10.74803]
});
function get(name){
 const coords=locations[name];
 return coords?{lat:coords[0],lon:coords[1]}:null;
}
function unit(p){
 const lat=p.lat*RAD,lon=p.lon*RAD,c=Math.cos(lat);
 return [c*Math.cos(lon),c*Math.sin(lon),Math.sin(lat)];
}
function offset(p,lat,lon){
 const phi=p.lat*RAD,d=wrap(p.lon*RAD-lon),c=Math.cos(phi);
 const sp=Math.sin(phi),sc=Math.sin(lat),cc=Math.cos(lat);
 return {x:c*Math.sin(d),y:cc*sp-sc*c*Math.cos(d),visible:sc*sp+cc*c*Math.cos(d)>0};
}
function camera(country,capital,viewportWidth,viewportHeight,zoom,fallback){
 if(!capital||!viewportWidth||!viewportHeight)return fallback;
 const w=viewportWidth,h=viewportHeight,r=Math.min(w,h)*.445;
 // Keep room for the text labels and the selected-object panel at the bottom.
 const horizontal=.29*w,vertical=.25*h;
 const offsetCapital=offset(capital,fallback.lat,fallback.lon);
 if(offsetCapital.visible&&Math.abs(offsetCapital.x*r*zoom)<=horizontal
  &&Math.abs(offsetCapital.y*r*zoom)<=vertical)return fallback;
 // Short-arc midpoint in 3D, so positions on either side of ±180° stay together.
 const a=unit(country),b=unit(capital),x=a[0]+b[0],y=a[1]+b[1],z=a[2]+b[2];
 if(Math.hypot(x,y,z)<1e-8)return {lon:capital.lon*RAD,lat:capital.lat*RAD,zoom:1};
 const lon=Math.atan2(y,x),lat=Math.atan2(z,Math.hypot(x,y));
 const points=[offset(country,lat,lon),offset(capital,lat,lon)];
 const dx=Math.max(...points.map(p=>Math.abs(p.x))),dy=Math.max(...points.map(p=>Math.abs(p.y)));
 return {lon,lat,zoom:Math.min(zoom,horizontal/(r*Math.max(dx,1e-8)),vertical/(r*Math.max(dy,1e-8)))};
}
window.GLOBE_CAPITALS={get,camera,names:()=>Object.keys(locations)};
})();
