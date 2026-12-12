/* Reference locations and sources for the rest of the approved grade-nine list. */
(function(){
'use strict';
const relief='https://www.arcgis.com/home/item.html?id=fc8f311de11c4b248c0e0477678abe65';
const osm='https://www.openstreetmap.org/';
const catalogue=[
 ['Браславские гряды',55.556063,26.838341,'Гряда','reliefRidge',relief],
 ['Витебская возвышенность',55.164728,30.537072,'Возвышенность','reliefRidge',relief],
 ['Мозырская гряда',51.971886,28.966027,'Гряда','reliefRidge',relief],
 ['Нарочано-Вилейская равнина',54.589549,27.178917,'Равнина','reliefPlain',relief],
 ['Лидская равнина',53.840081,24.923058,'Равнина','reliefPlain',relief],
 ['Полоцкая низменность',55.772947,28.270226,'Низменность','reliefPlain',relief],
 ['Дривяты',55.606812,27.028669,'Озеро','lakes',osm+'relation/160997'],
 ['Долгое',55.236111,28.157222,'Озеро','lakes',osm+'relation/13887408'],
 ['Заславское водохранилище',53.976883,27.370805,'Водохранилище','lakes',osm+'relation/28758'],
 ['Днепровско-Бугский канал',52.021502,25.329459,'Канал','canals',osm+'way/233734288'],
 ['Августовский канал',53.862466,23.623812,'Канал','canals','https://whc.unesco.org/en/tentativelists/1892'],
 ['Налибокский',53.865881,26.389629,'Заказник','protected','https://www.protectedplanet.net/93947'],
 ['Ельня',55.553056,27.853056,'Заказник','protected','https://rsis.ramsar.org/ris/1218'],
 ['Новополоцк',55.52618,28.59308,'Город','cities','https://www.geonames.org/624784/novopolotsk.html'],
 ['Лида',53.88333,25.29972,'Город','cities','https://www.geonames.org/626081/lida.html'],
 ['Молодечно',54.3167,26.854,'Город','cities','https://www.geonames.org/625625/'],
 ['Жодино',54.09850,28.33310,'Город','cities','https://www.geonames.org/618800/'],
 ['Минская агломерация',53.9,27.57,'Агломерация','agglomeration','https://prg.kz/document/?doc_id=31547805']
];
const place=new Map(catalogue.map(row=>[row[0],{lat:row[1],lon:row[2],type:row[3],source:row[5]}]));
const descriptions={
 'Долгое':['Озеро Глубокского района, не одноимённая деревня. Точка находится в акватории.',
  'Возера Глыбоцкага раёна, а не аднайменная вёска. Кропка знаходзіцца ў акваторыі.',
  'The lake in Hlybokaye District, not the village of the same name. The point lies within the lake.'],
 'Августовский канал':['Точка у шлюза Домбровка на белорусском участке канала.',
  'Кропка каля шлюза Дамброўка на беларускім участку канала.',
  'The point marks Dambrouka Lock on the Belarusian section of the canal.'],
 'Ельня':['Республиканский заказник и Рамсарское угодье в Витебской области. Контур RSIS согласован с границей заказника в 2016 г.',
  'Рэспубліканскі заказнік і Рамсарскае ўгоддзе ў Віцебскай вобласці. Контур RSIS узгоднены з мяжой заказніка ў 2016 г.',
  'A national nature reserve and Ramsar wetland in Vitebsk Region. The RSIS outline was aligned with the reserve boundary in 2016.'],
 'Минская агломерация':['Минск и связанные с ним пригородные населённые пункты. Точка показывает ядро. Список официальных городов-спутников не определяет границы агломерации.',
  'Мінск і звязаныя з ім прыгарадныя населеныя пункты. Кропка паказвае ядро. Спіс афіцыйных гарадоў-спадарожнікаў не вызначае межы агламерацыі.',
  'Minsk and the surrounding settlements linked to it. The point marks the core. The list of officially designated satellite towns does not define the metropolitan boundary.']
};
const labels={
 ru:['Источник местоположения','Численность: Белстат на 1 января 2026 года'],
 be:['Крыніца месцазнаходжання','Колькасць насельніцтва: Белстат на 1 студзеня 2026 года'],
 en:['Location source','Population: Belstat, 1 January 2026']
};
const populationSource='https://www.belstat.gov.by/upload/iblock/d61/vjqb7qgm1dqzb0eql69uaemh9bxokmvd.pdf';
const pages={'Новополоцк':7,'Лида':11,'Молодечно':13,'Жодино':13};
const langIndex=lang=>lang==='be'?1:lang==='en'?2:0;
window.GLOBE_GRADE9_NAMES={catalogue,get:name=>place.get(name),description:(name,lang)=>descriptions[name]?.[langIndex(lang)],label:lang=>labels[lang]||labels.ru,populationLink:name=>populationSource+(pages[name]?'#page='+pages[name]:'')};
})();
