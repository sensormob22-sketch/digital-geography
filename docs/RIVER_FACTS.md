# River facts — remarks 25 Dec 2026

Inventory checked against deployed PR36 exact a4b83e607f460d21887c3752018fa86d1bba6503 public/globus/objects.js and program-nomenclature.js: 41 River/tributary catalogue occurrences, 32 distinct raw names (Муррей and Река Муррей aliases), plus separately typed grade-11 geoecological site Река Ганг. This yields 33 exact keys for 32 named rivers. Retain the Ganges ecological description and add hydrological rows. Module's get() returns null for unmatched keys.

## Method

Lengths are independent of selected line geometry; geographic sources can report different values depending on headwaters, tributaries, and estuary. Prefer named mainstem where clearly defined. All values are approximate and rendered with ≈ in RU, BE, EN. The values in grade 9 are the total lengths from Belstat 2019 table 3.1.2, p.35 (PDF p.36), data of the Ministry of Natural Resources and Environmental Protection; not the Belarus-only tributary segment and not geometry-derived. The same values were given in the 2010 Belstat table, confirming consistent statistical scope. Eg Berezina 561 km (alternate reference estimates 613 km), Neman 914 km, Western Bug 772 km, Dnepr 2,145 km: retain source-specific figures rather than silently mixing alternative measurements. Paraná is reported approximately 2,800 km from Paranaíba–Grande confluence to Río de la Plata estuary in scientific review S0895981122004011; ESA's longer general river-system estimate (4,880 km) is not substituted because this named reach has an explicitly defined scope. Named-river Mackenzie 1,738 km (rather than >4,200 km including tributaries), Darling 1,545 km Culgoa–Murray (rather than 2,740 km including longer headwater branches), Ob 3,650 km excluding Irtysh, Yenisei 3,487 km confluence of Bolshoi/Maly, Amur 2,824 km Shilka/Argun confluence. Yukon 3,185 km includes Nisutlin headwater, explicitly stated; Mississippi 2,350 miles ≈3,780 km and Colorado 1,450 miles ≈2,330 km converted and rounded. Geoscience Australia GEODATA TOPO-250K confirms named Cooper Creek 1,113 km, River Murray 2,508 km. Nile NBI scoped approximately 6,700 km; Amazon NPS 6,436 km rounded to 6,400 km, avoiding false precision. Zambezi River Authority uses about 2,700 km. No inferred maximum depths.

Seasonal regimes are natural unless regulation is noted or the source describes current patterns; regional peak measurements are scoped to the lower river or named station rather than asserted uniformly. Regime wording paraphrases sources and is localized independently. Additional evidence: Nile NBI wetlands inventory https://nilebasin.org/sites/default/files/2023-09/The%2520Wetlands%2520of%2520the%2520Nile%2520Basin%2520Baseline%2520Inventory%2520and%2520Mapping_Appendices.pdf#page=29; Mississippi USGS https://pubs.usgs.gov/of/2022/1039/ofr20221039.pdf#page=54; Darling extreme variability https://www.environment.nsw.gov.au/sites/default/files/2025-10/darling-baaka-river-health-project-chapter-1-summary-and-project-overview-250166.pdf#page=27; St Lawrence low summer flow downstream https://belsp.uqtr.ca/id/eprint/1186/1/Marchand%20%26%20de%20Lafontaine_2003_Hydrological_fluctuations_fish_A.pdf#page=6 and lake regulation https://tides.gc.ca/en/great-lakes-st-lawrence-river-system; Vilia regulation UNECE https://unece.org/fileadmin/DAM/env/documents/2018/WAT/05May_15_Minsk/Report_Neman_key_findings_ENG.pdf#page=9; Belarus hydrological seasonality official national report https://unfccc.int/sites/default/files/resource/blrnc01r%2520Belarus%2520Russian.pdf#page=23; Ganges snowmelt contribution https://pubmed.ncbi.nlm.nih.gov/23791434/.

## Source register

| Object | Length (km) | Length evidence | Regime evidence |
|---|---:|---|---|
| Нил | 6700 | [source](https://nilebasin.org/sites/default/files/2023-09/Nile%2520Basin%2520RS%2520Scoping%2520Study%2520-%2520Final%2520Report.pdf#page=14) | [source](https://nilebasin.org/sites/default/files/2023-09/WRM-WBS-2022-01-Nile%2520Baisn%2520Wetlands%2520Inventory_FULL.pdf#page=223) |
| Амазонка | 6400 | [source](https://www.nps.gov/miss/riverfacts.htm) | [source](https://doi.org/10.1029/2019WR024721) |
| Миссисипи | 3780 | [source](https://www.nps.gov/miss/riverfacts.htm) | [source](https://podaac.jpl.nasa.gov/OceanEvents/AQUARIUSdetectsMississippiRiverFlooding_November2013) |
| Волга | 3530 | [source](https://www.mdpi.com/2225-1154/11/2/36) | [source](https://www.mdpi.com/2073-4441/16/12/1744) |
| Енисей | 3487 | [source](https://www.feow.org/ecoregions/details/605) | [source](https://www.feow.org/ecoregions/details/605) |
| Конго | 4700 | [source](https://piahs.copernicus.org/articles/384/25/2021/piahs-384-25-2021.html) | [source](https://piahs.copernicus.org/articles/384/25/2021/piahs-384-25-2021.html) |
| Янцзы | 6300 | [source](https://www.stats.gov.cn/english/Statisticaldata/yearlydata/yarbook2003_e.pdf#page=16) | [source](https://doi.org/10.1088/1748-9326/aab9e0) |
| Муррей | 2508 | [source](https://www.ga.gov.au/scientific-topics/national-location-information/geography/largest-longest-highest) | [source](https://cdn.environment.sa.gov.au/landscape/images/2023-amended-river-murray-wap-FIN_WEB.pdf#page=79) |
| Река Замбези | 2700 | [source](https://www.zambezira.org/hydrology/geography) | [source](https://www.internationalrivers.org/wp-content/uploads/sites/86/2020/07/zambezi_climate_report_final.pdf#page=19) |
| Река Нигер | 4200 | [source](https://www.tandfonline.com/doi/full/10.1080/02626667.2012.752575) | [source](https://www.tandfonline.com/doi/full/10.1080/02626667.2012.752575) |
| Река Дарлинг | 1545 | [source](https://www.ga.gov.au/scientific-topics/national-location-information/geography/largest-longest-highest) | [source](https://www.bom.gov.au/water/nwa/2024/mdb/regiondescription/geographicinformation.shtml) |
| Река Купер-Крик | 1113 | [source](https://www.ga.gov.au/scientific-topics/national-location-information/geography/largest-longest-highest) | [source](https://www.waterquality.gov.au/sites/default/files/documents/characterising.pdf#page=40) |
| Река Парана | 2800 | [source](https://www.sciencedirect.com/science/article/pii/S0895981122004011) | [source](https://www.scielo.br/j/ni/a/WH3BDd35cyVMN33DhSHRsXx/?lang=en) |
| Река Ориноко | 2140 | [source](https://waves-vagues.dfo-mpo.gc.ca/Library/111846.pdf#page=430) | [source](https://doi.org/10.1002/hyp.11051) |
| Река Маккензи | 1738 | [source](https://www.ece.gov.nt.ca/sites/ece/files/resources/exhibit-bridge.pdf#page=1) | [source](https://doi.org/10.1002/2012WR013198) |
| Река Святого Лаврентия | 1197 | [source](https://www.glc.org/wp-content/uploads/2024-Water-Use-Report-FINAL.pdf#page=32) | [source](https://publications.gc.ca/collections/collection_2010/ec/En154-43-2006-eng.pdf#page=107) |
| Река Колорадо | 2330 | [source](https://www.usbr.gov/ColoradoRiverBasin/documents/NearTermColoradoRiverOperations/20230400-Near-termColoradoRiverOperations-DraftEIS-508.pdf#page=19) | [source](https://www.usbr.gov/ColoradoRiverBasin/post2026/draft-eis/docs/vol-1/P26-DEIS-1-Ch1.pdf#page=11) |
| Река Юкон | 3185 | [source](https://www150.statcan.gc.ca/n1/pub/11-402-x/2007000/pdf/5219991-eng.pdf#page=11) | [source](https://pubs.usgs.gov/publication/wri994204) |
| Хуанхэ | 5464 | [source](https://www.sciencedirect.com/science/article/pii/S0921818125003297) | [source](https://doi.org/10.1029/2025WR042589) |
| Обь | 3650 | [source](https://link.springer.com/article/10.1007/s10750-023-05335-y) | [source](https://doi.org/10.1029/2007JD008451) |
| Дунай | 2857 | [source](https://www.icpdr.org/sites/default/files/nodes/documents/dba_2013_-_report_0.pdf#page=16) | [source](https://bg.copernicus.org/articles/18/1417/2021/index.html) |
| Лена | 4400 | [source](https://science.nasa.gov/earth/earth-observatory/lena-river-sedimentation-150076/) | [source](https://doi.org/10.1029/2002JD002542) |
| Амур | 2824 | [source](https://unece.org/DAM/env/water/publications/assessment/English/F_PartIV_Chapter2_En.pdf#page=1) | [source](https://science.nasa.gov/earth/earth-observatory/flooding-along-the-heilong-river-82181/) |
| Река Ганг | 2525 | [source](https://cdnbbsr.s3waas.gov.in/s308a414f9e8aeb5be39198b0da2dfc595/uploads/2025/06/202506231257934679.pdf#page=18) | [source](https://documents.worldbank.org/curated/en/613441468184179602/pdf/103885-WP-Ganges-River-Basin-Modelling-PUBLIC.pdf#page=24) |
| Днепр | 2145 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://mezinpark.com.ua/wp-content/gallery/03_Dayneko_Timofeev_Lukash_Karpenko_Luga/block_Dayneko_Timofeev_Lukash_Karpenko_132str.pdf#page=15) |
| Припять | 761 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://rsis.ramsar.org/RISapp/files/23383333/documents/BY2197_mgt200208.pdf#page=42) |
| Сож | 648 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://euwipluseast.eu/images/PDF/BY_RU_Dnieper_RBMP_2018.pdf#page=76) |
| Березина | 561 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://euwipluseast.eu/images/PDF/BY_RU_Dnieper_RBMP_2018.pdf#page=76) |
| Западная Двина | 1020 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://videscentrs.lvgmc.lv/files/Udens/LUB_AP_laba_virsz_udens_stav_sasniegshanai/C3D1_ENG_Deliverable_C3_State_of_play_Report_ENG_FINAL_V2.1.pdf#page=9) |
| Неман | 914 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://unece.org/fileadmin/DAM/env/documents/2014/WAT/02Feb_27-Bishkek/06_Pakhomau_Neman-experience.pdf#page=6) |
| Вилия | 510 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://vilnius.lt/rest/assets/a3722004-006a-4a7b-8358-6bb9c442d48f#page=38) |
| Западный Буг | 772 | [source](https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36) | [source](https://ro.czasopisma.pan.pl/Content/117283/PDF/Gopchak%20et%20al%20668.pdf?handler=pdf#page=2) |

## Data-level verification

Loaded module using a fresh JS window object, traversed all exact raw catalogued names plus Ganges and each ru/be/en variant. 33/33 name keys and 99/99 localized fact records passed (two rows with nonempty localized content, positive numeric length and HTTPS sources). Nonriver unknown exact name returned null.


Congo length is explicitly scoped to the most remote Chambeshi headwater (FAO
inland fisheries sourcebook, https://www.fao.org/4/T0473E/T0473E13.htm).
The independently mapped main Congo–Lualaba channel corresponds to the
hydrological mainstem definition used by the CRuHM research group
(2024, https://pmc.ncbi.nlm.nih.gov/articles/PMC11310709/). These are different
geographical scopes; the map length is not used as the curriculum length.
