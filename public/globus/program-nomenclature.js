/* Program-aligned mandatory nomenclature for grades 10–11.
   Statistical groups carry a reference year/source in the object fact card.
   Existing grades 6–9 remain in objects.js and are not changed here. */
(function(){
'use strict';
const coords={
'Китай':[39.90,116.40],'Индия':[28.61,77.21],'Россия':[55.75,37.62],'США':[38.90,-77.04],
'Индонезия':[-6.20,106.82],'Пакистан':[33.69,73.06],'Центральноафриканская Республика':[4.36,18.56],
'Чад':[12.13,15.05],'Сомали':[2.05,45.34],'Нигер':[13.51,2.11],'Демократическая Республика Конго':[-4.32,15.31],
'Сан-Марино':[43.94,12.45],'Южная Корея':[37.56,126.98],'Украина':[50.45,30.52],'Монако':[43.74,7.42],'Ватикан':[41.902,12.453],
'ОАЭ':[24.45,54.37],'Катар':[25.29,51.53],'Кувейт':[29.37,47.98],'Болгария':[42.70,23.32],
'Сербия':[44.80,20.46],'Молдова':[47.01,28.86],'Маршалловы Острова':[7.09,171.38],'Албания':[41.33,19.82],
'Венесуэла':[10.48,-66.90],'Сирия':[33.51,36.29],'Афганистан':[34.53,69.17],'Судан':[15.50,32.56],
'Южный Судан':[4.85,31.58],'Бахрейн':[26.22,50.59],'Монголия':[47.92,106.91],'Бурунди':[-3.43,29.92],
'Бразилия':[-15.79,-47.88],'Нигерия':[9.06,7.49],'Саудовская Аравия':[24.71,46.67],'Иран':[35.69,51.39],
'Австралия':[-35.28,149.13],'Бангладеш':[23.81,90.41],'Филиппины':[14.60,120.98],'Марокко':[34.02,-6.84],
'Вьетнам':[21.03,105.85],'Великобритания':[51.51,-0.12],'Ирландия':[53.35,-6.26],'Канада':[45.42,-75.69],
'Франция':[48.86,2.35],'Испания':[40.42,-3.70],'Италия':[41.90,12.50],'Япония':[35.68,139.69],
'Сингапур':[1.29,103.85],'Чили':[-33.45,-70.67],'Норвегия':[59.91,10.75],'Греция':[37.98,23.73],
'Эстония':[59.44,24.75],'Мексика':[19.43,-99.13],'Гаити':[18.54,-72.34],'Мадагаскар':[-18.88,47.51],
'Замбия':[-15.42,28.28],'Германия':[52.52,13.40],'Беларусь':[53.90,27.56],'Нидерланды':[52.37,4.90],'Турция':[39.93,32.86],
'Швеция':[59.33,18.07],'Дания':[55.68,12.57],'Финляндия':[60.17,24.94],'Австрия':[48.21,16.37],
'Бельгия':[50.85,4.35],'Хорватия':[45.82,15.98],'Кипр':[35.18,33.38],'Чехия':[50.08,14.44],
'Венгрия':[47.50,19.04],'Латвия':[56.95,24.11],'Литва':[54.69,25.28],'Люксембург':[49.61,6.13],
'Мальта':[35.90,14.51],'Польша':[52.23,21.01],'Португалия':[38.72,-9.14],'Румыния':[44.43,26.10],
'Словакия':[48.15,17.11],'Словения':[46.06,14.51],'Боливия':[-16.50,-68.15],
'Парагвай':[-25.26,-57.58],'Уругвай':[-34.90,-56.16]
};
function item(name,lat,lon,type,info,extra){
 return [name,lat,lon,type,info||'',extra||''].join('|');
}
function country(name,source){const p=coords[name];if(!p)throw new Error('Missing country anchor: '+name);return item(name,p[0],p[1],'Государство',source);}
function site(name,lat,lon,type,source){return item(name,lat,lon,type,source);}
function integration(name,lat,lon,key,info){return item(name,lat,lon,'Интеграционное объединение',info||'SRC:MEMBERSHIP',key);}
const groupLabels=Object.create(null);
function group(ru,be,en,items){groupLabels[ru]={be:be,en:en};return [ru+'|'+be,items.join(';')];}
const G10=[
group('Демография — крупнейшие страны по численности населения','Дэмаграфія — найбуйнейшыя краіны паводле колькасці насельніцтва','Demography — most populous countries',[
country('Индия','SRC:WB:2025'),country('Китай','SRC:WB:2025'),country('США','SRC:WB:2025'),country('Индонезия','SRC:WB:2025'),country('Пакистан','SRC:WB:2025')]),
group('Максимальная рождаемость','Найвышэйшая нараджальнасць','Highest crude birth rate',[
country('Центральноафриканская Республика','SRC:WB:2024')]),
group('Минимальная рождаемость — страны с наиболее низкими показателями','Найніжэйшая нараджальнасць — краіны з найменшымі паказчыкамі','Lowest crude birth rates',[
country('Сан-Марино','SRC:WB:2024'),country('Южная Корея','SRC:WB:2024'),country('Украина','SRC:WB:2024')]),
group('Максимальная смертность','Найвышэйшая смяротнасць','Highest crude death rate',[
country('Монако','SRC:WB:2024')]),
group('Минимальная смертность','Найніжэйшая смяротнасць','Lowest crude death rate',[
country('ОАЭ','SRC:WB:2024')]),
group('Максимальный естественный прирост','Найбольшы натуральны прырост','Highest natural increase',[
country('Центральноафриканская Республика','SRC:WB:2024')]),
group('Максимальная естественная убыль','Найбольшае натуральнае змяншэнне','Highest natural decrease',[
country('Монако','SRC:WB:2024')]),
group('Наибольшая доля населения старше 60 лет','Найбольшая доля насельніцтва старэйшага за 60 гадоў','Highest share of population aged 60 and over',[
country('Ватикан','SRC:WPP:2024'),country('Япония','SRC:WPP:2024')]),
group('Демография — страны с положительной и отрицательной динамикой населения','Дэмаграфія — краіны з дадатнай і адмоўнай дынамікай насельніцтва','Demography — population growth and decline',[
country('Катар','SRC:WB:2024'),country('Чад','SRC:WB:2024'),country('ОАЭ','SRC:WB:2024'),country('Маршалловы Острова','SRC:WB:2024'),country('Молдова','SRC:WB:2024'),country('Албания','SRC:WB:2024')]),
group('Международная миграция — крупнейшие миграционные коридоры (2024)','Міжнародная міграцыя — найбуйнейшыя міграцыйныя калідоры (2024)','International migration — largest corridors (2024)',[
site('Мексика — США',29.00,-99.00,'Миграционный коридор','SRC:UNMIG:2024'),
site('Афганистан — Иран',35.00,60.00,'Миграционный коридор','SRC:UNMIG:2024'),
site('Сирия — Турция',36.50,34.50,'Миграционный коридор','SRC:UNMIG:2024'),
site('Россия — Украина',53.00,35.00,'Миграционный коридор','SRC:UNMIG:2024'),
site('Индия — ОАЭ',26.00,63.00,'Миграционный коридор','SRC:UNMIG:2024')]),
group('Международная миграция — страны происхождения беженцев','Міжнародная міграцыя — краіны паходжання бежанцаў','International migration — countries of origin of refugees',[
country('Венесуэла','SRC:UNHCR:2026'),country('Украина','SRC:UNHCR:2026'),country('Сирия','SRC:UNHCR:2026'),
country('Афганистан','SRC:UNHCR:2026'),country('Судан','SRC:UNHCR:2026'),country('Южный Судан','SRC:UNHCR:2026')]),
group('География расселения — плотность и урбанизация','Геаграфія рассялення — шчыльнасць і ўрбанізацыя','Settlement geography — density and urbanisation',[
country('Бахрейн','SRC:CURRICULUM'),country('Монголия','SRC:CURRICULUM'),country('Катар','SRC:CURRICULUM'),country('Бурунди','SRC:CURRICULUM')]),
group('География расселения — крупнейшие агломерации по программе','Геаграфія рассялення — найбуйнейшыя агламерацыі паводле праграмы','Settlement geography — curriculum agglomerations',[
site('Дели',28.61,77.21,'Городская агломерация','SRC:CURRICULUM'),
site('Токио — Иокогама',35.68,139.69,'Городская агломерация','SRC:URBAN:2025'),
site('Шанхай',31.23,121.47,'Городская агломерация','SRC:CURRICULUM')]),
group('Мегалополисы мира — обязательная номенклатура','Мегалапалісы свету — абавязковая наменклатура','World megalopolises — required nomenclature',[
site('Босваш (Приатлантический)',39.5,-75.5,'Мегалополис','SRC:CURRICULUM'),
site('Чипитс (Приозёрный)',42.0,-84.0,'Мегалополис','SRC:CURRICULUM'),
site('Голубой банан',49.5,8.5,'Мегалополис','SRC:CURRICULUM'),
site('Визагмахангар',22.0,88.5,'Мегалополис','SRC:CURRICULUM'),
site('Сан-Рио',-23.5,-44.5,'Мегалополис','SRC:CURRICULUM')]),
group('Крупнейшие агломерации — дополнительные учебные примеры','Найбуйнейшыя агламерацыі — дадатковыя вучэбныя прыклады','Major agglomerations — additional examples',[
site('Дакка',23.81,90.41,'Городская агломерация','SRC:URBAN:2025'),
site('Сан-Паулу',-23.55,-46.63,'Городская агломерация','SRC:URBAN:2025'),
site('Мехико',19.43,-99.13,'Городская агломерация','SRC:URBAN:2025'),
site('Каир',30.04,31.24,'Городская агломерация','SRC:URBAN:2025'),
site('Пекин',39.90,116.40,'Городская агломерация','SRC:URBAN:2025'),
site('Мумбаи (Бомбей)',19.08,72.88,'Городская агломерация','SRC:URBAN:2025'),
site('Осака — Кобе — Киото',34.69,135.50,'Городская агломерация','SRC:URBAN:2025'),
site('Нью-Йорк',40.71,-74.01,'Городская агломерация','SRC:URBAN:2025'),
site('Карачи',24.86,67.01,'Городская агломерация','SRC:URBAN:2025'),
site('Чунцин',29.56,106.55,'Городская агломерация','SRC:URBAN:2025'),
site('Стамбул',41.01,28.98,'Городская агломерация','SRC:URBAN:2025'),
site('Киншаса',-4.32,15.31,'Городская агломерация','SRC:URBAN:2025'),
site('Москва',55.75,37.62,'Городская агломерация','SRC:URBAN:2025')]),
group('Мегалополисы — дополнительные учебные примеры','Мегалапалісы — дадатковыя вучэбныя прыклады','Megalopolises — additional examples',[
site('Сансан (Калифорнийский)',34.0,-119.5,'Мегалополис','SRC:URBAN:EXTRA'),
site('Рандстад',52.0,4.8,'Мегалополис','SRC:URBAN:EXTRA'),
site('Токайдо',35.5,138.5,'Мегалополис','SRC:URBAN:EXTRA'),
site('Дельта реки Янцзы',31.0,121.5,'Мегалополис','SRC:URBAN:EXTRA'),
site('Дельта Жемчужной реки (Гуандун)',22.7,113.5,'Мегалополис','SRC:URBAN:EXTRA')]),
group('Городские проблемы — страны с трущобным характером расселения','Гарадскія праблемы — краіны з трущобным характарам рассялення','Urban challenges — countries with extensive informal settlements',[
country('Бразилия','SRC:CURRICULUM'),country('Индия','SRC:CURRICULUM'),country('Нигерия','SRC:CURRICULUM')]),
group('Транснациональные корпорации — примеры крупнейших ТНК','Транснацыянальныя карпарацыі — прыклады найбуйнейшых ТНК','Transnational corporations — major examples',[
site('Toyota Motor',35.08,137.16,'Транснациональная корпорация','SRC:TNC:CURRICULUM'),
site('Volkswagen Group',52.42,10.79,'Транснациональная корпорация','SRC:TNC:CURRICULUM'),
site('Daimler',48.78,9.18,'Транснациональная корпорация','SRC:TNC:CURRICULUM')]),
group('Международные интеграционные объединения','Міжнародныя інтэграцыйныя аб’яднанні','International integration groupings',[
integration('Европейский союз (ЕС)',50.85,4.35,'eu'),
integration('Североамериканское соглашение (ЮСМКА / USMCA)',40.0,-100.0,'usmca','SRC:USMCA:2026'),
integration('Южноамериканский общий рынок (МЕРКОСУР)',-25.0,-58.0,'mercosur','SRC:MERCOSUR:2026')]),
group('Сельское хозяйство — производство пшеницы (2024)','Сельская гаспадарка — вытворчасць пшаніцы (2024)','Agriculture — wheat production (2024)',[
country('Китай','SRC:FAO:2024'),country('Индия','SRC:FAO:2024'),country('Россия','SRC:FAO:2024')]),
group('Сельское хозяйство — производство кукурузы (2024)','Сельская гаспадарка — вытворчасць кукурузы (2024)','Agriculture — maize production (2024)',[
country('США','SRC:FAO:2024'),country('Китай','SRC:FAO:2024'),country('Бразилия','SRC:FAO:2024')]),
group('Сельское хозяйство — производство риса (2024)','Сельская гаспадарка — вытворчасць рысу (2024)','Agriculture — rice production (2024)',[
country('Индия','SRC:FAO:2024'),country('Китай','SRC:FAO:2024'),country('Бангладеш','SRC:FAO:2024')]),
group('Животноводство — поголовье крупного рогатого скота (2024)','Жывёлагадоўля — пагалоўе буйной рагатай жывёлы (2024)','Livestock — cattle population (2024)',[
country('Индия','SRC:FAO:2024'),country('Бразилия','SRC:FAO:2024'),country('Китай','SRC:FAO:2024')]),
group('Животноводство — поголовье свиней (2024)','Жывёлагадоўля — пагалоўе свіней (2024)','Livestock — pig population (2024)',[
country('Китай','SRC:FAO:2024'),country('США','SRC:FAO:2024'),country('Бразилия','SRC:FAO:2024')]),
group('Животноводство — поголовье овец (2024)','Жывёлагадоўля — пагалоўе авечак (2024)','Livestock — sheep population (2024)',[
country('Китай','SRC:FAO:2024'),country('Индия','SRC:FAO:2024'),country('Австралия','SRC:FAO:2024')]),
group('Энергетика — добыча нефти (2024)','Энергетыка — здабыча нафты (2024)','Energy — oil production (2024)',[
country('США','SRC:EIA:2024'),country('Россия','SRC:EIA:2024'),country('Саудовская Аравия','SRC:EIA:2024')]),
group('Энергетика — добыча природного газа (2024)','Энергетыка — здабыча прыроднага газу (2024)','Energy — natural gas production (2024)',[
country('США','SRC:EI:2024'),country('Россия','SRC:EI:2024'),country('Иран','SRC:EI:2024')]),
group('Энергетика — добыча угля (2024)','Энергетыка — здабыча вугалю (2024)','Energy — coal production (2024)',[
country('Китай','SRC:IEA:2024'),country('Индия','SRC:IEA:2024'),country('Индонезия','SRC:IEA:2024')]),
group('Энергетика — производство электроэнергии (2024)','Энергетыка — вытворчасць электраэнергіі (2024)','Energy — electricity generation (2024)',[
country('Китай','SRC:EMBER:2024'),country('США','SRC:EMBER:2024'),country('Индия','SRC:EMBER:2024')]),
group('Энергетика — солнечная электроэнергетика (2024)','Энергетыка — сонечная электраэнергетыка (2024)','Energy — solar electricity generation (2024)',[
country('Китай','SRC:EMBER:2024'),country('США','SRC:EMBER:2024'),country('Индия','SRC:EMBER:2024')]),
group('Энергетика — ветровая электроэнергетика (2024)','Энергетыка — ветравая электраэнергетыка (2024)','Energy — wind electricity generation (2024)',[
country('Китай','SRC:EMBER:2024'),country('США','SRC:EMBER:2024'),country('Германия','SRC:EMBER:2024')]),
group('Энергетика — геотермальная электроэнергетика (2024)','Энергетыка — геатэрмальная электраэнергетыка (2024)','Energy — geothermal electricity generation (2024)',[
country('США','SRC:EIA:2024'),country('Индонезия','SRC:EIA:2024'),country('Филиппины','SRC:EIA:2024')]),
group('Энергетика — крупнейшие ГЭС по установленной мощности','Энергетыка — найбуйнейшыя ГЭС паводле ўсталяванай магутнасці','Energy — largest hydropower stations by installed capacity',[
site('ГЭС «Три ущелья»',30.82,111.00,'Гидроэлектростанция','SRC:HYDRO:2025'),
site('ГЭС «Байхэтань»',27.10,102.90,'Гидроэлектростанция','SRC:HYDRO:2025'),
site('ГЭС «Итайпу»',-25.41,-54.59,'Гидроэлектростанция','SRC:HYDRO:2025')]),
group('Энергетика — крупнейшие АЭС по установленной мощности','Энергетыка — найбуйнейшыя АЭС паводле ўсталяванай магутнасці','Energy — largest nuclear power plants by installed capacity',[
site('АЭС «Касивадзаки-Карива»',37.43,138.60,'Атомная электростанция','SRC:NUCLEAR:2026'),
site('АЭС «Кори»',35.32,129.30,'Атомная электростанция','SRC:NUCLEAR:2026'),
site('АЭС «Хануль»',37.10,129.38,'Атомная электростанция','SRC:NUCLEAR:2026')]),
group('Металлургия — производство чугуна (2024)','Металургія — вытворчасць чыгуну (2024)','Metallurgy — pig iron production (2024)',[
country('Китай','SRC:WORLDSTEEL:2024'),country('Индия','SRC:WORLDSTEEL:2024'),country('Япония','SRC:WORLDSTEEL:2024')]),
group('Металлургия — производство стали (2024)','Металургія — вытворчасць сталі (2024)','Metallurgy — crude steel production (2024)',[
country('Китай','SRC:WORLDSTEEL:2024'),country('Индия','SRC:WORLDSTEEL:2024'),country('Япония','SRC:WORLDSTEEL:2024')]),
group('Металлургия — производство первичного алюминия (2024)','Металургія — вытворчасць першаснага алюмінію (2024)','Metallurgy — primary aluminium production (2024)',[
country('Китай','SRC:BGS:2024'),country('Индия','SRC:BGS:2024'),country('Россия','SRC:BGS:2024')]),
group('Цветная металлургия — производство рафинированной меди (2024)','Каляровая металургія — вытворчасць рафінаванай медзі (2024)','Non-ferrous metallurgy — refined copper production (2024)',[
country('Китай','SRC:BGS:2024'),country('Демократическая Республика Конго','SRC:BGS:2024'),country('Чили','SRC:BGS:2024')]),
group('Цветная металлургия — производство рафинированного цинка (2023)','Каляровая металургія — вытворчасць рафінаванага цынку (2023)','Non-ferrous metallurgy — refined zinc production (2023)',[
country('Китай','SRC:ILZSG:2023'),country('Южная Корея','SRC:ILZSG:2023'),country('Индия','SRC:ILZSG:2023')]),
group('Цветная металлургия — производство рафинированного свинца (2024)','Каляровая металургія — вытворчасць рафінаванага свінцу (2024)','Non-ferrous metallurgy — refined lead production (2024)',[
country('Китай','SRC:BGS:2024'),country('Индия','SRC:BGS:2024'),country('США','SRC:BGS:2024')]),
group('Машиностроение — судостроение (2024)','Машынабудаванне — суднабудаванне (2024)','Engineering — shipbuilding (2024)',[
country('Китай','SRC:UNCTAD:2024'),country('Южная Корея','SRC:UNCTAD:2024'),country('Япония','SRC:UNCTAD:2024')]),
group('Машиностроение — производство легковых автомобилей (2024)','Машынабудаванне — вытворчасць легкавых аўтамабіляў (2024)','Engineering — passenger car production (2024)',[
country('Китай','SRC:OICA:2024'),country('Япония','SRC:OICA:2024'),country('Индия','SRC:OICA:2024')]),
group('Машиностроение — производство станков (2025)','Машынабудаванне — вытворчасць станкоў (2025)','Engineering — machine tool production (2025)',[
country('Китай','SRC:VDW:2025'),country('Германия','SRC:VDW:2025'),country('Япония','SRC:VDW:2025')]),
group('Химическая промышленность — производство калийных удобрений (2024)','Хімічная прамысловасць — вытворчасць калійных угнаенняў (2024)','Chemical industry — potash fertilizer production (2024)',[
country('Канада','SRC:FAO:2024'),country('Россия','SRC:FAO:2024'),country('Беларусь','SRC:FAO:2024')]),
group('Химическая промышленность — производство азотных удобрений (2024)','Хімічная прамысловасць — вытворчасць азотных угнаенняў (2024)','Chemical industry — nitrogen fertilizer production (2024)',[
country('Китай','SRC:FAO:2024'),country('Индия','SRC:FAO:2024'),country('США','SRC:FAO:2024')]),
group('Химическая промышленность — производство фосфатных удобрений (2024)','Хімічная прамысловасць — вытворчасць фасфатных угнаенняў (2024)','Chemical industry — phosphate fertilizer production (2024)',[
country('Китай','SRC:TFI:2024'),country('Марокко','SRC:TFI:2024'),country('Россия','SRC:TFI:2024')]),
group('Химическая промышленность — производство химических волокон (2023)','Хімічная прамысловасць — вытворчасць хімічных валокнаў (2023)','Chemical industry — man-made fibre production (2023)',[
country('Китай','SRC:UNCTAD:FIBRE'),country('Индия','SRC:UNCTAD:FIBRE'),country('США','SRC:UNCTAD:FIBRE')]),
group('Лёгкая промышленность — ведущие производители и экспортёры одежды','Лёгкая прамысловасць — вядучыя вытворцы і экспарцёры адзення','Light industry — major clothing producers and exporters',[
country('Китай','SRC:ILO:2022'),country('Вьетнам','SRC:ILO:2022'),country('Бангладеш','SRC:ILO:2022')]),
group('Пищевая промышленность — производство мяса (2024)','Харчовая прамысловасць — вытворчасць мяса (2024)','Food industry — meat production (2024)',[
country('Китай','SRC:FAO:2024'),country('США','SRC:FAO:2024'),country('Бразилия','SRC:FAO:2024')]),
group('Пищевая промышленность — производство молока (2024)','Харчовая прамысловасць — вытворчасць малака (2024)','Food industry — milk production (2024)',[
country('Индия','SRC:FAO:2024'),country('США','SRC:FAO:2024'),country('Пакистан','SRC:FAO:2024')]),
group('Мировая торговля услугами — ведущие экспортёры (2024)','Сусветны гандаль паслугамі — вядучыя экспарцёры (2024)','World trade in services — leading exporters (2024)',[
country('США','SRC:WTO:2024'),country('Великобритания','SRC:WTO:2024'),country('Ирландия','SRC:WTO:2024')]),
group('Мировая торговля услугами — ведущие импортёры (2024)','Сусветны гандаль паслугамі — вядучыя імпарцёры (2024)','World trade in services — leading importers (2024)',[
country('США','SRC:WTO:2024'),country('Китай','SRC:WTO:2024'),country('Германия','SRC:WTO:2024')]),
group('Морской транспорт — крупнейшие контейнерные порты (2024)','Марскі транспарт — найбуйнейшыя кантэйнерныя парты (2024)','Maritime transport — largest container ports (2024)',[
site('Порт Шанхай',31.23,121.47,'Морской порт','SRC:PORTS:2024'),
site('Порт Сингапур',1.26,103.82,'Морской порт','SRC:PORTS:2024'),
site('Порт Нинбо-Чжоушань',29.87,121.55,'Морской порт','SRC:PORTS:2024')]),
group('Воздушный транспорт — крупнейшие аэропорты по пассажиропотоку (2025)','Паветраны транспарт — найбуйнейшыя аэрапорты паводле пасажырапатоку (2025)','Air transport — busiest airports by passenger traffic (2025)',[
site('Аэропорт Атланта',33.64,-84.43,'Аэропорт','SRC:ACI:2025'),
site('Аэропорт Дубай',25.25,55.36,'Аэропорт','SRC:ACI:2025'),
site('Аэропорт Токио Ханэда',35.55,139.78,'Аэропорт','SRC:ACI:2025')]),
group('Международный туризм — ведущие страны по числу прибытий (2024)','Міжнародны турызм — вядучыя краіны паводле колькасці прыбыццяў (2024)','International tourism — leading destinations by arrivals (2024)',[
country('Франция','SRC:UNTOUR:2024'),country('Испания','SRC:UNTOUR:2024'),country('США','SRC:UNTOUR:2024')]),
group('Мировые финансовые центры — GFCI 40 (2026)','Сусветныя фінансавыя цэнтры — GFCI 40 (2026)','Global financial centres — GFCI 40 (2026)',[
site('Нью-Йорк',40.71,-74.01,'Финансовый центр','SRC:GFCI:2026'),
site('Лондон',51.51,-0.12,'Финансовый центр','SRC:GFCI:2026'),
site('Гонконг',22.30,114.17,'Финансовый центр','SRC:GFCI:2026')]),
group('Информационно-коммуникационные технологии — лидеры IDI (2026)','Інфармацыйна-камунікацыйныя тэхналогіі — лідары IDI (2026)','Information and communication technologies — IDI leaders (2026)',[
country('Саудовская Аравия','SRC:ITU:2026'),country('ОАЭ','SRC:ITU:2026'),country('Эстония','SRC:ITU:2026')])
];
const G11=[
group('Геоэкологические изменения литосферы','Геаэкалагічныя змены літасферы','Geoecological changes in the lithosphere',[
site('Карьер Чукикамата',-22.30,-68.90,'Геоэкологический объект','ECO:ANTHRO'),
site('Кузнецкий угольный бассейн',54.50,86.50,'Геоэкологический объект','ECO:ANTHRO'),
site('Рурский промышленный район',51.45,7.00,'Геоэкологический объект','ECO:ANTHRO'),
site('Исландская вулканическая зона',64.90,-18.50,'Геоэкологический объект','ECO:NATURAL'),
site('Гималайский горный пояс',28.00,86.00,'Геоэкологический объект','ECO:NATURAL')]),
group('Геоэкологические изменения атмосферы','Геаэкалагічныя змены атмасферы','Geoecological changes in the atmosphere',[
site('Арктика',80.00,0.00,'Геоэкологический объект','ECO:CLIMATE'),
site('Сахель',14.00,0.00,'Геоэкологический объект','ECO:CLIMATE'),
site('Северный Китай',39.00,116.00,'Геоэкологический объект','ECO:ANTHRO'),
site('Дели',28.61,77.21,'Геоэкологический объект','ECO:ANTHRO'),
site('Антарктида — озоновая дыра',-80.00,-60.00,'Геоэкологический объект','ECO:ANTHRO')]),
group('Геоэкологические изменения гидросферы','Геаэкалагічныя змены гідрасферы','Geoecological changes in the hydrosphere',[
site('Аральское море',45.00,59.50,'Геоэкологический объект','ECO:ANTHRO'),
site('Озеро Чад',13.00,14.00,'Геоэкологический объект','ECO:MIXED'),
site('Река Ганг',25.00,88.00,'Геоэкологический объект','ECO:ANTHRO'),
site('Большой Барьерный риф',-18.00,147.00,'Геоэкологический объект','ECO:MIXED'),
site('Большое тихоокеанское мусорное пятно',35.00,-145.00,'Геоэкологический объект','ECO:ANTHRO'),
site('Эль-Ниньо — экваториальная часть Тихого океана',0.00,-120.00,'Геоэкологический объект','ECO:NATURAL')]),
group('Геоэкологические изменения биосферы','Геаэкалагічныя змены біясферы','Geoecological changes in the biosphere',[
site('Амазонские леса',-3.00,-60.00,'Геоэкологический объект','ECO:ANTHRO'),
site('Остров Борнео',1.00,114.00,'Геоэкологический объект','ECO:ANTHRO'),
site('Бассейн реки Конго',-1.00,22.00,'Геоэкологический объект','ECO:MIXED'),
site('Экосистема Серенгети',-2.50,34.80,'Геоэкологический объект','ECO:NATURAL'),
site('Мадагаскарские экосистемы',-18.88,47.51,'Геоэкологический объект','ECO:ANTHRO')]),
group('Демографическая проблема — высокие темпы роста населения (2024)','Дэмаграфічная праблема — высокія тэмпы росту насельніцтва (2024)','Demographic challenge — rapid population growth (2024)',[
country('Катар','SRC:WB:2024'),country('Чад','SRC:WB:2024'),country('ОАЭ','SRC:WB:2024')]),
group('Демографическая проблема — отрицательная динамика населения (2024)','Дэмаграфічная праблема — адмоўная дынаміка насельніцтва (2024)','Demographic challenge — population decline (2024)',[
country('Маршалловы Острова','SRC:WB:2024'),country('Молдова','SRC:WB:2024'),country('Албания','SRC:WB:2024')]),
group('Продовольственная проблема — высокая доля недоедающего населения (2024)','Харчовая праблема — высокая доля насельніцтва з недаяданнем (2024)','Food challenge — high prevalence of undernourishment (2024)',[
country('Сомали','SRC:WB:2024'),country('Гаити','SRC:WB:2024'),country('Мадагаскар','SRC:WB:2024'),country('Замбия','SRC:WB:2024'),country('Сирия','SRC:WB:2024')]),
group('Минерально-сырьевая проблема — ресурсоизбыточные страны','Мінеральна-сыравінная праблема — рэсурса-залішнія краіны','Mineral-resource challenge — resource-surplus countries',[
country('Канада','SRC:RESOURCE:CLASS'),country('Россия','SRC:RESOURCE:CLASS'),country('Австралия','SRC:RESOURCE:CLASS')]),
group('Минерально-сырьевая проблема — ресурсообеспеченные страны','Мінеральна-сыравінная праблема — рэсурсазабяспечаныя краіны','Mineral-resource challenge — resource-endowed countries',[
country('Норвегия','SRC:RESOURCE:CLASS'),country('Бразилия','SRC:RESOURCE:CLASS'),country('Чили','SRC:RESOURCE:CLASS')]),
group('Минерально-сырьевая проблема — ресурсодефицитные страны','Мінеральна-сыравінная праблема — рэсурсадэфіцытныя краіны','Mineral-resource challenge — resource-deficient countries',[
country('Япония','SRC:RESOURCE:CLASS'),country('Южная Корея','SRC:RESOURCE:CLASS'),country('Сингапур','SRC:RESOURCE:CLASS')]),
group('Энергетическая проблема — снижение потребления первичной энергии (2005–2024)','Энергетычная праблема — зніжэнне спажывання першаснай энергіі (2005–2024)','Energy challenge — declining primary energy consumption (2005–2024)',[
country('Греция','SRC:EEA:2005-2024'),country('Германия','SRC:EEA:2005-2024'),country('Италия','SRC:EEA:2005-2024')]),
group('Энергетическая проблема — крупнейшие потребители первичной энергии (2024)','Энергетычная праблема — найбуйнейшыя спажыўцы першаснай энергіі (2024)','Energy challenge — largest primary energy consumers (2024)',[
country('Китай','SRC:EI:2024'),country('США','SRC:EI:2024'),country('Индия','SRC:EI:2024')]),
group('Геополитические проблемы — региональные конфликты','Геапалітычныя праблемы — рэгіянальныя канфлікты','Geopolitical challenges — regional conflicts',[
site('Арабо-израильский конфликт',31.50,35.00,'Региональный конфликт','SRC:CURRICULUM'),
site('Индо-пакистанский конфликт',33.80,74.90,'Региональный конфликт','SRC:CURRICULUM'),
site('Корейский конфликт',38.00,127.00,'Региональный конфликт','SRC:CURRICULUM'),
site('Тайваньский конфликт',24.00,121.00,'Региональный конфликт','SRC:CURRICULUM')])
];
window.GLOBE_PROGRAM_NOMENCLATURE={10:G10,11:G11};
const names={
'Китай':['Кітай','China'],'Индия':['Індыя','India'],'Россия':['Расія','Russia'],'США':['ЗША','United States'],
'Индонезия':['Інданезія','Indonesia'],'Пакистан':['Пакістан','Pakistan'],'Центральноафриканская Республика':['Цэнтральнаафрыканская Рэспубліка','Central African Republic'],
'Чад':['Чад','Chad'],'Сомали':['Самалі','Somalia'],'Нигер':['Нігер','Niger'],'Демократическая Республика Конго':['Дэмакратычная Рэспубліка Конга','Democratic Republic of the Congo'],
'Сан-Марино':['Сан-Марына','San Marino'],'Южная Корея':['Паўднёвая Карэя','South Korea'],'Украина':['Украіна','Ukraine'],'Монако':['Манака','Monaco'],'Ватикан':['Ватыкан','Vatican City'],
'ОАЭ':['ААЭ','United Arab Emirates'],'Катар':['Катар','Qatar'],'Кувейт':['Кувейт','Kuwait'],'Болгария':['Балгарыя','Bulgaria'],
'Сербия':['Сербія','Serbia'],'Молдова':['Малдова','Moldova'],'Маршалловы Острова':['Маршалавы Астравы','Marshall Islands'],'Албания':['Албанія','Albania'],
'Венесуэла':['Венесуэла','Venezuela'],'Сирия':['Сірыя','Syria'],'Афганистан':['Афганістан','Afghanistan'],'Судан':['Судан','Sudan'],
'Южный Судан':['Паўднёвы Судан','South Sudan'],'Бахрейн':['Бахрэйн','Bahrain'],'Монголия':['Манголія','Mongolia'],'Бурунди':['Бурундзі','Burundi'],
'Бразилия':['Бразілія','Brazil'],'Нигерия':['Нігерыя','Nigeria'],'Саудовская Аравия':['Саудаўская Аравія','Saudi Arabia'],'Иран':['Іран','Iran'],
'Австралия':['Аўстралія','Australia'],'Бангладеш':['Бангладэш','Bangladesh'],'Филиппины':['Філіпіны','Philippines'],'Марокко':['Марока','Morocco'],
'Вьетнам':['В’етнам','Vietnam'],'Великобритания':['Вялікабрытанія','United Kingdom'],'Ирландия':['Ірландыя','Ireland'],'Канада':['Канада','Canada'],
'Франция':['Францыя','France'],'Испания':['Іспанія','Spain'],'Италия':['Італія','Italy'],'Япония':['Японія','Japan'],
'Сингапур':['Сінгапур','Singapore'],'Чили':['Чылі','Chile'],'Норвегия':['Нарвегія','Norway'],'Греция':['Грэцыя','Greece'],
'Эстония':['Эстонія','Estonia'],'Мексика':['Мексіка','Mexico'],'Гаити':['Гаіці','Haiti'],'Мадагаскар':['Мадагаскар','Madagascar'],
'Замбия':['Замбія','Zambia'],'Германия':['Германія','Germany'],'Нидерланды':['Нідэрланды','Netherlands'],'Турция':['Турцыя','Türkiye'],
'Швеция':['Швецыя','Sweden'],'Дания':['Данія','Denmark'],'Финляндия':['Фінляндыя','Finland'],'Австрия':['Аўстрыя','Austria'],
'Бельгия':['Бельгія','Belgium'],'Хорватия':['Харватыя','Croatia'],'Кипр':['Кіпр','Cyprus'],'Чехия':['Чэхія','Czechia'],
'Венгрия':['Венгрыя','Hungary'],'Латвия':['Латвія','Latvia'],'Литва':['Літва','Lithuania'],'Люксембург':['Люксембург','Luxembourg'],
'Мальта':['Мальта','Malta'],'Польша':['Польшча','Poland'],'Португалия':['Партугалія','Portugal'],'Румыния':['Румынія','Romania'],
'Словакия':['Славакія','Slovakia'],'Словения':['Славенія','Slovenia'],'Боливия':['Балівія','Bolivia'],'Парагвай':['Парагвай','Paraguay'],
'Уругвай':['Уругвай','Uruguay'],'Беларусь':['Беларусь','Belarus'],
'Дели':['Дэлі','Delhi'],'Токио — Иокогама':['Токіа — Ёкагама','Tokyo–Yokohama'],'Шанхай':['Шанхай','Shanghai'],
'Дакка':['Дака','Dhaka'],'Сан-Паулу':['Сан-Паўлу','São Paulo'],'Мехико':['Мехіка','Mexico City'],'Каир':['Каір','Cairo'],
'Пекин':['Пекін','Beijing'],'Мумбаи (Бомбей)':['Мумбаі (Бамбей)','Mumbai'],'Осака — Кобе — Киото':['Осака — Кобэ — Кіёта','Osaka–Kobe–Kyoto'],
'Нью-Йорк':['Нью-Ёрк','New York'],'Карачи':['Карачы','Karachi'],'Чунцин':['Чунцын','Chongqing'],'Стамбул':['Стамбул','Istanbul'],
'Киншаса':['Кіншаса','Kinshasa'],'Москва':['Масква','Moscow'],'Босваш (Приатлантический)':['Босваш (Прыатлантычны)','BosWash (Northeastern)'],
'Чипитс (Приозёрный)':['Чыпітс (Прыазёрны)','ChiPitts (Great Lakes)'],'Голубой банан':['Блакітны банан','Blue Banana'],
'Визагмахангар':['Візагмахангар','Vizag–Mahanagar'],'Сан-Рио':['Сан-Рыа','San-Rio'],'Сансан (Калифорнийский)':['Сансан (Каліфарнійскі)','SanSan (Californian)'],
'Рандстад':['Рандстад','Randstad'],'Токайдо':['Токайда','Tokaido'],'Дельта реки Янцзы':['Дэльта ракі Янцзы','Yangtze River Delta'],
'Дельта Жемчужной реки (Гуандун)':['Дэльта Жамчужнай ракі (Гуандун)','Pearl River Delta (Guangdong)'],
'Toyota Motor':['Toyota Motor','Toyota Motor'],'Volkswagen Group':['Volkswagen Group','Volkswagen Group'],'Daimler':['Daimler','Daimler'],
'Европейский союз (ЕС)':['Еўрапейскі саюз (ЕС)','European Union (EU)'],'Североамериканское соглашение (ЮСМКА / USMCA)':['Паўночнаамерыканскае пагадненне (ЮСМКА / USMCA)','North American Trade Agreement (USMCA)'],'Южноамериканский общий рынок (МЕРКОСУР)':['Паўднёваамерыканскі агульны рынак (МЕРКАСУР)','Southern Common Market (MERCOSUR)'],
'ГЭС «Три ущелья»':['ГЭС «Тры цясніны»','Three Gorges Dam'],'ГЭС «Байхэтань»':['ГЭС «Байхэтань»','Baihetan Dam'],'ГЭС «Итайпу»':['ГЭС «Ітайпу»','Itaipu Dam'],
'АЭС «Хануль»':['АЭС «Хануль»','Hanul Nuclear Power Plant'],'АЭС «Касивадзаки-Карива»':['АЭС «Касівадзакі-Карыва»','Kashiwazaki-Kariwa Nuclear Power Plant'],'АЭС «Кори»':['АЭС «Коры»','Kori Nuclear Power Plant'],
'Порт Шанхай':['Порт Шанхай','Port of Shanghai'],'Порт Сингапур':['Порт Сінгапур','Port of Singapore'],'Порт Нинбо-Чжоушань':['Порт Нінбо-Чжоушань','Port of Ningbo-Zhoushan'],
'Аэропорт Атланта':['Аэрапорт Атланта','Atlanta Airport'],'Аэропорт Дубай':['Аэрапорт Дубай','Dubai Airport'],'Аэропорт Токио Ханэда':['Аэрапорт Токіа Ханэда','Tokyo Haneda Airport'],
'Лондон':['Лондан','London'],'Гонконг':['Ганконг','Hong Kong'],'Карьер Чукикамата':['Кар’ер Чукікамата','Chuquicamata open-pit mine'],
'Кузнецкий угольный бассейн':['Кузнецкі вугальны басейн','Kuznetsk Coal Basin'],'Рурский промышленный район':['Рурскі прамысловы раён','Ruhr industrial region'],
'Исландская вулканическая зона':['Ісландская вулканічная зона','Icelandic volcanic zone'],'Гималайский горный пояс':['Гімалайскі горны пояс','Himalayan mountain belt'],
'Арктика':['Арктыка','Arctic'],'Сахель':['Сахель','Sahel'],'Северный Китай':['Паўночны Кітай','North China'],'Антарктида — озоновая дыра':['Антарктыда — азонавая дзірка','Antarctica — ozone hole'],
'Аральское море':['Аральскае мора','Aral Sea'],'Озеро Чад':['Возера Чад','Lake Chad'],'Река Ганг':['Рака Ганг','Ganges River'],'Большой Барьерный риф':['Вялікі Бар’ерны рыф','Great Barrier Reef'],
'Большое тихоокеанское мусорное пятно':['Вялікае ціхаакіянскае смеццевае пляма','Great Pacific Garbage Patch'],'Эль-Ниньо — экваториальная часть Тихого океана':['Эль-Ніньё — экватарыяльная частка Ціхага акіяна','El Niño — equatorial Pacific'],
'Амазонские леса':['Амазонскія лясы','Amazon rainforest'],'Остров Борнео':['Востраў Барнэа','Borneo'],'Бассейн реки Конго':['Басейн ракі Конга','Congo Basin'],
'Экосистема Серенгети':['Экасістэма Серэнгеці','Serengeti ecosystem'],'Мадагаскарские экосистемы':['Экасістэмы Мадагаскара','Madagascar ecosystems'],
'Мексика — США':['Мексіка — ЗША','Mexico–United States corridor'],'Афганистан — Иран':['Афганістан — Іран','Afghanistan–Iran corridor'],
'Сирия — Турция':['Сірыя — Турцыя','Syria–Türkiye corridor'],'Россия — Украина':['Расія — Украіна','Russia–Ukraine corridor'],
'Индия — ОАЭ':['Індыя — ААЭ','India–UAE corridor'],
'Арабо-израильский конфликт':['Араба-ізраільскі канфлікт','Arab–Israeli conflict'],'Индо-пакистанский конфликт':['Інда-пакістанскі канфлікт','India–Pakistan conflict'],
'Корейский конфликт':['Карэйскі канфлікт','Korean conflict'],'Тайваньский конфликт':['Тайваньскі канфлікт','Taiwan conflict']
};
const types={
'Государство':['Дзяржава','Country'],'Городская агломерация':['Гарадская агламерацыя','Urban agglomeration'],
'Мегалополис':['Мегалапаліс','Megalopolis'],'Миграционный коридор':['Міграцыйны калідор','Migration corridor'],
'Транснациональная корпорация':['Транснацыянальная карпарацыя','Transnational corporation'],
'Интеграционное объединение':['Інтэграцыйнае аб’яднанне','Integration grouping'],
'Гидроэлектростанция':['Гідраэлектрастанцыя','Hydroelectric power station'],
'Атомная электростанция':['Атамная электрастанцыя','Nuclear power plant'],
'Морской порт':['Марскі порт','Seaport'],'Аэропорт':['Аэрапорт','Airport'],
'Финансовый центр':['Фінансавы цэнтр','Financial centre'],'Геоэкологический объект':['Геаэкалагічны аб’ект','Geoecological feature'],
'Региональный конфликт':['Рэгіянальны канфлікт','Regional conflict']
};
const detail={
'SRC:WB:2025':['Крыніца: Сусветны банк, ацэнкі 2025 года','Source: World Bank, 2025 estimates'],
'SRC:WB:2024':['Крыніца: Сусветны банк, паказчык за 2024 год','Source: World Bank, 2024 indicator'],
'SRC:WPP:2024':['Крыніца: ААН, World Population Prospects 2024; доля насельніцтва ва ўзросце 60+','Source: UN, World Population Prospects 2024; population aged 60+'],
'SRC:WPP:2024':['Крыніца: ААН, World Population Prospects 2024','Source: UN, World Population Prospects 2024'],
'SRC:UNHCR:2026':['Крыніца: УВКБ ААН, чэрвень 2026 года','Source: UNHCR, June 2026'],
'SRC:UNMIG:2024':['Крыніца: IOM World Migration Report 2026, калідоры 2024 года. Лінія на глобусе — схема паміж цэнтрамі краін, не дакладны шлях перамяшчэння','Source: IOM World Migration Report 2026, 2024 corridors. Globe line is a schematic link between country centres, not an exact travel path'],
'SRC:FAO:2024':['Крыніца: FAOSTAT, 2024 год','Source: FAOSTAT, 2024'],
'SRC:EIA:2024':['Крыніца: U.S. Energy Information Administration, 2024 год','Source: U.S. Energy Information Administration, 2024'],
'SRC:EI:2024':['Крыніца: Energy Institute, 2024 год','Source: Energy Institute, 2024'],
'SRC:IEA:2024':['Крыніца: International Energy Agency, 2024 год','Source: International Energy Agency, 2024'],
'SRC:EMBER:2024':['Крыніца: Ember, 2024 год','Source: Ember, 2024'],
'SRC:HYDRO:2025':['Крыніца: International Commission on Large Dams; магутнасць у МВт','Source: International Commission on Large Dams; capacity in MW'],
'SRC:NUCLEAR:2026':['Крыніца: IAEA PRIS і рэгулятарныя звесткі за 2026 год. Касівадзакі-Карыва: блок 6 аднавіў камерцыйную працу ў красавіку 2026 года; блокі 1–5 і 7 заставаліся спыненымі на 16.11.2026','Source: IAEA PRIS and 2026 regulator data. Kashiwazaki-Kariwa Unit 6 returned to commercial operation in April 2026; Units 1–5 and 7 remained suspended as of 16 Nov 2026'],
'SRC:USGS:2024':['Крыніца: USGS Mineral Commodity Summaries 2026, даныя за 2024 год','Source: USGS Mineral Commodity Summaries 2026, 2024 data'],
'SRC:WORLDSTEEL:2024':['Крыніца: World Steel Association, 2024 год','Source: World Steel Association, 2024'],
'SRC:BGS:2024':['Крыніца: British Geological Survey, World Mineral Production, 2024 год','Source: British Geological Survey, World Mineral Production, 2024'],
'SRC:ILZSG:2023':['Крыніца: International Lead and Zinc Study Group, 2023 год — апошні супастаўны зрэз у выкарыстанай табліцы','Source: International Lead and Zinc Study Group, 2023 — latest comparable table used'],
'SRC:ILZSG:2025':['Крыніца: International Lead and Zinc Study Group, 2025 год','Source: International Lead and Zinc Study Group, 2025'],
'SRC:UNCTAD:2024':['Крыніца: UNCTAD Review of Maritime Transport 2025, даныя за 2024 год','Source: UNCTAD Review of Maritime Transport 2025, 2024 data'],
'SRC:UNCTAD:FIBRE':['Крыніца: UNCTAD, Trends in natural and man-made fibres trade, вытворчасць за 2023 год','Source: UNCTAD, Trends in natural and man-made fibres trade, production data for 2023'],

'SRC:OICA:2024':['Крыніца: OICA, вытворчасць легкавых аўтамабіляў за 2024 год','Source: OICA, passenger car production, 2024'],
'SRC:VDW:2025':['Крыніца: VDW, Machine Tool Production 2025; папярэднія даныя','Source: VDW, Machine Tool Production 2025; preliminary data'],
'SRC:TFI:2024':['Крыніца: The Fertilizer Institute, вытворчасць фасфатных угнаенняў, 2024 год','Source: The Fertilizer Institute, phosphate fertilizer production, 2024'],
'SRC:ILO:2022':['Крыніца: ILO, звесткі аб сусветных экспартных ланцужках адзення, 2022 год','Source: ILO, global apparel export-chain data, 2022'],
'SRC:WTO:2024':['Крыніца: WTO Global Trade Outlook and Statistics, 2025; гандаль паслугамі за 2024 год','Source: WTO Global Trade Outlook and Statistics, 2025; 2024 services trade'],
'SRC:PORTS:2024':['Крыніца: Lloyd’s List One Hundred Container Ports 2025, абарот за 2024 год, TEU','Source: Lloyd’s List One Hundred Container Ports 2025, 2024 throughput, TEU'],
'SRC:ACI:2025':['Крыніца: Airports Council International, пасажырапаток за 2025 год','Source: Airports Council International, passenger traffic, 2025'],
'SRC:UNTOUR:2024':['Крыніца: UN Tourism; міжнародныя турыстычныя прыбыцці за 2024 год','Source: UN Tourism; international tourist arrivals, 2024'],
'SRC:GFCI:2026':['Крыніца: Global Financial Centres Index 40, верасень 2026 года','Source: Global Financial Centres Index 40, September 2026'],
'SRC:ITU:2026':['Крыніца: International Telecommunication Union, ICT Development Index 2026','Source: International Telecommunication Union, ICT Development Index 2026'],
'SRC:MEMBERSHIP':['Склад паказаны толькі для паўнапраўных дзяржаў-удзельніц; кандыдаты і асацыяваныя ўдзельнікі не ўключаны','Only full member states are highlighted; candidates and associate members are excluded'],
'SRC:USMCA:2026':['Паводле USTR, на ліпень 2026 года пагадненне заставалася ў сіле, але не было падоўжана ў цяперашнім выглядзе; працягваўся сумесны перагляд і перамовы','According to USTR, as of July 2026 the agreement remained in force but was not renewed in its current form; joint review and negotiations continued'],
'SRC:MERCOSUR:2026':['Балівія з’яўляецца дзяржавай-удзельніцай пасля ратыфікацыі ў ліпені 2024 года і мае пераходны тэрмін да чатырох гадоў для ўкаранення нарматыўнага acquis. Венесуэла прыпынена і не падсвечваецца','Bolivia is a State Party following ratification in July 2024 and has up to four years to incorporate the bloc’s acquis. Venezuela is suspended and is not highlighted'],
'SRC:CURRICULUM':['Абавязковы прыклад з вучэбнай праграмы','Required example from the curriculum'],
'SRC:TNC:CURRICULUM':['Прыклад транснацыянальнай карпарацыі з вучэбнай праграмы. Daimler — назва, выкарыстаная ў праграме; з 2022 года група называецца Mercedes-Benz Group','Transnational corporation example from the curriculum. Daimler is the name used in the curriculum; since 2022 the group has been named Mercedes-Benz Group'],
'SRC:URBAN:2025':['Дадатковы прыклад для параўнання гарадскіх рэгіёнаў; не замяняе абавязковы спіс праграмы','Additional example for comparing urban regions; does not replace the required curriculum list'],
'SRC:URBAN:EXTRA':['Дадатковы вучэбны прыклад','Additional teaching example'],
'ECO:ANTHRO':['Антрапагеннае ўздзеянне: здабыча, прамысловасць або змяненне землекарыстання','Anthropogenic impact: extraction, industry or land-use change'],
'ECO:NATURAL':['Прыродны працэс або з’ява','Natural process or phenomenon'],
'ECO:CLIMATE':['Прыродныя і антрапагенныя фактары змен клімату і атмасферных працэсаў','Natural and human drivers of climate and atmospheric change'],
'ECO:MIXED':['Спалучэнне прыродных ваганняў і антрапагеннага ўздзеяння','Combination of natural variability and human impact'],
'SRC:RESOURCE:CLASS':['Вучэбная тыпалогія: прыклады паводле агульнай забяспечанасці рэсурсамі і залежнасці ад імпарту; гэта не афіцыйны сусветны рэйтынг','Teaching typology: examples based on broad resource endowment and import dependence; not an official global ranking'],
'SRC:EEA:2005-2024':['Крыніца: European Environment Agency, змяненне спажывання першаснай энергіі за 2005–2024 гады','Source: European Environment Agency, change in primary energy consumption, 2005–2024']
};
const T=window.GLOBE_TRANSLATIONS;
if(T){
 const oldName=T.name,oldGroup=T.group,oldType=T.type,oldDetail=T.detail;
 T.name=function(n,l){const v=names[n];return v?(l==='be'?v[0]:l==='en'?v[1]:n):oldName(n,l)};
 T.group=function(n,b,l){const v=groupLabels[n];return v?(l==='be'?v.be:l==='en'?v.en:n):oldGroup(n,b,l)};
 T.type=function(n,l){const v=types[n];return v?(l==='be'?v[0]:l==='en'?v[1]:n):oldType(n,l)};
 T.detail=function(n,l){const v=detail[n];return v?(l==='be'?v[0]:l==='en'?v[1]:n):oldDetail(n,l)};
}
})();