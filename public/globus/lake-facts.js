/* Hydrological reference data for named lakes across the curriculum.
   Where a lake fluctuates, retain the date/water level and surface definition. */
(function(){
'use strict';
const ca='https://www.canada.ca/en/canada-water-agency/freshwater-ecosystem-initiatives/great-lakes/great-lakes-protection/maps.html';
const by='https://istmat.org/files/uploads/62679/statisticheskiy_ezhegodnik_respubliki_belarus_2019.pdf#page=36';
const q24=['оценка, 2024 г.','ацэнка, 2024 г.','2024 estimate'];
const q23=['открытая вода, 2023 г.','адкрытая вада, 2023 г.','open water, 2023'];
const qChad=['при уровне воды 282 м над у. м.','пры ўзроўні вады 282 м над у. м.','at a water level of 282 m above sea level'];
const qEyre=['паводок 1974 г.','паводка 1974 г.','1974 flood'];
const qSalt=['при уровне около 1 280 м над у. м.','пры ўзроўні каля 1 280 м над у. м.','at about 1,280 m above sea level'];
const qAral=['2021 г.','2021 г.','2021'];
const qAralDepth=['до 1960 г., единый водоём','да 1960 г., адзіны вадаём','before 1960, single water body'];
const qVostok=['оценка, 2019 г.','ацэнка, 2019 г.','2019 estimate'];
const qBel=['2019 г.','2019 г.','2019'];
// [area, depth, source, area qualifier, depth qualifier, approximate area, approximate depth, secondary source]
const data={
 'Байкал':[31722,1642,'https://lin.irk.ru/intas_eng/morphometry.htm'],
 'Каспийское море':[371000,1025,'https://publications.jrc.ec.europa.eu/repository/bitstream/JRC110333/intercon_report_v03.pdf#page=58',null,null,true],
 'Виктория':[68870,80,'https://www.lvbcom.org/wp-content/uploads/2024/10/LVBC-Strategic-Plan-2021-2026-abridged.pdf#page=8',null,null,false,true],
 'Верхнее':[82100,406,ca],
 'Мертвое море':[600,280,'https://gfzpublic.gfz.de/pubman/item/item_5027202_3/component/file_5029197/5027202.pdf#page=4',q24,q24,true,true],
 'Озеро Чад':[4500,5.5,'https://cblt.org/wp-content/uploads/2022/11/Note-dinfo_Situation-hydrologique_2023_VF_Florence_Clean_Flo-2_En.pdf#page=9',q23,qChad,true,true,'https://www.fao.org/4/y5118e/y5118e01a.pdf#page=5'],
 'Озеро Танганьика':[32900,1470,'https://www.fao.org/fishery/static/LTR/GEN.HTM'],
 'Озеро Эйр-Норт':[8430,5.7,'https://wldb.ilec.or.jp/Display/html/3401',qEyre,qEyre],
 'Озеро Титикака':[8400,284,'https://alt-perubolivia.org/wp-content/uploads/2023/05/12.%20Caracterizaci%C3%B3n%20General%20e%20Hidrologica%20de%20la%20Cuenca%20de%20Aporte%20al%20Lago%20Titicaca-Peru_2_compressed.pdf#page=40',null,null,true],
 'Великие озёра':[244160,null,ca],
 'Мичиган':[57800,282,ca],
 'Гурон':[59600,229,ca],
 'Эри':[25700,64,ca],
 'Онтарио':[18960,244,ca],
 'Большое Медвежье озеро':[31153,446,'https://www.gov.nt.ca/ecc/sites/ecc/files/resources/taiga_plains_ecological_land_classification_report.pdf#page=55'],
 'Большое Солёное озеро':[4400,10.4,'https://pubs.usgs.gov/wsp/2332/report.pdf#page=7',qSalt,qSalt,true,true],
 'Ладожское озеро':[17765,230,'https://new.ras.ru/upload/iblock/823/w8i2tudlfqvsojj7tubm5lgd1pxfmoud.pdf#page=22'],
 'Женевское озеро':[580.1,309.7,'https://www.cipel.org/wp-content/uploads/2025/12/rapport-scientifique-cipel-2025.pdf#page=7'],
 'Аральское море':[9400,68,'https://onlinelibrary.wiley.com/doi/10.1002/hyp.70237',qAral,qAralDepth,true,false,'https://www.sciencedirect.com/science/article/pii/S0924796303000861'],
 'Озеро Восток':[13300,850,'https://library.arcticportal.org/2682/',qVostok,qVostok,true,true],
 'Нарочь':[79.6,24.8,by],
 'Освейское':[52.8,7.5,by],
 'Червоное':[40.8,2.9,by,qBel,qBel],
 'Браславские озёра':[113,null,'https://files.knihi.com/Knihi/skola/zvycajnyja/hieahrafija/hieahrafija.09kl.2019.bel.pdf.zip/hieahrafija.09kl.2019_v1.bel.pdf#page=59'],
 'Ушачские озёра':[75,null,'https://lib.uchebnik.academy/image/catalog/books/Geografiya%20Belarusi.%2010%20klass%20-%20Brilevskiy%20M.N.%2C%20Smolyakov%20G.S/pdf/196-geografiya-belarusi.-10kl._brilevskiy-smolyakov_minsk-2012-303s.pdf#page=80',null,null,true],
 'Вилейское водохранилище':[63.8,13,'https://journal.kazhydromet.kz/index.php/kazgidro/article/download/516/534/6791#page=4'],
 'Дривяты':[36.1,12,by],
 'Долгое':[2.6,53.6,'https://jbpc.mbl.edu/wheelbase/RotiferXAbstracts.pdf#page=38'],
 'Заславское водохранилище':[[26.9,31.1],8,'https://bigenc.ru/c/zaslavskoe-vodokhranilishche-9e811d']
};
const areaLabel=['Площадь водной поверхности','Плошча воднай паверхні','Surface area'];
const groupLabel=['Суммарная площадь водной поверхности','Сумарная плошча воднай паверхні','Combined surface area'];
const depthLabel=['Максимальная глубина','Максімальная глыбіня','Maximum depth'];
function get(rawName,lang='ru'){
 const r=Object.prototype.hasOwnProperty.call(data,rawName)?data[rawName]:null;
 if(!r)return null;
 const i=lang==='be'?1:lang==='en'?2:0;
 const num=x=>{const [whole,decimal]=String(x).split('.');return whole.replace(/\B(?=(\d{3})+(?!\d))/g,i===2?',':'\u00a0')+(decimal?(i===2?'.':',')+decimal:'');};
 const val=(v,approx,qual,unit)=>(approx?'≈\u00a0':'')+(Array.isArray(v)?v.map(num).join('–'):num(v))+'\u00a0'+unit+(qual?' ('+qual[i]+')':'');
 const rows=[];
 if(r[0]!=null) rows.push([(r[1]==null?groupLabel:areaLabel)[i],val(r[0],r[5],r[3],i===2?'km²':'км²')]);
 if(r[1]!=null) rows.push([depthLabel[i],val(r[1],r[6],r[4],i===2?'m':'м')]);
 return {rows,source:r[2],...(r[7]?{sources:[r[2],r[7]]}:{})};
}
window.GLOBE_LAKE_FACTS={get};
})();
