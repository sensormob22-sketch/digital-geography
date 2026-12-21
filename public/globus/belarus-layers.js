/* Grade 9 layer visibility. Tectonics and minerals keep their own controls. */
(function(){
'use strict';
const labels={
 ru:{title:'Слои карты Беларуси',relief:'Рельеф Беларуси',water:'Внутренние воды',protected:'Особо охраняемые природные территории',cities:'Крупнейшие города',agglomeration:'Минская агломерация'},
 be:{title:'Слаі карты Беларусі',relief:'Рэльеф Беларусі',water:'Унутраныя воды',protected:'Асабліва ахоўныя прыродныя тэрыторыі',cities:'Найбуйнейшыя гарады',agglomeration:'Мінская агламерацыя'},
 en:{title:'Belarus map layers',relief:'Relief of Belarus',water:'Inland waters',protected:'Protected natural areas',cities:'Largest cities',agglomeration:'Minsk agglomeration'}
};
const types={
 relief:/^(Гряда|Гряды|Возвышенность|Низменность|Равнина|Горная вершина)$/,
 water:/^(Река|Приток|Озеро|Группа озёр|Водохранилище|Канал)/,
 protected:/^(Биосферный заповедник|Национальный парк|Заказник)$/,
 cities:/^(Город|Столица|Областной центр)$/,
 agglomeration:/^Агломерация$/
};
const group=o=>Object.keys(types).find(k=>types[k].test(o?.rawType||''))||null;
function controls(root,getState){
 function active(kind){
  const {grade,mode,chosen}=getState();
  if(grade!==9||!kind)return true;
  // The relief texture is the physical basemap, not a selection overlay.
  if(kind==='relief')return mode==='physical';
  return group(chosen)===kind;
 }
 function sync(){
  root.hidden=true;
  const {grade}=getState();
  if(grade!==9)return;
  for(const kind of Object.keys(types))root.dataset[kind]=String(active(kind));
 }
 function mixed(o){return getState().grade===9&&['cities','agglomeration'].includes(group(o));}
 function includes(o){
  const {grade,chosen}=getState();
  return grade!==9||Boolean(o&&chosen&&(o===chosen||o.id!=null&&o.id===chosen.id)&&active(group(o)));
 }
 return {sync,active,mixed,includes};
}
window.GLOBE_BELARUS_LAYERS={group,controls};
})();
