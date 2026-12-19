# Подписи крупных островов на учебном глобусе

При выборе архипелага 7 класса на физическом глобусе показываются локальные
названия крупных островов (35 проверенных точек в пяти архипелагах). Камера
учитывает точки и ранее существующие контуры: контуры не изменены. Точки
не являются границами, и список не претендует на перечисление всех мелких
островов. Положение подписи может меняться при повороте глобуса, за
горизонтом она не рисуется. На обычном масштабе после выбора подписи видны
одновременно, при тесном кадре монтаж предотвращает наложение; подписи,
которые невозможно разместить, не закрывают друг друга и органы управления.

Набор проверен 12.12.2026. Список используется только для типа «Архипелаг»,
а не для одноимённых государств. Координаты и подписи встроены в офлайн-кэш.

## Тихий океан

- **Hawaiian Islands:** the [State of Hawaiʻi](https://budget.hawaii.gov/budget/state-of-hawaii-background-information/) and [State emergency operations plan](https://dod.hawaii.gov/hiema/files/2022/07/22-0228-State-of-Hawaii-Emergency-Operations-Plan-Basic-Plan.pdf#page=16) recognize these eight major islands. Smaller islands and the Northwestern Hawaiian Islands are outside this label subset. Hawaiʻi is the island (Big Island), not the state or the whole archipelago. English preserves the Hawaiian ʻokina and kahakō.
- **New Zealand:** [Te Ara, Ministry for Culture and Heritage](https://teara.govt.nz/en/natural-environment/page-1) identifies the North Island, South Island, and Stewart Island/Rakiura as the three main islands. [Te Ara separately describes the outlying groups](https://teara.govt.nz/en/landscapes-overview/print). The [New Zealand Geographic Board decision](https://www.linz.govt.nz/our-work/new-zealand-geographic-board/place-name-stories/north-island-and-south-island-nzgb-decisions-17-october-2013) confirms the alternative English/Māori names for the two largest islands; slash notation puts both names on one label, not separate objects. The [Belarusian-language school textbook](https://fliphtml5.com/eide/euje/pick_geografiya_be_8_lopuh2/) uses Паўночны, Паўднёвы, Сцюарт. Other publications may spell Сцьюарт.
- **Name editorial choices:** Russian Hawaiian usage follows the [geographical study's Table 1](https://fundamental-research.ru/article/view?id=30945). Belarusian Маўі, Ланаі, Малакаі, Ааху and Каўаі are attested as Belarusian reference article titles (Wikidata Q188705, Q187063, Q193253, Q131347, Q201026). Кахалаўэ and Нііхау are editorial transliterations where no Belarusian gazetteer entry was verified; they do not represent a government toponym standard. Use Hawaiian official spellings as references.
- **Geometry:** label positions are chosen in interior land and verified against [Natural Earth 1:10m land polygons](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/), public domain. The test matched each point to exactly one non-hole land component, and the 11 component bounding boxes are distinct and match the islands on the relevant reference maps. These are anchors, not centroids, coordinates of coastal towns, or boundaries.

## Евразия и Канада

В archipelago-islands.js 24 подписи для точных русских ключей каталога: Большие Зондские острова (4), Японские острова (5), Канадский Арктический архипелаг (15). В каждом наборе порядок — от большей площади к меньшей; можно использовать как приоритет при наложении. Координаты [широта, долгота] — репрезентативные точки для размещения текста, а не географические центры или границы.

- Большие Зондские: четыре главных массива, как названы в первичном [исследовании](https://doi.org/10.1111/j.1365-2699.2012.02771.x): Калимантан (Борнео), Суматра, Сулавеси, Ява. Речь об острове Борнео целиком, не только его индонезийской части. Бали не входит в эту выбранную четверку (широкие биогеографические употребления отличаются).
- Японские: пять относительно крупных островов из [Bulletin of the Geospatial Information Authority of Japan, Vol. 66](https://www.gsi.go.jp/common/000206225.pdf#page=12). Включена Окинава, поскольку слой — физический архипелаг, который [национальный атлас GSI](https://www.gsi.go.jp/atlas/archive/j-atlas-d_e_02.pdf#page=3) проводит до Рюкю, а не только четыре главных острова.
- Канадский Арктический: порог отображения 10 000 км² (практический порог этого слоя, а не официальный термин); включены все 15 объектов этого порога из разделов Queen Elizabeth Islands и Other Arctic Islands канадского атласа [Natural Resources Canada / Statistics Canada, таблица 15.2](https://www150.statcan.gc.ca/n1/pub/11-402-x/2010000/chap/geo/tbl/tbl02-eng.htm), включая Саутгемптон по широкому охвату классификации источника. Следующий по площади в этой таблице — Принс-Чарльз, 9 521 км². Одноимённый австралийский Мелвилл, полуостров Мелвилл, Гренландия, Ньюфаундленд и остров Ванкувер сюда не относятся. Архипелаг Парри — группа, не отдельный остров.
- Проверка сопоставляет 24/24 координаты по уникальным компонентам суши Natural Earth 1:10m v5.1.2 и дополнительно 23/24 по географическим полигонам островов в отдельном именованном слое Natural Earth. Для Эллеф-Рингнес (нет отдельного контура в именованном слое) точка 78.5, −102.25 взята из официального [Canadian Geographical Names Database, OAFCD](https://geonames.nrcan.gc.ca/search-place-names/unique?id=OAFCD) и также попала в собственный компонент суши Natural Earth. Исходная геометрия [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) — public domain; в продукт передаются только координаты подписей и локализация. Редкие белорусские формы — картографическая локализация иностранных топонимов, а не отдельные утверждённые в Канаде наименования.

## Отображение после замечаний 19 декабря
Справочный набор оставлен без удаления прежних записей. На глобусе и в
доступном списке отображаются только три острова каждого архипелага,
ранжированные по площади. Использованы три крупнейших острова для каждой
из пяти записей: Hawaiʻi–Maui–Oʻahu, Южный–Северный–Стюарт, Борнео–Суматра–
Сулавеси, Хонсю–Хоккайдо–Кюсю, Баффинова Земля–Виктория–Элсмир.
Варианты транслитерации и источники привязки — выше.
