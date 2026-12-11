/* Grade 9 layer visibility. Tectonics and minerals keep their own controls. */
(function(){
'use strict';
const labels={
 ru:{title:'Слои карты Беларуси',relief:'Рельеф Беларуси',water:'Внутренние воды',protected:'Особо охраняемые природные территории',cities:'Крупнейшие города',agglomeration:'Минская агломерация'},
 be:{title:'Слаі карты Беларусі',relief:'Рэльеф Беларусі',water:'Унутраныя воды',protected:'Асабліва ахоўныя прыродныя тэрыторыі',cities:'Найбуйнейшыя гарады',agglomeration:'Мінская агламерацыя'},
 en:{title:'Belarus map layers',relief:'Relief of Belarus',water:'Inland waters',protected:'Protected natural areas',cities:'Largest cities',agglomeration:'Minsk agglomeration'}
};
const types={
 relief:/^(Гряда|Гряды|Возвышенность|Низменность|Равнина|Высшая точка Беларуси)$/,
 water:/^(Река|Приток|Озеро|Группа озёр|Водохранилище|Канал)/,
 protected:/^(Биосферный заповедник|Национальный парк|Заказник)$/,
 cities:/^(Город|Столица|Областной центр)$/,
 agglomeration:/^Агломерация$/
};
const group=o=>Object.keys(types).find(k=>types[k].test(o?.rawType||''))||null;
function controls(root,getState,redraw,updateMap){
 const values=Object.fromEntries(Object.keys(types).map(key=>[key,true]));
 const h=document.createElement('strong'),choices=document.createElement('div'),fields=new Map();
 for(const kind of Object.keys(types)){
  const row=document.createElement('label'),input=document.createElement('input'),caption=document.createElement('span');
  input.type='checkbox';input.id='byLayer-'+kind;input.checked=true;
  row.className='legend-row';row.append(input,caption);choices.append(row);fields.set(kind,{input,caption});
  input.addEventListener('change',()=>{values[kind]=input.checked;sync();updateMap();redraw();});
 }
 function sync(){
  const {grade,lang}=getState();root.hidden=grade!==9;
  if(root.hidden){root.replaceChildren();return;}
  if(!root.childNodes.length)root.append(h,choices);
  const words=labels[lang]||labels.ru;
  h.textContent=words.title;
  for(const [kind,{input,caption}] of fields){input.checked=values[kind];caption.textContent=words[kind];}
 }
 const active=kind=>getState().grade!==9||values[kind]!==false;
 function select(o){const k=group(o);if(k&&!active(k)){values[k]=true;sync();updateMap();}}
 function mixed(o){const k=group(o);return getState().grade===9&&['cities','agglomeration'].includes(k);}
 return {sync,active,select,mixed,includes:o=>active(group(o))};
}
window.GLOBE_BELARUS_LAYERS={group,controls};
})();
