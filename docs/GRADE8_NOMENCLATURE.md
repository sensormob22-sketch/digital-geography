# Номенклатура 8-го класса

Основа: актуализированный школьный перечень владельца проекта. Сохранены 37
исходных записей, добавлены 124: 10 мировых сырьевых объектов, 21 российский
объект промышленности и транспорта, 41 государство, 52 города. Итого 161.

Исходные группы остались на месте. Восемь тематических направлений нового
перечня дополнены единым отдельным алфавитным списком «Государства». По правилу А–Я «Узбекистан» стоит перед «Украиной», в отличие от нумерации в ТЗ. Город
появляется в каталоге один раз, а в карточке государства на него ведёт ссылка.
В поиске работают RU/BE/EN, доступен фильтр категорий. Столицы и экономические
центры различаются типами и пунсонами. Подписи размещаются без пересечений,
насколько позволяет масштаб; точка остаётся видимой, когда подпись не помещается.

## Уточнения и данные

- Провинция Западной Сибири учтена один раз, в мировом разделе. Для пяти городов
  общей группы химической и лесной промышленности не приписана индивидуальная
  специализация, которой нет в перечне. Региональные маркеры не обозначают границ.
- Буэнос-Айрес, Сантьяго, Богота и Лима связаны с Аргентиной, Чили, Колумбией и
  Перу соответственно и обозначены столицами. Для Алжира и Нигерии не внесены
  дополнительные города или отдельные столичные позиции, как требует перечень.
- Запись «Дели» сохранена; при выборе Индии столичный пунсон поставлен в Нью-Дели.
  Претория — указанный в перечне столичный ориентир ЮАР; Кейптаун остаётся
  экономическим центром каталога с пояснением о его законодательной роли.
- Лишние справочные цифры, площадь и форму правления для новых государств не
  подставляли. В карточках приведены флаги, статусы и связанные города перечня.

### Источники и лицензии

- [Natural Earth — Populated Places 1:10m v5.1.2](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/),
  [Admin 0](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/):
  города, столицы и учебные точки внутри стран; public domain. Для европейских
  столиц сверены GeoNames ID и роль PPLC с [GeoNames](https://download.geonames.org/export/dump/cities15000.zip).
  ISO2 сверены с [таблицей ООН](https://unstats.un.org/unsd/methodology/m49/overview/).
  Деление столичных функций ЮАР: [South African Government](https://www.gov.za/about-sa/south-africa-glance-1).
- Флаги [lipis/flag-icons](https://github.com/lipis/flag-icons/tree/be7326a805e1b9fbcc0afcce17cbe4fc5782ec57/flags/4x3),
  MIT: 9 из 41 уже присутствовали, добавлены 32 проверенных локальных SVG.
  Все 21 прежний SVG сохранён; теперь 53 файла флагов в поставке.
- Промышленность и ресурсы: [проверка координат по объектам](GRADE8_INDUSTRY_SOURCES.md).
- Транссибирская магистраль: [OpenStreetMap, отношение 4224465](https://www.openstreetmap.org/relation/4224465),
  v1195, ODbL 1.0, © OpenStreetMap contributors. В комплекте один непрерывный
  маршрут из 1838 точек по реальным путям Москва — Владивосток, упрощённый
  для карты. Атрибуция видна на глобусе. Геоданные и [описание лицензии](../public/globus/transsib-route.ODbL.md)
  поставляются отдельно от кода и доступны офлайн. Длина линии не заменяет
  официальный километраж железной дороги.

### Население экономических центров

Население указано для всех 13 объектов типа «Экономический центр» из
региональных разделов «Столицы и экономические центры»: Азия — Мумбаи (1),
Европа — нет (в разделе только столицы), Африка, Австралия и Океания —
Александрия, Кейптаун, Йоханнесбург, Сидней, Мельбурн (5), Южная Америка —
Сан-Паулу и Рио-де-Жанейро (2), Северная Америка — Торонто, Монреаль,
Нью-Йорк, Лос-Анджелес, Сан-Франциско (5). Столицы и отдельные отраслевые
группы России не затронуты.

Источник: United Nations, Department of Economic and Social Affairs,
Population Division (2025), *World Urbanization Prospects 2025*,
[таблица F21, лист Data](https://population.un.org/wup/assets/Download/Cities/WUP2025-F21-DEGURBA-Cities_Pop.xlsx),
[CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
SHA-256 файла: `3a96030d87aec6c1c50f658d5321067d6345e1ab936c5d2854524f972caa75c0`.
Отобраны строки по паре ISO2 + City_Code (коды приведены рядом со значениями
в `grade8-data.js`); колонка 2025 в тысячах умножена на 1000, без
смешения с муниципальными или иными оценками. Это население городской
зоны DEGURBA в середине 2025 года, не население административного города.
Данные поставляются в локальном модуле, сетевой запрос при открытии
карточки не нужен.

### Sovereign flags on the globe

A selected Grade 8 country or a linked city gets a 28 × 21 CSS-pixel flag on
the political globe. The city-to-country link comes from the existing
nomenclature; selection does not add a city to the list or change its type.
The current European group contains capitals but no entries typed as
economic centres; selecting a capital there also shows its country's flag.

The flag uses the site's existing local SVG. Its anchor must be inside
the matching country geometry (the bundled Natural Earth 1:50m topology,
or 1:110m while the detailed geometry loads). Positioning prefers a fully
interior footprint with space around linked points, labels and the
selected-object panel. At a zoom where a territory is narrower than
the fixed-size symbol, the anchor still stays inside the territory.

Run the browser audit against an Astro build with Playwright Chromium:
`node tests/visual_grade8_flags.mjs dist`.
