# Браславская и Ушачская группы озёр (9 класс)

Замечание владельца 25.12.2026: вместо общего овала выделять отдельные акватории Браславских озёр; добавить аналогичный выбор Ушачских озёр. Фиксированный овал Браславской группы находится в истории areas.js с первоначальной схемой; поиск единственного совпадения имени или точки в Natural Earth не может надёжно выбрать группу и возвращал этот овал. Контур национального парка (OSM 4520555) — совершенно другой объект и не меняется.

## Состав и источники

Это **школьная обзорная выборка основных поименованных озёр**, а не инвентаризация всех 31 / более 60 озёр. Площадь в справке относится ко всей группе по учебнику, не к сумме выбранных полигонов. Одинаковая подсветка каждого водоёма без полос между ними, без вымышленного общего контура, с сохранением островов. При выборе отдельного озера или национального парка групповой слой не включается.

* Браславская группа: отраслевой справочник «Водохранилища Беларуси», Калинин и др., 2005, описание Браславского водохранилища (система девяти озёр), https://djvu.online/file/P5JJmGbUg9Fic; исследование в сборнике GSI 2018, p.25, https://ecir.kz/assets/docs/Proceedings%20GSI%203.pdf#page=25 (в т.ч. Северный и Южный Волос).
* Ушачская группа: отчёт оценки воздействия на окружающую и социальную сферу, Беларусь, AIIB, p.91, https://www.aiib.org/en/projects/details/2019/proposed/_download/belarus/ESIA-Russian-46.pdf#page=91 (все восемь крупнейших озёр).
* Общая площадь Ушачской группы ~75 км²: М. Н. Брилевский, Г. С. Смоляков, «География Беларуси», 2012, PDF p.80 (см. ссылку карточки). 
* OSM Nominatim Search, Belarus bounding rectangles, actual GeoJSON full polygons (polygon_threshold=0), validated individually against OSM relation metadata. Retrieved 25.12.2026; ODbL 1.0, attribution © OpenStreetMap contributors in the active map. Names and version/ID and input SHA256 included with each feature. No new runtime HTTP dependency.
* Geometry generation: `python scripts/prepare-belarus-lake-groups.py SOURCE_JSON_DIR OSM_RELATIONS_JSON public/globus/belarus-lake-groups.js`, Shapely 2 + pyproj. Topology-preserving tolerance 0.00008°; precision 1e-6°. All 19 input/output geometries valid, identical exterior/interior topology per lake. Each area change <0.5%, symmetric difference <1.5%; calculated geodesic areas recorded separately, not to be confused with textbook total. 


### Браславские озёра

| Озеро | OSM relation / версия | Площадь, км² |
|---|---|---:|
| Болойсо | [2189943](https://www.openstreetmap.org/relation/2189943) / 28 | 1.386 |
| Войсо | [300884](https://www.openstreetmap.org/relation/300884) / 30 | 3.691 |
| Волос Северный | [9581476](https://www.openstreetmap.org/relation/9581476) / 9 | 4.213 |
| Волос Южный | [9581475](https://www.openstreetmap.org/relation/9581475) / 11 | 1.415 |
| Дривяты | [160997](https://www.openstreetmap.org/relation/160997) / 37 | 35.37 |
| Недрово | [300882](https://www.openstreetmap.org/relation/300882) / 22 | 3.747 |
| Неспиш | [300880](https://www.openstreetmap.org/relation/300880) / 45 | 3.025 |
| Потех | [300874](https://www.openstreetmap.org/relation/300874) / 27 | 1.325 |
| Снуды | [1101541](https://www.openstreetmap.org/relation/1101541) / 38 | 21.668 |
| Струсто | [1101540](https://www.openstreetmap.org/relation/1101540) / 44 | 13.344 |
| Цно | [2189945](https://www.openstreetmap.org/relation/2189945) / 20 | 0.825 |

Всего отображается 11 водоёмов, около 90.0 км² картографированной акватории.

### Ушачские озёра

| Озеро | OSM relation / версия | Площадь, км² |
|---|---|---:|
| Берёзовское | [17154693](https://www.openstreetmap.org/relation/17154693) / 1 | 4.899 |
| Гомель | [5824347](https://www.openstreetmap.org/relation/5824347) / 23 | 3.484 |
| Кривое | [6452960](https://www.openstreetmap.org/relation/6452960) / 16 | 4.26 |
| Отолово | [3073507](https://www.openstreetmap.org/relation/3073507) / 27 | 7.866 |
| Паульское | [3073572](https://www.openstreetmap.org/relation/3073572) / 23 | 8.366 |
| Полозерье | [8833370](https://www.openstreetmap.org/relation/8833370) / 14 | 8.381 |
| Черствятское | [581977](https://www.openstreetmap.org/relation/581977) / 26 | 10.366 |
| Яново | [1691974](https://www.openstreetmap.org/relation/1691974) / 19 | 7.365 |

Всего отображается 8 водоёмов, около 55.0 км² картографированной акватории.
