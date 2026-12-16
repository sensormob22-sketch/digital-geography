/* School climate types, not statistics derived from the display grid.
 * Kolmakova, Lopukh & Sarycheva, Geography 7, 2023, §4, pp. 30–35.
 */
(function(){
'use strict';
const book='https://files.knihi.com/Knihi/skola/zvycajnyja/hieahrafija/hieahrafija.07kl.2023.rus.pdf.zip/hieahrafija.07kl.2023_v1.rus.pdf';
const labels={
 ru:['Положение','Температура','Осадки','Воздушные массы','Сезоны','Источник'],
 be:['Становішча','Тэмпература','Ападкі','Паветраныя масы','Сезоны','Крыніца'],
 en:['Location','Temperature','Precipitation','Air masses','Seasons','Source']
};
const shared={
 1:[
 ['Окрестности экватора','Около +26…+28 °C круглый год','Около 1,5–3 тыс. мм в год, дожди во все месяцы','Влажные экваториальные; воздух поднимается'],
 ['Наваколлі экватара','Каля +26…+28 °C увесь год','Каля 1,5–3 тыс. мм за год, дажджы ва ўсе месяцы','Вільготныя экватарыяльныя; паветра падымаецца'],
 ['Around the equator','About +26 to +28 °C throughout the year','About 1,500–3,000 mm a year, with rain in all months','Humid equatorial air rises']
 ],
 2:[
 ['Между экваториальным и тропическим поясами','Жаркое лето и тёплая зима','Около 1–2 тыс. мм в год; лето дождливое, зима сухая','Экваториальные летом, тропические зимой'],
 ['Паміж экватарыяльным і трапічным паясамі','Гарачае лета і цёплая зіма','Каля 1–2 тыс. мм за год; лета дажджлівае, зіма сухая','Экватарыяльныя летам, трапічныя зімой'],
 ['Between the equatorial and tropical belts','Hot summers and warm winters','About 1,000–2,000 mm a year; rainy summers and dry winters','Equatorial in summer, tropical in winter']
 ],
 3:[
 ['Тропические широты','Во внутренних районах летом до +35 °C, зимой примерно +15…+25 °C','Внутри материков мало; влажнее на восточных побережьях','Тропические; преобладают пассаты'],
 ['Трапічныя шыроты','Унутры мацерыкоў летам да +35 °C, зімой каля +15…+25 °C','Унутры мацерыкоў мала; больш на ўсходніх узбярэжжах','Трапічныя; пераважаюць пасаты'],
 ['Tropical latitudes','Continental interiors: up to +35 °C in summer and about +15 to +25 °C in winter','Low inland; higher on eastern coasts','Tropical air; trade winds prevail']
 ],
 4:[
 ['Между тропическим и умеренным поясами','В глубине материков летом около +30 °C, зимой 0…+5 °C','Внутри материков около 300 мм в год; средиземноморский тип: дождливая зима, сухое лето','Тропические летом, умеренные зимой'],
 ['Паміж трапічным і ўмераным паясамі','У глыбіні мацерыкоў летам каля +30 °C, зімой 0…+5 °C','Унутры мацерыкоў каля 300 мм за год; міжземнаморскі тып: дажджлівая зіма, сухое лета','Трапічныя летам, умераныя зімой'],
 ['Between the tropical and temperate belts','Continental interiors: around +30 °C in summer and 0 to +5 °C in winter','About 300 mm a year inland; Mediterranean-type areas have rainy winters and dry summers','Tropical in summer, temperate in winter']
 ],
 5:[
 ['Средние широты','При морском климате летом около +12…+16 °C, зимой 0…+6 °C','При морском климате около 1 тыс. мм в год, во все сезоны','Умеренные; типичны западные ветры и циклоны'],
 ['Сярэднія шыроты','Пры марскім клімаце летам каля +12…+16 °C, зімой 0…+6 °C','Пры марскім клімаце каля 1 тыс. мм за год, ва ўсе сезоны','Умераныя; характэрныя заходнія вятры і цыклоны'],
 ['Middle latitudes','Maritime climates: about +12 to +16 °C in summer, 0 to +6 °C in winter','About 1,000 mm a year in maritime climates, in all seasons','Temperate air; westerlies and cyclones are typical']
 ]
};
const separate={
 '6n':[
 ['Север Евразии и Северной Америки','Короткое лето: около +5…+10 °C; долгая морозная зима','Мало; снег сохраняется значительную часть года','Умеренные летом, арктические зимой'],
 ['Поўнач Еўразіі і Паўночнай Амерыкі','Кароткае лета: каля +5…+10 °C; доўгая марозная зіма','Мала; снег захоўваецца значную частку года','Умераныя летам, арктычныя зімой'],
 ['Northern Eurasia and North America','Short summers: about +5 to +10 °C; long, freezing winters','Low; snow cover lasts much of the year','Temperate in summer, Arctic in winter']
 ],
 '6s':[
 ['Океаны и острова вокруг Антарктиды','Лето прохладное; океан смягчает зимнее охлаждение','Часты дождь и снег; наветренные берега влажнее','Умеренные летом, антарктические зимой'],
 ['Акіяны і астравы вакол Антарктыды','Лета прахалоднае; акіян змякчае зімовае ахаладжэнне','Частыя дождж і снег; наветраныя берагі вільготнейшыя','Умераныя летам, антарктычныя зімой'],
 ['Oceans and islands around Antarctica','Cool summers; the ocean moderates winter cooling','Frequent rain and snow; windward coasts are wetter','Temperate in summer, Antarctic in winter']
 ],
 '7n':[
 ['Арктический океан, Гренландия и острова Арктики','Над океаном летом до +2 °C; зимой устойчивый мороз','В океанической Арктике до 400 мм в год; суша и ледники суше','Холодные арктические'],
 ['Арктычны акіян, Грэнландыя і астравы Арктыкі','Над акіянам летам да +2 °C; зімой устойлівы мароз','У акіянічнай Арктыцы да 400 мм за год; суша і ледавікі сушэйшыя','Халодныя арктычныя'],
 ['Arctic Ocean, Greenland and Arctic islands','Up to +2 °C in maritime areas in summer; sustained freezing in winter','Up to 400 mm a year in maritime areas; land and ice sheets are drier','Cold Arctic air']
 ],
 '7s':[
 ['Антарктида и ближайшие акватории','Во внутренних районах ниже 0 °C круглый год; зимой холоднее','Во внутренних районах мало; главным образом снег','Холодные, сухие антарктические'],
 ['Антарктыда і суседнія акваторыі','Ва ўнутраных раёнах ніжэй за 0 °C увесь год; зімой халадней','Ва ўнутраных раёнах мала; пераважна снег','Халодныя, сухія антарктычныя'],
 ['Antarctica and nearby waters','The interior remains below 0 °C all year and is colder in winter','Low in the interior, mainly snow','Cold, dry Antarctic air']
 ]
};
const rainfallExamples={
 '3n':['В пустынях мало; пример Эр-Рияда: 118 мм за год, почти без дождей летом. На восточных побережьях влажнее.',
  'У пустынях мала; Эр-Рыяд: 118 мм за год, летам амаль без дажджоў. На ўсходніх узбярэжжах вільгаці больш.',
  'Deserts are dry: Riyadh is an example, with 118 mm per year and almost no summer rain. Eastern coasts are wetter.'],
 '3s':['Во внутренних районах мало; Алис-Спрингс: около 283 мм за год, лето влажнее зимы (наблюдения с 1941 г.).',
  'Унутры мацерыкоў мала; Аліс-Спрынгс: каля 283 мм за год, лета вільготнейшае за зіму (назіранні з 1941 г.).',
  'Continental interiors are dry. Alice Springs: about 283 mm per year, wetter in summer (observations from 1941).'],
 '6n':['В континентальной части Северной Америки 200–400 мм за год; больше осадков летом.',
  'У кантынентальнай частцы Паўночнай Амерыкі 200–400 мм за год; больш ападкаў летам.',
  'In the North American continental subtype, 200–400 mm per year, with more precipitation in summer.'],
 '6s':['На станции Ротера выпадает около 550 мм снега в водном эквиваленте за год; летом бывает дождь.',
  'На станцыі Ротэра выпадае каля 550 мм снегу ў водным эквіваленце за год; летам бывае дождж.',
  'Rothera station receives about 550 mm in annual snowfall water equivalent; rain can occur in summer.'],
 '7s':['На высоком плато Антарктиды менее 50 мм за год; в основном снег и ледяные кристаллы.',
  'На высокім плато Антарктыды менш за 50 мм за год; пераважна снег і ледзяныя крышталі.',
  'Under 50 mm per year on the high Antarctic Plateau, mainly snow and ice crystals.']
};
const specialSources={
 '3s':'https://www.bom.gov.au/climate/averages/tables/cw_015590.shtml',
 '6n':book+'#page=173',
 '6s':'https://www.bas.ac.uk/wp-content/uploads/2026/11/AIMP_IEE_FINAL-2026-to-2030.pdf#page=128',
 '7s':'https://www.antarctica.gov.au/about-antarctica/weather-and-climate/weather/'
};
const continentalSubarcticTemperature=[
 'В континентальной части Северной Америки летом около +5…+10 °C, зимой примерно −25…−30 °C.',
 'У кантынентальнай частцы Паўночнай Амерыкі летам каля +5…+10 °C, зімой прыкладна −25…−30 °C.',
 'North American continental subtype: about +5 to +10 °C in summer and −25 to −30 °C in winter.'
];
const seasons={
 ru:['Северное полушарие: лето июнь–август, зима декабрь–февраль','Южное полушарие: лето декабрь–февраль, зима июнь–август'],
 be:['Паўночнае паўшар’е: лета чэрвень–жнівень, зіма снежань–люты','Паўднёвае паўшар’е: лета снежань–люты, зіма чэрвень–жнівень'],
 en:['Northern Hemisphere: summer June–August, winter December–February','Southern Hemisphere: summer December–February, winter June–August']
};
const pages={1:38,2:38,3:39,4:39,5:40,6:40,7:41};
function get(id,lang='ru'){
 const l=['ru','be','en'].includes(lang)?lang:'ru', i=['ru','be','en'].indexOf(l);
 const record=(separate[id]||shared[id?.[0]])?.[i];
 if(!record)return null;
 const rows=record.map((x,j)=>[labels[l][j],
  j===2&&rainfallExamples[id]?rainfallExamples[id][i]:j===1&&id==='6n'?continentalSubarcticTemperature[i]:x]);
 if(id!=='1')rows.push([labels[l][4],seasons[l][id.endsWith('s')?1:0]]);
 return {rows,source:specialSources[id]||book+'#page='+pages[id[0]],sourceLabel:labels[l][5]};
}
window.GLOBE_CLIMATE_FACTS={get};
})();
