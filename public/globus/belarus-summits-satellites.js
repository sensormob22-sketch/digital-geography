/* Location and elevation provenance: docs/BELARUS_SUMMITS_SATELLITES.md. */
(function(){
'use strict';
const dzy=[53.84833,27.06528,345,'Гора Дзержинская','Дзяржынская гара','Dzyarzhynskaya Hill'];
const summits={
 'Белорусская гряда':dzy,'Минская возвышенность':dzy,
 'Новогрудская возвышенность':[53.60220,25.77530,324.1,'Гора Замковая','Замкавая гара','Zamkavaya Hill'],
 'Ошмянская возвышенность':[54.33093,26.37555,320.1,'Гора Милидовская','Мілідаўская гара','Milidauskaya Hill'],
 'Браславские гряды':[55.66200,27.32439,210.9,'Гора Волчья','Воўчая гара','Vouchaya Hill'],
 'Витебская возвышенность':[55.16242,30.78965,295.8,'Гора Горшева','Гара Гаршэва','Harsheva Hill'],
 'Мозырская гряда':[52.02787,29.26050,220.7,'Безымянная вершина у д. Булавки','Безыменная вяршыня каля в. Булаўкі','Unnamed summit near Bulauki']
};
const satellites=[
 [53.68477,27.13171,'Дзержинск','Дзяржынск','Dzyarzhynsk'],
 [54.01140,27.26950,'Заславль','Заслаўе','Zaslawye'],
 [54.2064,27.8512,'Логойск','Лагойск','Lahoysk'],
 [53.5983,27.8621,'Руденск','Рудзенск','Rudzyensk'],
 [54.0249,28.0894,'Смолевичи','Смалявічы','Smalyavichy'],
 [53.74998,27.33338,'Фаниполь','Фаніпаль','Fanipal']
].map(([lat,lon,ru,be,en])=>({lat,lon,ru,be,en}));
function summit(rawName,lang='ru'){
 const row=Object.hasOwn(summits,rawName)?summits[rawName]:null;
 if(!row)return null;
 const [lat,lon,height,ru,be,en]=row,name=({ru,be,en})[lang]||ru;
 const meters=(lang==='en'?String(height):String(height).replace('.',','))+' '+(lang==='en'?'m':'м');
 return {lat,lon,height,name,meters,coordinateKey:({ru:'Высшая точка',be:'Вышэйшы пункт',en:'Highest point'})[lang],
  label:name+' ('+meters+')'};
}
window.GLOBE_BELARUS_SUMMITS={summit,satellites};
})();
