/* Цифровая география. Имена географических объектов RU/BE/EN.
   Ключ — исходное русское наименование; координаты и списки хранятся отдельно. */
(function(){
'use strict';
const source=`
Автомагистраль М1 (Е30)|Аўтамагістраль М1 (Е30)|M1 motorway (E30)
Автомагистраль М8 (Е95)|Аўтамагістраль М8 (Е95)|M8 trunk road (E95)
Восточная Беларусь — экспедиция И. И. Лепёхина|Усходняя Беларусь — экспедыцыя І. І. Ляпёхіна|Eastern Belarus — I. I. Lepekhin expedition
Полесье — Западная экспедиция И. И. Жилинского|Палессе — Заходняя экспедыцыя І. І. Жылінскага|Polesia — I. I. Zhilinsky western expedition
Брестская область|Брэсцкая вобласць|Brest Region
Витебская область|Віцебская вобласць|Vitebsk Region
Гомельская область|Гомельская вобласць|Gomel Region
Гродненская область|Гродзенская вобласць|Grodno Region
Минская область|Мінская вобласць|Minsk Region
Могилёвская область|Магілёўская вобласць|Mogilev Region
СЭЗ «Минск»|СЭЗ «Мінск»|Minsk FEZ
СЭЗ «Гомель-Ратон»|СЭЗ «Гомель-Ратон»|Gomel-Raton FEZ
СЭЗ «Витебск»|СЭЗ «Віцебск»|Vitebsk FEZ
СЭЗ «Могилев»|СЭЗ «Магілёў»|Mogilev FEZ
СЭЗ «Гродноинвест»|СЭЗ «Гроднаінвест»|Grodnoinvest FEZ
СЭЗ «Брест»|СЭЗ «Брэст»|Brest FEZ
Браславские гряды|Браслаўскія грады|Braslaw Ridges
Витебская возвышенность|Віцебскае ўзвышша|Vitebsk Upland
Мозырская гряда|Мазырская града|Mazyr Ridge
Нарочано-Вилейская равнина|Нарачана-Вілейская раўніна|Narach–Vileyka Plain
Лидская равнина|Лідская раўніна|Lida Plain
Полоцкая низменность|Полацкая нізіна|Polatsk Lowland
Дривяты|Дрывяты|Dryviaty
Долгое|Доўгае|Douhaje
Заславское водохранилище|Заслаўскае вадасховішча|Zaslawye Reservoir
Днепровско-Бугский канал|Дняпроўска-Бугскі канал|Dnieper–Bug Canal
Августовский канал|Аўгустоўскі канал|Augustów Canal
Налибокский|Налібоцкі|Naliboki Reserve
Ельня|Ельня|Yelnya Reserve
Новополоцк|Наваполацк|Navapolatsk
Лида|Ліда|Lida
Молодечно|Маладзечна|Maladzechna
Жодино|Жодзіна|Zhodzina
Минская агломерация|Мінская агламерацыя|Minsk Agglomeration
Речицкое|Рэчыцкае|Rechytsa
Осташковичское|Асташкавіцкае|Astashkavichy
Старобинское|Старобінскае|Starobin
Петриковское|Петрыкаўскае|Petrykaw
Мозырское|Мазырскае|Mazyr
Руба|Руба|Ruba
Украинский щит|Украінскі шчыт|Ukrainian Shield
Белорусская антеклиза|Беларуская антэкліза|Belarusian Anteclise
Воронежская антеклиза|Варонежская антэкліза|Voronezh Anteclise
Оршанская впадина|Аршанская ўпадзіна|Orsha Depression
Подлясско-Брестская впадина|Падляска-Брэсцкая ўпадзіна|Podlasie–Brest Depression
Припятский прогиб|Прыпяцкі прагін|Pripyat Trough
Жлобинская седловина|Жлобінская седлавіна|Zhlobin Saddle
Полесская седловина|Палеская седлавіна|Polesie Saddle
Микашевичско-Житковичский выступ|Мікашэвіцка-Жыткавіцкі выступ|Mikashevichi–Zhitkovichi Basement Uplift
Евразия|Еўразія|Eurasia
Африка|Афрыка|Africa
Северная Америка|Паўночная Амерыка|North America
Южная Америка|Паўднёвая Амерыка|South America
Антарктида|Антарктыда|Antarctica
Австралия|Аўстралія|Australia
Европа|Еўропа|Europe
Азия|Азія|Asia
Америка|Амерыка|America
Тихий океан|Ціхі акіян|Pacific Ocean
Атлантический океан|Атлантычны акіян|Atlantic Ocean
Индийский океан|Індыйскі акіян|Indian Ocean
Северный Ледовитый океан|Паўночны Ледавіты акіян|Arctic Ocean
Альпы|Альпы|Alps
Кавказ|Каўказ|Caucasus Mountains
Уральские горы|Уральскія горы|Ural Mountains
Гималаи|Гімалаі|Himalayas
Джомолунгма (Эверест)|Джамалунгма (Эверэст)|Mount Everest (Chomolungma)
Кордильеры|Кардыльеры|Cordillera
Анды|Анды|Andes
Амазонская низменность|Амазонская нізіна|Amazon Basin
Восточно-Европейская равнина|Усходне-Еўрапейская раўніна|East European Plain
Западно-Сибирская равнина|Заходне-Сібірская раўніна|West Siberian Plain
Среднесибирское плоскогорье|Сярэднесібірскае пласкагор’е|Central Siberian Plateau
Средиземное море|Міжземнае мора|Mediterranean Sea
Черное море|Чорнае мора|Black Sea
Балтийское море|Балтыйскае мора|Baltic Sea
Баренцево море|Баранцава мора|Barents Sea
Красное море|Чырвонае мора|Red Sea
Мексиканский залив|Мексіканскі заліў|Gulf of Mexico
Бенгальский залив|Бенгальскі заліў|Bay of Bengal
Гибралтарский пролив|Гібралтарскі праліў|Strait of Gibraltar
Магелланов пролив|Магеланаў праліў|Strait of Magellan
Берингов пролив|Берынгаў праліў|Bering Strait
Нил|Ніл|Nile
Амазонка|Амазонка|Amazon River
Миссисипи|Місісіпі|Mississippi River
Волга|Волга|Volga River
Енисей|Енісей|Yenisei River
Байкал|Байкал|Lake Baikal
Каспийское море|Каспійскае мора|Caspian Sea
Виктория|Вікторыя|Lake Victoria
Впадина Конго|Упадзіна Конга|Congo Basin
Пустыня Сахара|Пустыня Сахара|Sahara Desert
Килиманджаро|Кіліманджара|Mount Kilimanjaro
Река Замбези|Рака Замбезі|Zambezi River
Водопад Виктория|Вадаспад Вікторыя|Victoria Falls
Остров Мадагаскар|Востраў Мадагаскар|Madagascar Island
Мыс Альмади|Мыс Альмадзі|Cape Almadies
Мыс Игольный|Ігольны мыс|Cape Agulhas
Мыс Рас-Хафун|Мыс Рас-Хафун|Cape Hafun
Мыс Зелёный|Зялёны мыс|Cap-Vert
Мыс Бен-Секка|Мыс Бен-Сека|Ras Ben Sakka
Большой Водораздельный хребет|Вялікі Водападзельны хрыбет|Great Dividing Range
Река Муррей|Рака Мурэй|Murray River
Озеро Эйр-Норт|Возера Эйр-Норт|Lake Eyre North
Большая Песчаная пустыня|Вялікая Пясчаная пустыня|Great Sandy Desert
Вулкан Эребус|Вулкан Эрэбус|Mount Erebus
Станция «Восток»|Станцыя «Усход»|Vostok Station
Аконкагуа|Аканкагуа|Aconcagua
Оринокская низменность|Арынокская нізіна|Orinoco Lowlands
Река Парана|Рака Парана|Paraná River
Озеро Титикака|Возера Тытыкака|Lake Titicaca
Денали (Мак-Кинли)|Дэналі (Мак-Кінлі)|Denali (Mount McKinley)
Река Маккензи|Рака Макензі|Mackenzie River
Великие озёра|Вялікія азёры|Great Lakes
Верхнее|Верхняе|Lake Superior
Мичиган|Мічыган|Lake Michigan
Гурон|Гурон|Lake Huron
Эри|Эры|Lake Erie
Онтарио|Антарыа|Lake Ontario
Монблан|Манблан|Mont Blanc
Скандинавские горы|Скандынаўскія горы|Scandinavian Mountains
Тибетское нагорье|Тыбецкае нагор’е|Tibetan Plateau
Аравийский полуостров|Аравійскі паўвостраў|Arabian Peninsula
Янцзы|Янцзы|Yangtze River
Хуанхэ|Хуанхэ|Yellow River
Обь|Об|Ob River
Ладожское озеро|Ладажскае возера|Lake Ladoga
Женевское озеро|Жэнеўскае возера|Lake Geneva
Белорусская гряда|Беларуская града|Belarusian Ridge
Минская возвышенность|Мінскае ўзвышша|Minsk Upland
Новогрудская возвышенность|Навагрудскае ўзвышша|Navahrudak Upland
Ошмянская возвышенность|Ашмянскае ўзвышша|Ashmyany Upland
Гора Дзержинская|Гара Дзяржынская|Dzyarzhynskaya Hill
Полесская низменность|Палеская нізіна|Polesie Lowland
Центральноберезинская равнина|Цэнтральнабярэзінская раўніна|Central Berezina Plain
Днепр|Дняпро|Dnieper River
Припять|Прыпяць|Pripyat River
Сож|Сож|Sozh River
Березина|Бярэзіна|Berezina River
Западная Двина|Заходняя Дзвіна|Western Dvina River
Неман|Нёман|Neman River
Вилия|Вілія|Viliya River
Западный Буг|Заходні Буг|Western Bug River
Нарочь|Нарач|Lake Narach
Освейское|Асвейскае|Lake Asveya
Червоное|Чырвонае|Chyrvonaye Lake
Браславские озёра|Браслаўскія азёры|Braslaw Lakes
Ушачские озёра|Ушацкія азёры|Ushachy Lakes
Вилейское водохранилище|Вілейскае вадасховішча|Vileyka Reservoir
Брест|Брэст|Brest
Витебск|Віцебск|Vitebsk
Гомель|Гомель|Gomel
Гродно|Гродна|Grodno
Минск|Мінск|Minsk
Могилёв|Магілёў|Mogilev
Барановичи|Баранавічы|Baranavichy
Бобруйск|Бабруйск|Babruysk
Борисов|Барысаў|Barysaw
Мозырь|Мазыр|Mazyr
Орша|Орша|Orsha
Пинск|Пінск|Pinsk
Полоцк|Полацк|Polatsk
Солигорск|Салігорск|Salihorsk
Березинский биосферный заповедник|Бярэзінскі біясферны запаведнік|Berezinsky Biosphere Reserve
Беловежская пуща|Белавежская пушча|Białowieża Forest
Браславские озёра (нацпарк)|Браслаўскія азёры (нацпарк)|Braslaw Lakes National Park
Припятский|Прыпяцкі|Pripyatsky National Park
Нарочанский|Нарачанскі|Narachansky National Park
Россия|Расія|Russia
Канада|Канада|Canada
Китай|Кітай|China
США|ЗША|United States
Бразилия|Бразілія|Brazil
Индия|Індыя|India
Индонезия|Інданезія|Indonesia
Пакистан|Пакістан|Pakistan
Бахрейн|Бахрэйн|Bahrain
Монголия|Манголія|Mongolia
Катар|Катар|Qatar
Папуа — Новая Гвинея|Папуа — Новая Гвінея|Papua New Guinea
Токио|Токіа|Tokyo
Дели|Дэлі|Delhi
Шанхай|Шанхай|Shanghai
Саудовская Аравия|Саудаўская Аравія|Saudi Arabia
Германия|Германія|Germany
Япония|Японія|Japan
Сингапур|Сінгапур|Singapore
Роттердам|Ратэрдам|Rotterdam
Дубай|Дубай|Dubai
Панамский канал|Панамскі канал|Panama Canal
Токио — Иокогама|Токіа — Ёкагама|Tokyo–Yokohama
Дакка|Дака|Dhaka
Сан-Паулу|Сан-Паўлу|São Paulo
Мехико|Мехіка|Mexico City
Каир|Каір|Cairo
Пекин|Пекін|Beijing
Мумбаи (Бомбей)|Мумбаі (Бамбей)|Mumbai (Bombay)
Осака — Кобе — Киото|Осака — Кобэ — Кіёта|Osaka–Kobe–Kyoto
Нью-Йорк|Нью-Ёрк|New York
Карачи|Карачы|Karachi
Чунцин|Чунцын|Chongqing
Стамбул|Стамбул|Istanbul
Киншаса|Кіншаса|Kinshasa
Москва|Масква|Moscow
Турин|Турын|Turin
Генуя|Генуя|Genoa
Милан|Мілан|Milan
Босваш (Приатлантический)|Босваш (Прыатлантычны)|BosWash (Northeast Corridor)
Чипитс (Приозёрный)|Чыпітс (Прыазёрны)|ChiPitts (Great Lakes)
Сансан (Калифорнийский)|Сансан (Каліфарнійскі)|SanSan (California)
Голубой банан|Блакітны банан|Blue Banana
Рандстад|Рандстад|Randstad
Токайдо|Токайда|Tōkaidō
Дельта реки Янцзы|Дэльта ракі Янцзы|Yangtze River Delta
Дельта Жемчужной реки (Гуандун)|Дэльта Жамчужнай ракі (Гуандун)|Pearl River Delta (Guangdong)
Сан-Рио|Сан-Рыу|San-Rio
Карьер Чукикамата|Кар’ер Чукікамата|Chuquicamata Mine
Аральское море|Аральскае мора|Aral Sea
Кузнецкий угольный бассейн|Кузнецкі вугальны басейн|Kuznetsk Coal Basin
Рурский промышленный район|Рурскі прамысловы раён|Ruhr Industrial Region
Арктика|Арктыка|Arctic
Сахель|Сахель|Sahel
Северный Китай|Паўночны Кітай|Northern China
Озеро Чад|Возера Чад|Lake Chad
Река Ганг|Рака Ганг|Ganges River
Большой Барьерный риф|Вялікі Бар’ерны рыф|Great Barrier Reef
Амазонские леса|Амазонскія лясы|Amazon Rainforest
Борнео|Барнэа|Borneo
Большое тихоокеанское мусорное пятно|Вялікая ціхаакіянская смеццевая пляма|Great Pacific Garbage Patch
Сомали|Самалі|Somalia
Нигер|Нігер|Niger
Бангладеш|Бангладэш|Bangladesh
Нигерия|Нігерыя|Nigeria
Норвегия|Нарвегія|Norway
Атлас|Атлас|Atlas Mountains
Массив Винсон|Масіў Вінсан|Vinson Massif
Везувий|Везувій|Mount Vesuvius
Гекла|Гекла|Hekla
Ключевская Сопка|Ключэўская Сопка|Klyuchevskaya Sopka
Лаврентийская возвышенность|Лаўрэнційскае ўзвышша|Laurentian Upland
Впадина Гхор|Упадзіна Гхор|Ghor Depression
Срединно-Атлантический хребет|Сярэдзінна-Атлантычны хрыбет|Mid-Atlantic Ridge
Марианский желоб|Марыянскі жолаб|Mariana Trench
Северо-Восточная котловина|Паўночна-Усходняя катлавіна|Northeast Pacific Basin
Тихоокеанское вулканическое (огненное) кольцо|Ціхаакіянскае вулканічнае (вогненнае) кальцо|Pacific Ring of Fire
Гвинейский залив|Гвінейскі заліў|Gulf of Guinea
Гольфстрим|Гальфстрым|Gulf Stream
Течение Западных ветров|Цячэнне Заходніх вятроў|West Wind Drift
Западно-Сибирский артезианский бассейн|Заходне-Сібірскі артэзіянскі басейн|West Siberian Artesian Basin
Конго|Конга|Congo River
Муррей|Мурэй|Murray River
Мертвое море|Мёртвае мора|Dead Sea
Водопад Анхель|Вадаспад Анхель|Angel Falls
Ледник Федченко|Ледавік Федчанкі|Fedchenko Glacier
Васюганские болота|Васюганскія балоты|Vasyugan Swamps

Австралийская платформа|Аўстралійская платформа|Australian Platform
Аденский залив|Адэнскі заліў|Gulf of Aden
Альпийско-Гималайский складчатый пояс|Альпійска-Гімалайскі складкавы пояс|Alpine–Himalayan Orogenic Belt
Аляскинское течение|Аляскінскае цячэнне|Alaska Current
Амур|Амур|Amur River
Антарктическая платформа|Антарктычная платформа|East Antarctic Platform
Антарктические Анды|Антарктычныя Анды|Antarctic Andes
Антарктический полуостров|Антарктычны паўвостраў|Antarctic Peninsula
Аппалачи|Апалачы|Appalachian Mountains
Аравийская платформа|Аравійская платформа|Arabian Platform
Аравийское море|Аравійскае мора|Arabian Sea
Бенгельское течение|Бенгельскае цячэнне|Benguela Current
Берингово море|Берынгава мора|Bering Sea
Бискайский залив|Біскайскі заліў|Bay of Biscay
Большая пустыня Виктория|Вялікая пустыня Вікторыя|Great Victoria Desert
Большие Зондские острова|Вялікія Зондскія астравы|Greater Sunda Islands
Большое Медвежье озеро|Вялікае Мядзведжае возера|Great Bear Lake
Большое Солёное озеро|Вялікае Салёнае возера|Great Salt Lake
Большой Австралийский залив|Вялікі Аўстралійскі заліў|Great Australian Bight
Большой Бассейн|Вялікі Басейн|Great Basin
Бразильское плоскогорье|Бразільскае пласкагор’е|Brazilian Highlands
Бразильское течение|Бразільскае цячэнне|Brazil Current
Великая Китайская равнина|Вялікая Кітайская раўніна|North China Plain
Великие равнины|Вялікія раўніны|Great Plains
Водопад Игуасу|Вадаспад Ігуасу|Iguazú Falls
Восточно-Африканское плоскогорье|Усходне-Афрыканскае пласкагор’е|East African Plateau
Восточно-Европейская платформа|Усходне-Еўрапейская платформа|East European Platform
Впадина Бентли|Упадзіна Бентлі|Bentley Subglacial Trench
Впадина Долина Смерти|Упадзіна Даліна Смерці|Death Valley
Впадина озера Ассаль|Упадзіна возера Асаль|Lake Assal Depression
Вулкан Камерун|Вулкан Камерун|Mount Cameroon
Вулкан Килауэа|Вулкан Кілаўэа|Kīlauea
Вулкан Котопахи|Вулкан Катапахі|Cotopaxi
Вулкан Орисаба|Вулкан Арысаба|Pico de Orizaba
Вулкан Фудзияма|Вулкан Фудзіяма|Mount Fuji
Гавайские острова|Гавайскія астравы|Hawaiian Islands
Гвианское плоскогорье|Гвіянскае пласкагор’е|Guiana Highlands
Гора Косцюшко|Гара Касцюшкі|Mount Kosciuszko
Гудзонов залив|Гудзонаў заліў|Hudson Bay
Девисов пролив|Дэвісавы праліў|Davis Strait
Драконовы горы|Драконавы горы|Drakensberg
Дунай|Дунай|Danube
Евразийская литосферная плита|Еўразійская літасферная пліта|Eurasian Plate
Залив Аляска|Заліў Аляска|Gulf of Alaska
Залив Карпентария|Заліў Карпентарыя|Gulf of Carpentaria
Залив Ла-Плата|Заліў Ла-Плата|Río de la Plata
Западно-Австралийское плоскогорье|Заходне-Аўстралійскае пласкагор’е|Western Plateau
Западно-Сибирская плита|Заходне-Сібірская пліта|West Siberian Plate (platform)
Зондский жёлоб|Зондскі жолаб|Sunda Trench
Индо-Гангская низменность|Інда-Гангская нізіна|Indo-Gangetic Plain
Индостанская платформа|Індастанская платформа|Indian Platform
Калифорнийское течение|Каліфарнійскае цячэнне|California Current
Канадская котловина|Канадская катлавіна|Canada Basin
Канадский Арктический архипелаг|Канадскі Арктычны архіпелаг|Canadian Arctic Archipelago
Капские горы|Капскія горы|Cape Fold Mountains
Карибское море|Карыбскае мора|Caribbean Sea
Карпаты|Карпаты|Carpathian Mountains
Лабрадорское течение|Лабрадорскае цячэнне|Labrador Current
Лаплатская низменность|Лаплацкая нізіна|La Plata Lowlands
Лена|Лена|Lena River
Мексиканское нагорье|Мексіканскае нагор’е|Mexican Plateau
Мозамбикский пролив|Мазамбікскі праліў|Mozambique Channel
Мозамбикское течение|Мазамбікскае цячэнне|Mozambique Current
Море Росса|Мора Роса|Ross Sea
Море Уэдделла|Мора Уэдэла|Weddell Sea
Ниагарский водопад|Ніягарскі вадаспад|Niagara Falls
Новая Гвинея|Новая Гвінея|New Guinea
Новая Зеландия|Новая Зеландыя|New Zealand
Озеро Восток|Возера Усход|Lake Vostok
Озеро Танганьика|Возера Танганьіка|Lake Tanganyika
Остров Великобритания|Востраў Вялікабрытанія|Great Britain
Остров Гренландия|Востраў Грэнландыя|Greenland
Остров Исландия|Востраў Ісландыя|Iceland
Остров Огненная Земля|Востраў Вогненная Зямля|Isla Grande de Tierra del Fuego
Охотское море|Ахоцкае мора|Sea of Okhotsk
Памир|Памір|Pamir Mountains
Персидский залив|Персідскі заліў|Persian Gulf
Перуанское течение|Перуанскае цячэнне|Humboldt Current
Пиренеи|Пірэнеі|Pyrenees
Пиренейский полуостров|Пірэнейскі паўвостраў|Iberian Peninsula
Плоскогорье Декан|Пласкагор'е Дэкан|Deccan Plateau
Полуостров Арнем-Ленд|Паўвостраў Арнем-Ленд|Arnhem Land Peninsula
Полуостров Индокитай|Паўвостраў Індакітай|Indochinese Peninsula
Полуостров Индостан|Паўвостраў Індастан|Indian Peninsula
Полуостров Кейп-Йорк|Паўвостраў Кейп-Ёрк|Cape York Peninsula
Полуостров Лабрадор|Паўвостраў Лабрадор|Labrador Peninsula
Полуостров Сомали|Паўвостраў Самалі|Somali Peninsula
Прикаспийская низменность|Прыкаспійская нізіна|Caspian Depression
Пролив Босфор|Праліў Басфор|Bosporus Strait
Пролив Дрейка|Праліў Дрэйка|Drake Passage
Пустыня Атакама|Пустыня Атакама|Atacama Desert
Пустыня Гоби|Пустыня Гобі|Gobi Desert
Пустыня Намиб|Пустыня Наміб|Namib Desert
Пустыня Руб-эль-Хали|Пустыня Руб-эль-Халі|Rub’ al Khali
Река Дарлинг|Рака Дарлінг|Darling River
Река Колорадо|Рака Каларада|Colorado River
Река Купер-Крик|Рака Купер-Крык|Cooper Creek
Река Нигер|Рака Нігер|Niger River
Река Ориноко|Рака Арынока|Orinoco River
Река Святого Лаврентия|Рака Святога Лаўрэнція|St. Lawrence River
Река Юкон|Рака Юкан|Yukon River
Северное Пассатное течение|Паўночнае Пасатнае цячэнне|North Equatorial Current
Северо-Американская платформа|Паўночна-Амерыканская платформа|North American Platform
Северо-Атлантическое течение|Паўночна-Атлантычнае цячэнне|North Atlantic Current
Скалистые горы|Скалістыя горы|Rocky Mountains
Скандинавский полуостров|Скандынаўскі паўвостраў|Scandinavian Peninsula
Суэцкий канал|Суэцкі канал|Suez Canal
Тасмания|Тасманія|Tasmania
Течение Куросио|Цячэнне Курасіа|Kuroshio Current
Тихоокеанская литосферная плита|Ціхаакіянская літасферная пліта|Pacific Plate
Тихоокеанский складчатый пояс|Ціхаакіянскі складкавы пояс|Circum-Pacific Orogenic Belt
Трансантарктические горы|Трансантарктычныя горы|Transantarctic Mountains
Тянь-Шань|Цянь-Шань|Tian Shan
Урало-Монгольский складчатый пояс|Урала-Мангольскі складкавы пояс|Ural–Mongol Fold Belt
Центральные равнины|Цэнтральныя раўніны|Central Lowland
Чилийский жёлоб|Чылійскі жолаб|Peru-Chile Trench
Шельфовый ледник Росса|Шэльфавы ледавік Роса|Ross Ice Shelf
Эфиопское нагорье|Эфіопскае нагор’е|Ethiopian Highlands
Южно-Американская платформа|Паўднёва-Амерыканская платформа|South American Platform
Южно-Китайское море|Паўднёва-Кітайскае мора|South China Sea
Южное Пассатное течение|Паўднёвае Пасатнае цячэнне|South Equatorial Current
Японские острова|Японскія астравы|Japanese Archipelago
Австралийский Союз|Аўстралійскі Саюз|Commonwealth of Australia
Азербайджан|Азербайджан|Azerbaijan
Александрия|Александрыя|Alexandria
Алжир|Алжыр|Algeria
Аппалачский угольный бассейн|Апалачскі вугальны басейн|Appalachian Coal Basin
Аргентина|Аргенціна|Argentina
Армения|Арменія|Armenia
Архангельск|Архангельск|Arkhangelsk
Астана|Астана|Astana
Афины|Афіны|Athens
Ашхабад|Ашхабад|Ashgabat
Баку|Баку|Baku
Березники|Беразнікі|Berezniki
Берлин|Берлін|Berlin
Бишкек|Бішкек|Bishkek
Богота|Багата|Bogotá
Бразилиа|Бразіліа|Brasília
Братск|Братск|Bratsk
Буэнос-Айрес|Буэнас-Айрэс|Buenos Aires
Варшава|Варшава|Warsaw
Вашингтон|Вашынгтон|Washington, D.C.
Великобритания|Вялікабрытанія|United Kingdom
Веллингтон|Велінгтан|Wellington
Вильнюс|Вільнюс|Vilnius
Волго-Уральская нефтегазоносная провинция|Волга-Уральская нафтагазаносная правінцыя|Volga–Ural Petroleum Province
Греция|Грэцыя|Greece
Грузия|Грузія|Georgia
Дания|Данія|Denmark
Душанбе|Душанбэ|Dushanbe
Египет|Егіпет|Egypt
Ереван|Ерэван|Yerevan
Западно-Африканская нефтегазоносная провинция|Заходне-Афрыканская нафтагазаносная правінцыя|West African Petroleum Province
Западно-Сибирская нефтегазоносная провинция|Заходне-Сібірская нафтагазаносная правінцыя|West Siberian Petroleum Province
Испания|Іспанія|Spain
Италия|Італія|Italy
Йоханнесбург|Ёханэсбург|Johannesburg
Казань|Казань|Kazan
Казахстан|Казахстан|Kazakhstan
Калининград|Калінінград|Kaliningrad
Канберра|Канбера|Canberra
Канско-Ачинский буроугольный бассейн|Канска-Ачынскі буравугальны басейн|Kansk–Achinsk Lignite Basin
Каражас|Каражас|Carajás
Кейптаун|Кейптаўн|Cape Town
Киев|Кіеў|Kyiv
Колумбия|Калумбія|Colombia
Копенгаген|Капенгаген|Copenhagen
Кыргызстан|Кыргызстан|Kyrgyzstan
Латвия|Латвія|Latvia
Лима|Ліма|Lima
Лиссабон|Лісабон|Lisbon
Литва|Літва|Lithuania
Лондон|Лондан|London
Лос-Анджелес|Лос-Анджэлес|Los Angeles
Мадрид|Мадрыд|Madrid
Мексика|Мексіка|Mexico
Мексиканская нефтегазоносная провинция|Мексіканская нафтагазаносная правінцыя|Gulf of Mexico Petroleum Province
Мельбурн|Мельбурн|Melbourne
Монреаль|Манрэаль|Montreal
Мумбаи|Мумбаі|Mumbai
Мурманск|Мурманск|Murmansk
Набережные Челны|Набярэжныя Чаўны|Naberezhnye Chelny
Нефтегазоносная провинция Персидского залива|Нафтагазаносная правінцыя Персідскага заліва|Persian Gulf Petroleum Province
Нефтегазоносная провинция Северного моря|Нафтагазаносная правінцыя Паўночнага мора|North Sea Petroleum Province
Нижний Новгород|Ніжні Ноўгарад|Nizhny Novgorod
Новороссийск|Наварасійск|Novorossiysk
Норильск|Нарыльск|Norilsk
Омск|Омск|Omsk
Осло|Осла|Oslo
Оттава|Атава|Ottawa
Париж|Парыж|Paris
Перу|Перу|Peru
Печорский угольный бассейн|Пячорскі вугальны басейн|Pechora Coal Basin
Польша|Польшча|Poland
Португалия|Партугалія|Portugal
Претория|Прэторыя|Pretoria
Рига|Рыга|Riga
Рим|Рым|Rome
Рио-де-Жанейро|Рыа-дэ-Жанейра|Rio de Janeiro
Сан-Франциско|Сан-Францыска|San Francisco
Сантьяго|Сант’яга|Santiago
Сибирская металлургическая база|Сібірская металургічная база|Siberian Metallurgical Base
Сидней|Сіднэй|Sydney
Соликамск|Салікамск|Solikamsk
Стокгольм|Стакгольм|Stockholm
Таджикистан|Таджыкістан|Tajikistan
Таллин|Талін|Tallinn
Ташкент|Ташкент|Tashkent
Тбилиси|Тбілісі|Tbilisi
Тимано-Печорская нефтегазоносная провинция|Цімана-Пячорская нафтагазаносная правінцыя|Timan–Pechora Petroleum Province
Тольятти|Тальяці|Tolyatti
Торонто|Таронта|Toronto
Транссибирская железнодорожная магистраль|Транссібірская чыгуначная магістраль|Trans-Siberian Railway
Тунгусский угольный бассейн|Тунгускі вугальны басейн|Tunguska Coal Basin
Туркменистан|Туркменістан|Turkmenistan
Узбекистан|Узбекістан|Uzbekistan
Украина|Украіна|Ukraine
Уральская металлургическая база|Уральская металургічная база|Ural Metallurgical Base
Урукум|Урукум|Urucum
Финляндия|Фінляндыя|Finland
Франция|Францыя|France
Хамерсли|Хамерслі|Hamersley
Хельсинки|Хельсінкі|Helsinki
Центральная металлургическая база|Цэнтральная металургічная база|Central Metallurgical Base
Чили|Чылі|Chile
Швеция|Швецыя|Sweden
Эстония|Эстонія|Estonia
ЮАР|ПАР|South Africa
`.trim();
const names={be:Object.create(null),en:Object.create(null)};
for(const row of source.split('\n')){const [ru,be,en]=row.split('|');if(ru&&be&&en){names.be[ru]=be;names.en[ru]=en;}}
const groupEn=`
Каналы Беларуси|Belarus canals
Агломерации Беларуси|Belarus agglomerations
Месторождения полезных ископаемых|Mineral deposits
Тектоническое строение Беларуси|Tectonic structure of Belarus
Материки|Continents
Части света|World regions
Океаны|Oceans
Литосфера — горы и вершины|Lithosphere — mountains and peaks
Литосфера — равнины|Lithosphere — plains and plateaus
Гидросфера — моря|Hydrosphere — seas
Гидросфера — заливы|Hydrosphere — bays and gulfs
Гидросфера — проливы|Hydrosphere — straits
Гидросфера — реки|Hydrosphere — rivers
Гидросфера — озёра|Hydrosphere — lakes
Африка — рельеф и пустыни|Africa — landforms and deserts
Африка — воды и острова|Africa — waters and islands
Африка — мысы|Africa — capes
Австралия|Australia
Антарктида|Antarctica
Южная Америка|South America
Северная Америка — горы и реки|North America — mountains and rivers
Северная Америка — Великие озёра|North America — Great Lakes
Евразия — горы и нагорья|Eurasia — mountains and highlands
Евразия — полуостров|Eurasia — peninsula
Евразия — реки|Eurasia — rivers
Евразия — озёра|Eurasia — lakes
Рельеф — гряда и возвышенности|Relief — ridges and uplands
Рельеф — низменности и равнины|Relief — lowlands and plains
Реки Беларуси|Rivers of Belarus
Озёра и водохранилища|Lakes and reservoirs
Соседние страны Беларуси|Belarus neighbouring countries
Административные области Беларуси|Belarus administrative regions
Свободные экономические зоны Беларуси|Free economic zones of Belarus
Международные транспортные магистрали Беларуси|International transport routes of Belarus
Районы экспедиционных исследований Беларуси|Expedition research areas of Belarus
Областные центры Беларуси|Regional capitals of Belarus
Другие города Беларуси|Other cities of Belarus
Особо охраняемые природные территории|Protected natural areas
Крупнейшие страны мира|Largest countries
Размещение и расселение населения|Population distribution and settlement
Мировое хозяйство — учебные ориентиры|World economy — examples
15 агломераций — учебная подборка|15 urban agglomerations — teaching list
Европейский ориентир — Москва|European example — Moscow
Мегалополисы — Северная Америка|Megalopolises — North America
Мегалополисы — Европа|Megalopolises — Europe
Мегалополисы — Азия|Megalopolises — Asia
Мегалополисы — Латинская Америка|Megalopolises — Latin America
Геоэкологические проблемы литосферы|Geoecological problems of the lithosphere
Атмосфера и климат|Atmosphere and climate
Воды и биосфера|Water and biosphere
Социально-экономические проблемы|Socioeconomic problems
Литосфера — вулканы|Lithosphere — volcanoes
Литосфера — океаническое дно и тектонические структуры|Lithosphere — ocean floor and tectonic structures
Гидросфера — океанические течения|Hydrosphere — ocean currents
Гидросфера — подземные воды|Hydrosphere — groundwater
Гидросфера — водопады, ледники и болота|Hydrosphere — waterfalls, glaciers and wetlands
Тектоническое строение Земли|Tectonic structure of Earth
Африка|Africa
Мировой океан|World Ocean
Австралия и Океания|Australia and Oceania
Северная Америка|North America
Евразия|Eurasia
Мировые минерально-сырьевые районы|World mineral resource regions
Россия — добывающая и металлургическая промышленность|Russia — mining and metallurgy
Россия — промышленные центры и транспорт|Russia — industrial centres and transport
Европа — столицы и экономические центры|Europe — capitals and economic centres
Италия — промышленный треугольник|Italy — industrial triangle
Азия — столицы и экономические центры|Asia — capitals and economic centres
Северная Америка — столицы и экономические центры|North America — capitals and economic centres
Южная Америка — столицы и экономические центры|South America — capitals and economic centres
Африка, Австралия и Океания — столицы и экономические центры|Africa, Australia and Oceania — capitals and economic centres
Государства|Countries
`.trim();
const groupsEn=Object.fromEntries(groupEn.split('\n').map(s=>s.split('|')));
const types=`
Административная область|Адміністрацыйная вобласць|Administrative region
Свободная экономическая зона|Свабодная эканамічная зона|Free economic zone
Заказник|Заказнік|Nature reserve
Месторождение нефти|Радовішча нафты|Oil field
Месторождение калийных солей|Радовішча калійных солей|Potash deposit
Месторождение каменной соли|Радовішча каменнай солі|Rock salt deposit
Месторождение доломитов|Радовішча даламітаў|Dolomite deposit
Щит фундамента|Шчыт фундамента|Basement shield
Антеклиза|Антэкліза|Anteclise
Тектоническая впадина|Тэктанічная ўпадзіна|Tectonic depression
Тектонический прогиб|Тэктанічны прагін|Tectonic trough
Тектоническая седловина|Тэктанічная седлавіна|Tectonic saddle
Выступ фундамента|Выступ фундамента|Basement uplift
Материк|Мацерык|Continent
Часть света|Частка свету|World region
Океан|Акіян|Ocean
Горы|Горы|Mountains
Горная система|Горная сістэма|Mountain system
Вершина|Вяршыня|Peak
Горная вершина|Горная вяршыня|Mountain peak
Низменность|Нізіна|Lowland
Равнина|Раўніна|Plain
Плоскогорье|Пласкагор’е|Plateau
Нагорье|Нагор’е|Highland
Море|Мора|Sea
Море-озеро|Мора-возера|Inland sea
Залив|Заліў|Bay
Пролив|Праліў|Strait
Река|Рака|River
Озеро|Возера|Lake
Группа озёр|Група азёр|Group of lakes
Впадина|Упадзіна|Basin
Пустыня|Пустыня|Desert
Вулкан|Вулкан|Volcano
Вулкан, вершина|Вулкан, вяршыня|Volcano, peak
Водопад|Вадаспад|Waterfall
Остров|Востраў|Island
Мыс|Мыс|Cape
Полуостров|Паўвостраў|Peninsula
Высшая точка Беларуси|Найвышэйшы пункт Беларусі|Highest point in Belarus
Озеро, крупнейшее в Беларуси|Возера, найбуйнейшае ў Беларусі|Largest lake in Belarus
Гряда|Града|Ridge
Возвышенность|Узвышша|Upland
Приток Днепра|Прыток Дняпра|Dnieper tributary
Приток Немана|Прыток Нёмана|Neman tributary
Водохранилище|Вадасховішча|Reservoir
Областной центр|Абласны цэнтр|Regional capital
Столица|Сталіца|Capital
Город|Горад|City
Биосферный заповедник|Біясферны запаведнік|Biosphere reserve
Национальный парк|Нацыянальны парк|National park
Антарктическая станция|Антарктычная станцыя|Antarctic research station
Площадь и население|Плошча і насельніцтва|Area and population
Площадь|Плошча|Area
Население|Насельніцтва|Population
Высокая плотность|Высокая шчыльнасць|High population density
Низкая плотность|Нізкая шчыльнасць|Low population density
Высокая урбанизация|Высокая урбанізацыя|High urbanization
Низкая урбанизация|Нізкая урбанізацыя|Low urbanization
Агломерация|Агламерацыя|Urban agglomeration
Производство|Вытворчасць|Manufacturing
Сельское хозяйство|Сельская гаспадарка|Agriculture
Нефть|Нафта|Oil
Промышленность|Прамысловасць|Industry
Порт и финансы|Порт і фінансы|Port and finance
Морской порт|Марскі порт|Seaport
Транспорт|Транспарт|Transport
Морской транспорт|Марскі транспарт|Marine transport
Добыча меди|Здабыча медзі|Copper mining
Деградация ландшафта|Дэградацыя ландшафту|Landscape degradation
Горнодобывающая деятельность|Горназдабыўная дзейнасць|Mining
Промышленный район|Прамысловы раён|Industrial region
Потепление|Пацяпленне|Warming
Опустынивание|Апустыньванне|Desertification
Загрязнение воздуха|Забруджванне паветра|Air pollution
Городская атмосфера|Гарадская атмасфера|Urban atmosphere
Озоновый слой|Азонавы слой|Ozone layer
Водная проблема|Водная праблема|Water crisis
Изменение площади|Змяненне плошчы|Area change
Загрязнение воды|Забруджванне вады|Water pollution
Состояние кораллов|Стан каралаў|Coral reef health
Обезлесение|Абязлесенне|Deforestation
Загрязнение океана|Забруджванне акіяна|Ocean pollution
Продовольственная безопасность|Харчовая бяспека|Food security
Демографические процессы|Дэмаграфічныя працэсы|Demographic trends
Уязвимость к наводнениям|Уразлівасць да паводак|Flood vulnerability
Старение населения|Старэнне насельніцтва|Population aging
Рост населения|Рост насельніцтва|Population growth
Энергетические ресурсы|Энергетычныя рэсурсы|Energy resources
Горный массив|Горны масіў|Mountain massif
Хребет|Хрыбет|Ridge
Желоб|Жолаб|Trench
Котловина|Катлавіна|Basin
Вулканический пояс|Вулканічны пояс|Volcanic belt
Течение|Цячэнне|Ocean current
Артезианский бассейн|Артэзіянскі басейн|Artesian basin
Ледник|Ледавік|Glacier
Болото|Балота|Swamp
Архипелаг|Архіпелаг|Archipelago
Канал|Канал|Canal
Литосферная плита|Літасферная пліта|Tectonic plate
Плато|Плато|Plateau
Платформа|Платформа|Cratonic platform
Подлёдное озеро|Падлёднае возера|Subglacial lake
Риф|Рыф|Reef
Складчатый пояс|Складкавы пояс|Fold belt
Шельфовый ледник|Шэльфавы ледавік|Ice shelf
Нефтегазоносная провинция|Нафтагазаносная правінцыя|Petroleum province
Месторождение железных руд|Радовішча жалезных руд|Iron ore deposit
Угольный бассейн|Вугальны басейн|Coal basin
Металлургическая база|Металургічная база|Metallurgical region
Центр цветной металлургии|Цэнтр каляровай металургіі|Non-ferrous metallurgy centre
Центр автомобилестроения|Цэнтр аўтамабілебудавання|Automotive manufacturing centre
Центр авиационной промышленности|Цэнтр авіяцыйнай прамысловасці|Aviation manufacturing centre
Центр химической промышленности|Цэнтр хімічнай прамысловасці|Chemical industry centre
Центр лесной промышленности|Цэнтр лясной прамысловасці|Forest industry centre
Промышленный центр|Прамысловы цэнтр|Industrial centre
Железнодорожная магистраль|Чыгуначная магістраль|Mainline railway
Автомобильная магистраль|Аўтамабільная магістраль|Main road
Район экспедиционных исследований|Раён экспедыцыйных даследаванняў|Expedition research area
Государство|Дзяржава|Country
Экономический центр|Эканамічны цэнтр|Economic centre
`.trim();
const typesBe=Object.create(null),typesEn=Object.create(null);
for(const row of types.split('\n')){const [ru,be,en]=row.split('|');typesBe[ru]=be;typesEn[ru]=en;}
const detailLines=`
Данные о населении из предоставленного учебного списка — не актуальный рейтинг ООН|Звесткі пра насельніцтва з навучальнага спіса — не актуальны рэйтынг ААН|Population figures come from the teaching list, not a current UN ranking
Один из крупнейших городских регионов Европы · Оценка из предоставленного учебного списка|Адзін з найбуйнейшых гарадскіх рэгіёнаў Еўропы · Ацэнка з навучальнага спіса|One of Europe's largest urban regions · Estimate from the teaching list
От Бостона до Вашингтона · Центры: Бостон, Нью-Йорк, Филадельфия, Балтимор, Вашингтон · Финансовый и политический пояс|Ад Бостана да Вашынгтона · Цэнтры: Бостан, Нью-Ёрк, Філадэльфія, Балтымар, Вашынгтон · Фінансавы і палітычны пояс|Boston to Washington · Centers: Boston, New York, Philadelphia, Baltimore and Washington · Finance and government corridor
От Чикаго до Питтсбурга · Центры: Чикаго, Детройт, Кливленд, Питтсбург · Исторический индустриальный пояс|Ад Чыкага да Пітсбурга · Цэнтры: Чыкага, Дэтройт, Кліўленд, Пітсбург · Гістарычны індустрыяльны пояс|Chicago to Pittsburgh · Centers: Chicago, Detroit, Cleveland and Pittsburgh · Historic industrial belt
От Сан-Франциско до Сан-Диего · Центры: Сан-Франциско, Лос-Анджелес, Сан-Диего · Технологии и киноиндустрия|Ад Сан-Францыска да Сан-Дыега · Цэнтры: Сан-Францыска, Лос-Анджэлес, Сан-Дыега · Тэхналогіі і кінаіндустрыя|San Francisco to San Diego · Centers: San Francisco, Los Angeles and San Diego · Technology and film industry
Дуга от Южной Англии до Северной Италии · Центры: Лондон, Брюссель, Амстердам, Франкфурт-на-Майне, Милан · Экономическая ось Европы|Дуга ад Паўднёвай Англіі да Паўночнай Італіі · Цэнтры: Лондан, Брусель, Амстэрдам, Франкфурт-на-Майне, Мілан · Эканамічная вось Еўропы|Arc from southern England to northern Italy · Centers: London, Brussels, Amsterdam, Frankfurt and Milan · European economic corridor
Кольцевая полицентричная структура · Центры: Амстердам, Роттердам, Гаага, Утрехт · Вокруг Зелёного сердца|Кальцавая паліцэнтрычная структура · Цэнтры: Амстэрдам, Ратэрдам, Гаага, Утрэхт · Вакол Зялёнага сэрца|Polycentric urban ring · Centers: Amsterdam, Rotterdam, The Hague and Utrecht · Around the Green Heart
Тихоокеанское побережье · Центры: Токио, Иокогама, Нагоя, Осака, Кобе, Киото · Промышленный и транспортный пояс|Ціхаакіянскае ўзбярэжжа · Цэнтры: Токіа, Ёкагама, Нагоя, Осака, Кобэ, Кіёта · Прамысловы і транспартны пояс|Pacific coast of Japan · Centers: Tokyo, Yokohama, Nagoya, Osaka, Kobe and Kyoto · Industrial and transport belt
Устье Янцзы · Центры: Шанхай, Нанкин, Ханчжоу · Промышленность и технологии|Вусце Янцзы · Цэнтры: Шанхай, Нанкін, Ханчжоу · Прамысловасць і тэхналогіі|Yangtze estuary · Centers: Shanghai, Nanjing and Hangzhou · Industry and technology
Центры: Гуанчжоу, Шэньчжэнь, Гонконг, Макао · Электроника, высокие технологии и международная торговля|Цэнтры: Гуанчжоу, Шэньчжэнь, Ганконг, Макаа · Электроніка, высокія тэхналогіі і міжнародны гандаль|Centers: Guangzhou, Shenzhen, Hong Kong and Macau · Electronics, advanced technology and international trade
Центры: Сан-Паулу, Рио-де-Жанейро, Кампинас · Индустриальный и демографический регион|Цэнтры: Сан-Паўлу, Рыа-дэ-Жанэйра, Кампінас · Індустрыяльны і дэмаграфічны рэгіён|Centers: São Paulo, Rio de Janeiro and Campinas · Industrial and demographic region
Подводная котловина в северо-восточной части Тихого океана; маркер показывает условное положение, а не границы|Падводная катлавіна ў паўночна-ўсходняй частцы Ціхага акіяна; маркер паказвае ўмоўнае становішча, а не межы|A submarine basin in the northeastern Pacific; the marker is a reference point, not its boundary
Обширный вулканический и сейсмический пояс, окружающий Тихий океан; маркер показывает условный участок пояса|Шырокі вулканічны і сейсмічны пояс вакол Ціхага акіяна; маркер паказвае ўмоўны ўчастак пояса|A broad volcanic and seismic belt around the Pacific; the marker indicates an illustrative segment
`.trim();
const details={be:Object.create(null),en:Object.create(null)};
for(const line of detailLines.split('\n')){const [ru,be,en]=line.split('|');details.be[ru]=be;details.en[ru]=en;}
const replacements={
be:[['млн чел.','млн чал.'],['Мегалополис','Мегалаполіс'],['Северо-Восток','Паўночны Усход'],['Западная Европа','Заходняя Еўропа'],['Восточный Китай','Усходні Кітай'],['Южный Китай','Паўднёвы Кітай'],['Япония','Японія'],['Бангладеш','Бангладэш'],['Мексика','Мексіка'],['Египет','Егіпет'],['Пакистан','Пакістан'],['Турция','Турцыя'],['ДР Конго','ДР Конга'],['Нидерланды','Нідэрланды'],['Бразилии','Бразіліі'],['Россия','Расія'],['Китай','Кітай'],['Индия','Індыя'],['США','ЗША'],['Европа','Еўропа'],['остров','востраў'],['Река','Рака'],['район','раён']],
en:[['млн чел.','million people'],['Мегалополис','Megalopolis'],['Северо-Восток','Northeastern'],['Великие озёра','Great Lakes'],['Западная Европа','Western Europe'],['Восточный Китай','Eastern China'],['Южный Китай','Southern China'],['Юго-Восток Бразилии','Southeastern Brazil'],['Япония','Japan'],['Бангладеш','Bangladesh'],['Мексика','Mexico'],['Египет','Egypt'],['Пакистан','Pakistan'],['Турция','Türkiye'],['ДР Конго','DR Congo'],['Нидерланды','Netherlands'],['Бразилия','Brazil'],['Россия','Russia'],['Китай','China'],['Индия','India'],['США','USA'],['Европа','Europe'],['остров Хонсю','Honshu Island']]
};
function translateDescription(s,lang){if(lang==='ru'||!s)return s;if(details[lang]?.[s])return details[lang][s];let result=s;
  for(const [a,b] of replacements[lang])result=result.split(a).join(b);
  if(lang==='en')result=result.replace(/(≈\d+),(\d+)/g,'$1.$2');
  return result;
}
window.GLOBE_TRANSLATIONS={
 name:(name,lang)=>lang==='ru'?name:(names[lang]?.[name]||name),
 group:(name,be,lang)=>lang==='ru'?name:lang==='be'?(be||name):(groupsEn[name]||name),
 type:(value,lang)=>lang==='ru'?value:(lang==='be'?typesBe[value]:typesEn[value])||translateDescription(value,lang),
 detail:translateDescription,
 names
};
})();