/* Field location references only. Reserve and production data belong to their own phase. */
(function(){
'use strict';
const source='https://mineral-map.belgeocentr.by/';
const record=(kind,lat,lon,recordId,tectonic,region,description)=>({
 kind,lat,lon,source,recordId,tectonic,
 region:{ru:region[0],be:region[1],en:region[2]},
 description:{ru:description[0],be:description[1],en:description[2]}
});
window.GLOBE_BELARUS_DEPOSIT_DATA={
 'Речицкое':record('oil',52.26929,30.2378,'field_15867','Припятский прогиб',
  ['Гомельская область, Речицкий район','Гомельская вобласць, Рэчыцкі раён','Gomel Region, Rechytsa District'],
  ['Нефтяное месторождение в северной части Припятского прогиба. На карте отмечено месторождение, а не город Речица.',
   'Нафтавае радовішча ў паўночнай частцы Прыпяцкага прагіну. На карце адзначана радовішча, а не горад Рэчыца.',
   'An oil field in the northern Pripyat Trough. The marker is the field location, not the town of Rechytsa.']),
 'Осташковичское':record('oil',52.416667,29.875,'field_15859','Припятский прогиб',
  ['Гомельская область','Гомельская вобласць','Gomel Region'],
  ['Нефтяное месторождение Припятского прогиба. Южно-Осташковичское — отдельное месторождение.',
   'Нафтавае радовішча Прыпяцкага прагіну. Паўднёва-Асташкавіцкае — асобнае радовішча.',
   'An oil field in the Pripyat Trough. South Astashkavichy is a separate field.']),
 'Старобинское':record('potash',52.883333,27.7,'field_5676','Припятский прогиб',
  ['Минская область, Солигорский район','Мінская вобласць, Салігорскі раён','Minsk Region, Salihorsk District'],
  ['Месторождение калийных солей в Припятском бассейне. Маркер показывает точку месторождения из государственного каталога, а не его границы.',
   'Радовішча калійных соляў у Прыпяцкім басейне. Маркер паказвае кропку радовішча з дзяржаўнага каталога, а не яго межы.',
   'A potash deposit in the Pripyat Basin. The marker shows the deposit location listed in the national catalogue, not its boundaries.']),
 'Петриковское':record('potash',52.166667,28.483333,'field_1506','Припятский прогиб',
  ['Гомельская область, Петриковский район','Гомельская вобласць, Петрыкаўскі раён','Gomel Region, Petrykaw District'],
  ['Месторождение калийных солей Припятского бассейна. На карте отмечена точка из геологического каталога, не центр города.',
   'Радовішча калійных соляў Прыпяцкага басейна. На карце адзначана кропка з геалагічнага каталога, а не цэнтр горада.',
   'A potash deposit in the Pripyat Basin. The map uses the geological catalogue location, not the town centre.']),
 'Мозырское':record('rock-salt',52.000278,29.269444,'field_5088','Припятский прогиб',
  ['Гомельская область, Мозырский район','Гомельская вобласць, Мазырскі раён','Gomel Region, Mazyr District'],
  ['Месторождение каменной соли. Маркер относится к месторождению, а не к заводу, перерабатывающему рассол.',
   'Радовішча каменнай солі. Маркер адносіцца да радовішча, а не да завода, які перапрацоўвае расол.',
   'A rock salt deposit. The marker identifies the deposit, not the plant that processes its brine.']),
 'Руба':record('dolomite',55.300075,30.342628,'field_310','Оршанская впадина',
  ['Витебская область','Віцебская вобласць','Vitebsk Region'],
  ['Месторождение доломитов. Государственный каталог отмечает месторождение отдельно от посёлка и завода. Гралёво — один из участков.',
   'Радовішча даламітаў. Дзяржаўны каталог пазначае радовішча асобна ад пасёлка і завода. Гралёва — адзін з участкаў.',
   'A dolomite deposit. The national catalogue marks the deposit separately from the town and the plant. Gralyova is one of its sites.'])
};
})();
