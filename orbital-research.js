(()=>{"use strict";
const L=(document.documentElement.lang||"ru").slice(0,2).toLowerCase();
const C={
ru:{planetTitle:"Поверните мир и найдите аппарат",planetLead:"Выберите небесное тело, вращайте сферу мышью или пальцем и открывайте маркеры миссий.",machineTitle:"Каталог космических аппаратов",machineLead:"Поиск по названию и месту посадки. Фильтруйте аппараты по небесному телу и статусу.",tabs:["Планеты","Аппараты","Хронология","Приборы","Статистика","Архив NASA","Источники"],body:{moon:"Луна",mars:"Марс",venus:"Венера",titan:"Титан"},live:"Работает",ended:"Завершён",stationary:"Оставлен на поверхности",uncertain:"Статус уточняется",future:"Ещё не прибыл",landed:"Остаётся на месте",choose:"Выберите аппарат",chooseText:"Нажмите на маркер на сфере или выберите аппарат из списка.",loc:"Место",year:"Год прибытия",kind:"Тип аппарата",distance:"Пройденное расстояние",coordinates:"Координаты",estimated:"оценка",source:"Открыть первоисточник ↗",all:"Все",active:"Действующие",filterEnded:"Завершённые",filterStationary:"Оставлены на поверхности",filterUncertain:"Статус уточняется",search:"Найти аппарат, место или тип",found:"Найдено",noMatch:"Ничего не найдено.",open:"Открыть карточку",timeline:"История исследований: 1966–2026",timelineLead:"Передвигайте ползунок года, чтобы увидеть аппараты, достигшие поверхности к выбранному году.",onSurface:"Достигли поверхности",eras:"Этапы исследования",science:"Научные инструменты",scienceLead:"Измерительные приборы, камеры и системы отбора образцов.",stats:"Исследования в цифрах",statsLead:"Справочные величины и опубликованные дистанции. Значения округлены; для текущих миссий указана дата среза.",distances:"Дистанции роверов",distanceNote:"Perseverance обновил внеземной рекорд дальности 11 октября 2026 года. Значения действующих аппаратов приведены на дату указанной сводки.",nasa:"NASA Image and Video Library",nasaLead:"Ищите изображения Луны, Марса, Титана, аппаратов и миссий в открытом архиве NASA.",nasaSearch:"Поиск в архиве NASA",searchBtn:"Искать",prev:"← Назад",next:"Далее →",loading:"Загружаем материалы NASA…",results:"Результатов",page:"Страница",noNasa:"По этому запросу ничего не найдено.",nasaError:"Архив NASA сейчас не отвечает. Попробуйте ещё раз.",openNasa:"Открыть запись NASA ↗",presets:["Луна","Марс","Титан","Спутники"],sources:"Источники и проверка данных",sourcesLead:"Приоритет отдан NASA, JPL, ESA, USGS и официальным миссионным архивам.",caveat:"Маркеры привязаны к опубликованным координатам. Карты Луны, Марса и Венеры основаны на данных NASA; неохваченные картографией области в текстурах Solar System Scope дополнены синтезированным рельефом. Для Титана используется глобальная мозаика Cassini. Посадки Venera и район полётов Ingenuity отмечены оценочно.",schematic:"Реальные карты поверхности. Маркеры привязаны к опубликованным координатам посадок; оценочные позиции отмечены в карточках.",zoomIn:"Приблизить",zoomOut:"Отдалить",reset:"Сбросить",spin:"Вращение",pause:"Пауза",about:{lunarLander:"Роботизированный аппарат для мягкой посадки и изучения лунной поверхности.",lunarRover:"Лунный аппарат для перемещения по поверхности и сбора научных данных.",crewRover:"Электрический луноход, которым управляли астронавты во время экспедиции Apollo.",farSide:"Исследовательский аппарат на дальней стороне Луны.",marsLander:"Посадочная платформа для экспериментов с атмосферой, грунтом и геологией Марса.",marsRover:"Марсоход для исследования пород, рельефа и условий на поверхности.",marsFirst:"Первый небольшой марсоход, продемонстрировавший роботизированное движение по Марсу.",marsHeli:"Экспериментальный вертолёт для проверки полёта в разреженной атмосфере Марса.",activeRover:"Действующий автономный марсоход, изучающий геологию и историю воды.",venusLander:"Советский аппарат, передавший данные с экстремально горячей поверхности Венеры.",titanLander:"Посадочный зонд, передавший данные непосредственно с поверхности Титана."},kinds:{lander:"Посадочный аппарат",rover:"Ровер / марсоход",crew:"Пилотируемый луноход",stage:"Посадочная ступень",heli:"Вертолёт"},instruments:[["Радиоизотопный генератор (РИТЭГ)","Преобразует тепло радиоактивного распада в электричество.","Curiosity, Perseverance"],["Лазерный уголковый отражатель","Возвращает лазерный импульс к источнику, помогая измерять расстояние Земля—Луна.","Apollo, Lunokhod"],["Спектрометр","Анализирует свет или рентгеновское излучение от породы, помогая определить её состав.","Spirit, Opportunity, Curiosity"],["Панорамные камеры","Снимают местность для научного анализа и планирования маршрута.","Viking, Curiosity, Perseverance"],["Роботизированная рука и бур","Захватывают, соскабливают и бурят материал для анализа.","Curiosity, Perseverance"],["Метеорологические датчики","Измеряют температуру, давление и ветер у поверхности.","Viking, Curiosity"],["Рентгеновский спектрометр APXS","Помогает определить элементный состав камней и грунта.","Sojourner, Spirit, Opportunity"],["Георадар","Анализирует отражённые радиоволны и выявляет слои под поверхностью.","Yutu-2"],["Система хранения образцов","Запечатывает образцы пород в трубки для возможного возвращения на Землю.","Perseverance"],["Сейсмометр SEIS","Регистрировал марсотрясения и сейсмические волны для изучения внутреннего строения Марса.","InSight"],["Камера MAHLI","Снимает камни и грунт крупным планом с роботизированной руки.","Curiosity"],["Лаборатория SAM","Нагревает образцы и анализирует выделившиеся газы.","Curiosity"]],
statCards:[["Лунный цикл дня и ночи","≈ 29,5 земных суток","Полный цикл освещения поверхности занимает около одного синодического месяца."],["Сутки на Марсе (сол)","24 ч 39 мин","Марсианский солнечный день немного длиннее земного."],["Среднее расстояние до Луны","≈ 384 400 км","Среднее расстояние между центрами Земли и Луны."],["Задержка сигнала до Луны","≈ 1,3 секунды","Радиосигналу требуется время, чтобы пройти расстояние до Луны."],["Задержка связи с Марсом","≈ 4–24 минуты","Зависит от положения Земли и Марса на орбитах."],["Температура Венеры","≈ 465 °C","Средняя температура поверхности."],["Давление на Венере","≈ 92 бар","Давление у поверхности примерно в 92 раза выше земного."],["Давление на Титане","≈ 1,5 бар","Поверхностное давление азотной атмосферы Титана."],["Первый полёт Ingenuity","19 апреля 2021","Первый управляемый полёт аппарата с двигателем на другой планете."]],
timelineEras:[["1966–1972","Первые посадки и лунные поездки","Surveyor, Apollo и Lunokhod проверили мягкую посадку, дистанционное управление и движение по Луне."],["1975–1982","Исследования Венеры и Марса","Venera передавали данные с поверхности Венеры, Viking изучали Марс с орбиты и поверхности."],["1997–2005","Возвращение мобильных исследований","Sojourner, Spirit и Opportunity открыли новую эру марсоходов; Huygens достиг Титана."],["2008–2018","Новые посадочные лаборатории","Phoenix исследовал лёд, Curiosity анализировал породы, InSight измерял марсотрясения."],["2019–2020","Дальняя сторона Луны и внутренний Марс","Yutu-2 работал на дальней стороне Луны; InSight изучал внутреннее строение Марса."],["2021–2026","Новое поколение роверов и воздушная разведка","Perseverance, Curiosity, Zhurong и Ingenuity расширили возможности робототехники."]]},
en:{planetTitle:"Rotate a world and find a machine",planetLead:"Choose a world, rotate the globe with your mouse or finger, and open mission markers.",machineTitle:"Spacecraft catalogue",machineLead:"Search by vehicle name or landing site. Filter by world and mission status.",tabs:["Planets","Machines","Timeline","Instruments","Statistics","NASA archive","Sources"],body:{moon:"Moon",mars:"Mars",venus:"Venus",titan:"Titan"},live:"Operational",ended:"Mission ended",stationary:"Left on surface",uncertain:"Status uncertain",future:"Not yet arrived",landed:"Remains in place",choose:"Select a machine",chooseText:"Select a marker on the globe or choose a machine from the list.",loc:"Location",year:"Arrival year",kind:"Vehicle type",distance:"Distance travelled",coordinates:"Coordinates",estimated:"estimated",source:"Open primary source ↗",all:"All",active:"Active",filterEnded:"Mission ended",filterStationary:"Left on surface",filterUncertain:"Unconfirmed",search:"Search vehicle, place or type",found:"Results",noMatch:"No machines found.",open:"Open details",timeline:"Exploration history: 1966–2026",timelineLead:"Move the year slider to see which machines had reached a surface by the selected year.",onSurface:"Reached a surface",eras:"Exploration eras",science:"Scientific instruments",scienceLead:"Sensors, cameras and sample collection systems.",stats:"Exploration by the numbers",statsLead:"Reference values and reported distances. Figures may be rounded; active missions show the date of the cited snapshot.",distances:"Rover distances",distanceNote:"Perseverance set a new off-world driving record on 11 October 2026. Active mission distances use the date of the cited summary.",nasa:"NASA Image and Video Library",nasaLead:"Search the open NASA archive for images of the Moon, Mars, Titan, spacecraft and missions.",nasaSearch:"Search the NASA archive",searchBtn:"Search",prev:"← Previous",next:"Next →",loading:"Loading NASA records…",results:"Results",page:"Page",noNasa:"No records found for this query.",nasaError:"The NASA archive is not responding. Please try again.",openNasa:"Open NASA record ↗",presets:["Moon","Mars","Titan","Satellites"],sources:"Sources and data checks",sourcesLead:"NASA, JPL, ESA, USGS and official mission archives are prioritized.",caveat:"Markers use published coordinates. Moon, Mars and Venus maps are based on NASA data; unmapped areas in the Solar System Scope textures are filled with synthesized terrain. Titan uses a global Cassini mosaic. Venus landers and Ingenuity's flight area are marked approximately.",schematic:"Real surface maps. Markers use published landing coordinates; estimated positions are identified in the details.",zoomIn:"Zoom in",zoomOut:"Zoom out",reset:"Reset",spin:"Rotation",pause:"Pause",about:{lunarLander:"A robotic lander designed to touch down softly and investigate the lunar surface.",lunarRover:"A lunar vehicle that travelled across the surface and collected scientific observations.",crewRover:"An electric lunar vehicle driven by astronauts during an Apollo expedition.",farSide:"A robotic explorer operating on the Moon's far side.",marsLander:"A stationary laboratory built to study Martian weather, soil or geology.",marsRover:"A mobile laboratory studying Martian rocks, terrain and surface conditions.",marsFirst:"The first small rover to demonstrate robotic mobility on Mars.",marsHeli:"An experimental helicopter testing powered flight in Mars' thin atmosphere.",activeRover:"An operating autonomous rover investigating the planet's geology and water history.",venusLander:"A Soviet lander that returned data from Venus' extremely hot surface.",titanLander:"A descent probe that returned measurements from Titan's surface."},kinds:{lander:"Lander",rover:"Rover",crew:"Crewed lunar rover",stage:"Descent stage",heli:"Helicopter"},instruments:[["Radioisotope thermoelectric generator (RTG)","Converts heat from radioactive decay into electricity.","Curiosity, Perseverance"],["Laser corner reflector","Returns laser pulses to their source for precise Earth–Moon ranging.","Apollo, Lunokhod"],["Spectrometer","Analyzes light or X-rays from rocks to help identify their composition.","Spirit, Opportunity, Curiosity"],["Panoramic cameras","Capture terrain images for science and route planning.","Viking, Curiosity, Perseverance"],["Robotic arm and drill","Collect, scrape or drill material for analysis.","Curiosity, Perseverance"],["Weather sensors","Measure surface temperature, pressure and wind.","Viking, Curiosity"],["APXS X-ray spectrometer","Helps identify the elemental composition of rocks and soil.","Sojourner, Spirit, Opportunity"],["Ground-penetrating radar","Analyzes reflected radio waves to reveal subsurface layers.","Yutu-2"],["Sample caching system","Seals rock samples in tubes for a possible return to Earth.","Perseverance"],["SEIS seismometer","Recorded marsquakes and seismic waves to study Mars' interior.","InSight"],["MAHLI camera","Takes close-up images of rocks and soil from a robotic arm.","Curiosity"],["SAM laboratory","Heats samples and analyzes released gases.","Curiosity"]],
statCards:[["Lunar day-night cycle","≈ 29.5 Earth days","A full surface light cycle lasts about one synodic month."],["A Martian day (sol)","24 h 39 min","A Martian solar day is slightly longer than an Earth day."],["Average distance to the Moon","≈ 384,400 km","Mean distance between the centres of Earth and the Moon."],["Signal delay to the Moon","≈ 1.3 seconds","Radio signals take time to cross the Earth–Moon distance."],["Signal delay to Mars","≈ 4–24 minutes","Varies with the relative positions of Earth and Mars."],["Venus surface temperature","≈ 465 °C","Mean surface temperature."],["Venus surface pressure","≈ 92 bar","About 92 times Earth's atmospheric pressure at the surface."],["Titan surface pressure","≈ 1.5 bar","Surface pressure of Titan's nitrogen-rich atmosphere."],["Ingenuity's first flight","19 April 2021","The first powered, controlled flight on another planet."]],
timelineEras:[["1966–1972","First landings and lunar driving","Surveyor, Apollo and Lunokhod tested soft landings, remote operation and driving on the Moon."],["1975–1982","Venus and Mars surface science","Venera returned Venus surface data while Viking explored Mars from orbit and the ground."],["1997–2005","Mobile exploration returns","Sojourner, Spirit and Opportunity opened a new rover era; Huygens reached Titan."],["2008–2018","New lander laboratories","Phoenix studied ice, Curiosity analyzed rocks and InSight measured marsquakes."],["2019–2020","Far-side and interior exploration","Yutu-2 worked on the Moon's far side while InSight studied Mars' interior."],["2021–2026","A new generation of rovers and aerial scouting","Perseverance, Curiosity, Zhurong and Ingenuity expanded robotic exploration."]]},
tr:{planetTitle:"Bir dünyayı döndürün, aracı bulun",planetLead:"Bir gök cismi seçin, küreyi fareyle veya parmağınızla döndürün ve görev işaretçilerini açın.",machineTitle:"Uzay araçları kataloğu",machineLead:"Araç adına veya iniş yerine göre arayın. Gök cismi ve görev durumuna göre filtreleyin.",tabs:["Gezegenler","Araçlar","Zaman çizelgesi","Bilimsel cihazlar","İstatistikler","NASA arşivi","Kaynaklar"],body:{moon:"Ay",mars:"Mars",venus:"Venüs",titan:"Titan"},live:"Çalışıyor",ended:"Görev sona erdi",stationary:"Yüzeyde bırakıldı",uncertain:"Durum belirsiz",future:"Henüz ulaşmadı",landed:"Yerinde duruyor",choose:"Bir araç seçin",chooseText:"Küre üzerindeki bir işarete veya aşağıdaki araç listesine dokunun.",loc:"Konum",year:"Varış yılı",kind:"Araç türü",distance:"Kat edilen mesafe",coordinates:"Koordinatlar",estimated:"tahmini",source:"Birincil kaynağı aç ↗",all:"Tümü",active:"Aktif",filterEnded:"Görev sona erdi",filterStationary:"Yüzeyde bırakıldı",filterUncertain:"Doğrulanmadı",search:"Araç, yer veya tür ara",found:"Sonuç",noMatch:"Araç bulunamadı.",open:"Ayrıntıları aç",timeline:"Keşif tarihi: 1966–2026",timelineLead:"Seçilen yıla kadar yüzeye ulaşmış araçları görmek için yıl kaydırıcısını hareket ettirin.",onSurface:"Yüzeye ulaştı",eras:"Keşif dönemleri",science:"Bilimsel cihazlar",scienceLead:"Sensörler, kameralar ve örnek toplama sistemleri.",stats:"Rakamlarla keşif",statsLead:"Referans değerler ve bildirilen mesafeler. Devam eden görevlerde kaynak tarihi belirtilir.",distances:"Gezginlerin kat ettiği mesafe",distanceNote:"Perseverance, 11 Ekim 2026'da Dünya dışındaki sürüş rekorunu yeniledi. Aktif görevlerin mesafeleri kaynak tarihine göredir.",nasa:"NASA Görsel ve Video Kütüphanesi",nasaLead:"Ay, Mars, Titan, uzay araçları ve görevlerin görsellerini NASA'nın açık arşivinde arayın.",nasaSearch:"NASA arşivinde ara",searchBtn:"Ara",prev:"← Önceki",next:"Sonraki →",loading:"NASA kayıtları yükleniyor…",results:"Sonuç",page:"Sayfa",noNasa:"Bu arama için kayıt bulunamadı.",nasaError:"NASA arşivine şu anda ulaşılamıyor. Lütfen tekrar deneyin.",openNasa:"NASA kaydını aç ↗",presets:["Ay","Mars","Titan","Uydular"],sources:"Kaynaklar ve veri kontrolü",sourcesLead:"NASA, JPL, ESA, USGS ve resmî görev arşivleri önceliklidir.",caveat:"İşaretçiler yayımlanmış koordinatları kullanır. Ay, Mars ve Venüs haritaları NASA verilerine dayanır; Solar System Scope dokularındaki henüz haritalanmamış alanlar sentezlenmiş araziyle tamamlanmıştır. Titan için Cassini küresel mozaiği kullanılır. Venüs inişleri ile Ingenuity uçuş alanı yaklaşık konum olarak gösterilir.",schematic:"Gerçek yüzey haritaları. İşaretçiler yayımlanmış iniş koordinatlarına yerleştirilir; tahmini konumlar ayrıntılarda belirtilir.",zoomIn:"Yakınlaştır",zoomOut:"Uzaklaştır",reset:"Sıfırla",spin:"Dönüş",pause:"Duraklat",about:{lunarLander:"Ay yüzeyine yumuşak iniş yapmak ve yüzeyi incelemek için tasarlanmış robotik araç.",lunarRover:"Ay yüzeyinde ilerleyerek bilimsel gözlemler toplayan gezgin.",crewRover:"Apollo seferlerinde astronotların kullandığı elektrikli Ay aracı.",farSide:"Ay'ın uzak yüzünde çalışan robotik araştırma aracı.",marsLander:"Mars'ın hava koşullarını, toprağını veya jeolojisini inceleyen sabit laboratuvar.",marsRover:"Mars kayalarını, araziyi ve yüzey koşullarını araştıran hareketli laboratuvar.",marsFirst:"Mars'ta robotik hareketi kanıtlayan ilk küçük gezgin.",marsHeli:"Mars'ın ince atmosferinde motorlu uçuşu test eden deneysel helikopter.",activeRover:"Gezegenin jeolojisini ve su geçmişini inceleyen aktif otonom gezgin.",venusLander:"Venüs'ün aşırı sıcak yüzeyinden veri gönderen Sovyet iniş aracı.",titanLander:"Titan yüzeyinden doğrudan ölçümler gönderen iniş sondası."},kinds:{lander:"İniş aracı",rover:"Gezgin / rover",crew:"İnsanlı Ay aracı",stage:"İniş kademesi",heli:"Helikopter"},instruments:[["Radyoizotop termoelektrik jeneratör (RTG)","Radyoaktif bozunmadan gelen ısıyı elektriğe dönüştürür.","Curiosity, Perseverance"],["Lazer köşe yansıtıcı","Lazer darbesini kaynağa geri göndererek Dünya–Ay mesafesini ölçmeye yardımcı olur.","Apollo, Lunokhod"],["Spektrometre","Işık veya X-ışınlarını analiz ederek kaya bileşimini belirlemeye yardımcı olur.","Spirit, Opportunity, Curiosity"],["Panoramik kameralar","Bilimsel inceleme ve rota planlaması için arazi görüntüleri çeker.","Viking, Curiosity, Perseverance"],["Robot kol ve matkap","Analiz için malzeme toplar, kazır veya deler.","Curiosity, Perseverance"],["Meteoroloji sensörleri","Yüzey sıcaklığını, basıncı ve rüzgârı ölçer.","Viking, Curiosity"],["APXS X-ışını spektrometresi","Kaya ve toprağın element bileşimini belirlemeye yardımcı olur.","Sojourner, Spirit, Opportunity"],["Yer altı radarı","Yansıyan radyo dalgalarını analiz ederek yüzey altındaki katmanları ortaya çıkarır.","Yutu-2"],["Örnek saklama sistemi","Kaya örneklerini gelecekte Dünya'ya getirilebilmesi için tüplere kapatır.","Perseverance"],["SEIS sismometresi","Mars depremlerini ve sismik dalgaları kaydederek iç yapıyı araştırdı.","InSight"],["MAHLI kamerası","Robot kolun ucundan yakın çekim görüntüler alır.","Curiosity"],["SAM laboratuvarı","Örnekleri ısıtır ve açığa çıkan gazları analiz eder.","Curiosity"]],
statCards:[["Ay'da gündüz-gece döngüsü","≈ 29,5 Dünya günü","Tam aydınlık döngüsü yaklaşık bir sinodik ay sürer."],["Mars'ta bir gün (sol)","24 sa 39 dk","Mars'ın güneş günü Dünya gününden biraz daha uzundur."],["Ay'a ortalama uzaklık","≈ 384.400 km","Dünya ile Ay merkezleri arasındaki ortalama mesafe."],["Ay'a sinyal gecikmesi","≈ 1,3 saniye","Radyo sinyallerinin Ay'a ulaşması zaman alır."],["Mars ile iletişim gecikmesi","≈ 4–24 dakika","Dünya ve Mars'ın konumlarına göre değişir."],["Venüs yüzey sıcaklığı","≈ 465 °C","Ortalama yüzey sıcaklığı."],["Venüs yüzey basıncı","≈ 92 bar","Yüzeyde Dünya basıncının yaklaşık 92 katı."],["Titan yüzey basıncı","≈ 1,5 bar","Titan atmosferinin yüzey basıncı."],["Ingenuity'nin ilk uçuşu","19 Nisan 2021","Başka bir gezegende ilk kontrollü motorlu uçuş."]],
timelineEras:[["1966–1972","İlk inişler ve Ay'da sürüş","Surveyor, Apollo ve Lunokhod; inişi, uzaktan kontrolü ve Ay'da sürüşü test etti."],["1975–1982","Venüs ve Mars araştırmaları","Venera Venüs yüzeyinden veri gönderdi; Viking Mars'ı yörüngeden ve yüzeyden inceledi."],["1997–2005","Gezginlerin dönüşü","Sojourner, Spirit ve Opportunity yeni bir rover dönemi başlattı; Huygens Titan'a ulaştı."],["2008–2018","Yeni iniş laboratuvarları","Phoenix buzu, Curiosity kayaları araştırdı; InSight Mars depremlerini ölçtü."],["2019–2020","Uzak yüz ve iç yapı araştırması","Yutu-2 Ay'ın uzak yüzünde çalışırken InSight Mars'ın içini inceledi."],["2021–2026","Yeni gezginler ve havadan keşif","Perseverance, Curiosity, Zhurong ve Ingenuity robotik keşfi genişletti."]]}
};
const t=C[L]||C.ru;t.unknown=t.uncertain;const $=id=>document.getElementById(id),esc=v=>String(v==null?"":v).replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
document.querySelectorAll("[data-or-copy]").forEach(el=>{let v=t;for(const k of el.dataset.orCopy.split("."))v=v&&v[k];if(v!=null)el.textContent=String(v);});
document.querySelectorAll("[data-or-placeholder]").forEach(el=>{if(t[el.dataset.orPlaceholder])el.placeholder=t[el.dataset.orPlaceholder];});
const M=[
["surveyor1","moon",1966,1966,"ended",-2.46,-43.21,"lander","Oceanus Procellarum","Surveyor 1","lunarLander",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/surveyor.html"],
["surveyor3","moon",1967,1967,"ended",-2.99,-23.34,"lander","Oceanus Procellarum","Surveyor 3","lunarLander",null,"https://science.nasa.gov/resource/surveyor-3/"],
["surveyor7","moon",1968,1968,"ended",-40.9,-11.5,"lander","Tycho crater","Surveyor 7","lunarLander",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/surveyor.html"],
["apollo11","moon",1969,null,"stationary",.674,23.473,"stage","Sea of Tranquility","Apollo 11 descent stage","lunarLander",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo.html"],
["apollo12","moon",1969,null,"stationary",-3.013,-23.422,"stage","Oceanus Procellarum","Apollo 12 Intrepid descent stage","lunarLander",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo.html"],
["lunokhod1","moon",1970,1971,"ended",38.3152,-35.008,"rover","Mare Imbrium","Lunokhod 1","lunarRover",10.5,"https://nssdc.gsfc.nasa.gov/planetary/lunar/lunokhod.html"],
["apollo15","moon",1971,null,"stationary",26.132,3.633,"crew","Hadley–Apennine","Apollo 15 Lunar Roving Vehicle","crewRover",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html"],
["apollo16","moon",1972,null,"stationary",-8.973,15.501,"crew","Descartes Highlands","Apollo 16 Lunar Roving Vehicle","crewRover",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html"],
["apollo17","moon",1972,null,"stationary",20.191,30.772,"crew","Taurus–Littrow Valley","Apollo 17 Lunar Roving Vehicle","crewRover",null,"https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html"],
["lunokhod2","moon",1973,1973,"ended",25.83233,30.92211,"rover","Mare Serenitatis","Lunokhod 2","lunarRover",37,"https://nssdc.gsfc.nasa.gov/planetary/lunar/lunokhod.html"],
["venera9","venus",1975,1975,"ended",31.01,-68.36,"lander","NE slope of Beta Regio","Venera 9 lander","venusLander",null,"https://nssdc.gsfc.nasa.gov/planetary/venera.html",true],
["viking1","mars",1976,1982,"ended",22.27,-47.95,"lander","Chryse Planitia","Viking 1 lander","marsLander",null,"https://nssdc.gsfc.nasa.gov/planetary/viking.html"],
["viking2","mars",1976,1980,"ended",47.64,-134.29,"lander","Utopia Planitia","Viking 2 lander","marsLander",null,"https://nssdc.gsfc.nasa.gov/planetary/viking.html"],
["venera13","venus",1982,1982,"ended",-7.55,-56.31,"lander","Navka Planitia, east of Phoebe Regio","Venera 13 lander","venusLander",null,"https://nssdc.gsfc.nasa.gov/planetary/venera.html",true],
["venera14","venus",1982,1982,"ended",-13.05,-49.81,"lander","Navka Planitia, east of Phoebe Regio","Venera 14 lander","venusLander",null,"https://nssdc.gsfc.nasa.gov/planetary/venera.html",true],
["sojourner","mars",1997,1997,"ended",19.13,-33.22,"rover","Ares Vallis","Sojourner","marsFirst",.1,"https://science.nasa.gov/mission/pathfinder/"],
["spirit","mars",2004,2010,"ended",-14.57,175.47,"rover","Gusev Crater","Spirit","marsRover",7.7,"https://science.nasa.gov/mission/mer/"],
["opportunity","mars",2004,2019,"ended",-1.95,-5.53,"rover","Meridiani Planum","Opportunity","marsRover",45.16,"https://science.nasa.gov/mission/mer/"],
["phoenix","mars",2008,2008,"ended",68.22,-125.75,"lander","Vastitas Borealis","Phoenix lander","marsLander",null,"https://science.nasa.gov/mission/phoenix/"],
["curiosity","mars",2012,null,"active",-4.59,137.44,"rover","Gale Crater","Curiosity","activeRover",38.07,"https://science.nasa.gov/mission/msl-curiosity/"],
["insight","mars",2018,2022,"ended",4.5,135.6,"lander","Elysium Planitia","InSight lander","marsLander",null,"https://science.nasa.gov/mission/insight/"],
["yutu2","moon",2019,null,"uncertain",-45.4562,177.5885,"rover","Von Kármán crater, far side","Yutu-2","farSide",null,"https://www.planetary.org/space-missions/change-4"],
["perseverance","mars",2021,null,"active",18.445,77.451,"rover","Jezero Crater","Perseverance","activeRover",45.22,"https://science.nasa.gov/mission/mars-2020-perseverance/"],
["ingenuity","mars",2021,2024,"ended",18.497,77.323,"heli","Jezero Crater flight area","Ingenuity helicopter","marsHeli",null,"https://science.nasa.gov/mission/mars-2020-perseverance/",true],
["zhurong","mars",2021,2022,"ended",25.066,109.925,"rover","Utopia Planitia","Zhurong rover","marsRover",null,"https://www.planetary.org/space-missions/zhurong"],
["pragyan","moon",2023,2023,"ended",-69.373,32.319,"rover","Shiv Shakti region","Pragyan rover","lunarRover",null,"https://www.isro.gov.in/Chandrayaan3.html"],
["huygens","titan",2005,2005,"ended",-10.3,167.7,"lander","Southern hemisphere (approx.)","Huygens probe","titanLander",null,"https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens"]
].map(a=>({id:a[0],body:a[1],year:a[2],end:a[3],state:a[4],lat:a[5],lon:a[6],kind:a[7],place:a[8],name:a[9],about:a[10],km:a[11],src:a[12],approx:!!a[13]}));
const byId=Object.fromEntries(M.map(m=>[m.id,m])),n=m=>m.name,bodyName=b=>t.body[b],kindName=m=>t.kinds[m.kind],status=m=>m.state==="active"?t.live:m.state==="stationary"?t.landed:m.state==="uncertain"?t.unknown:t.ended,statusClass=m=>m.state==="active"?"active":m.state==="uncertain"?"uncertain":m.state==="stationary"?"stationary":"ended",about=m=>t.about[m.about]||"";
let body="moon",selected="apollo11",tab="planets",fBody="all",fState="all",query="",year=2026,rotation=0,tilt=-.13,zoom=1,spinning=true,renderer=null,scene=null,camera=null,globeRoot=null,globeMesh=null,globeRaycaster=null,globePointer=null,globeTextures={},globeAtmosphere=null,markerRecords=[];
const tabKeys=["planets","machines","timeline","science","figures","nasa","sources"],bodies=["moon","mars","venus","titan"];
function showTab(k){if(!tabKeys.includes(k))return;tab=k;document.querySelectorAll("[data-or-tab]").forEach(b=>{let on=b.dataset.orTab===k;b.classList.toggle("is-active",on);b.setAttribute("aria-selected",String(on));});document.querySelectorAll("[data-or-panel]").forEach(p=>p.hidden=p.dataset.orPanel!==k);if(k==="planets")draw();if(k==="machines")renderMachines();if(k==="timeline")renderTimeline();if(k==="science")renderScience();if(k==="figures")renderFigures();if(k==="sources")renderSources();if(k==="nasa"&&!nasa.loaded)loadNASA();}
function renderDetail(){let m=byId[selected],host=$("or-machine-detail");if(!host)return;if(!m){host.innerHTML="<h3>"+esc(t.choose)+"</h3>";return;}let km=m.km==null?"—":"≈ "+String(m.km).replace(".",L==="en"?".":",")+" "+(L==="ru"?"км":"km"),coord=Math.abs(m.lat).toFixed(3)+"° "+(m.lat>=0?"N":"S")+" · "+Math.abs(m.lon).toFixed(3)+"° "+(m.lon>=0?"E":"W");host.innerHTML='<div class="or-detail-top"><span class="or-status '+statusClass(m)+'">'+esc(status(m))+'</span><span class="or-kicker">'+esc(bodyName(m.body))+' · '+m.year+'</span></div><h3>'+esc(n(m))+'</h3><p class="or-detail-copy">'+esc(about(m))+'</p><dl class="or-facts"><div><dt>'+esc(t.loc)+'</dt><dd>'+esc(m.place)+'</dd></div><div><dt>'+esc(t.year)+'</dt><dd>'+m.year+(m.end?" – "+m.end:"")+'</dd></div><div><dt>'+esc(t.kind)+'</dt><dd>'+esc(kindName(m))+'</dd></div><div><dt>'+esc(t.distance)+'</dt><dd>'+esc(km)+'</dd></div><div><dt>'+esc(t.coordinates)+'</dt><dd>'+esc(coord)+(m.approx?' · '+esc(t.estimated):'')+'</dd></div></dl><a class="or-source-link" href="'+esc(m.src)+'" target="_blank" rel="noopener noreferrer">'+esc(t.source)+'</a>';}
function renderPlanetList(){let list=$("or-planet-machines");if(!list)return;let label=$("or-planet-name");if(label)label.textContent=bodyName(body);let found=M.filter(m=>m.body===body).sort((a,b)=>a.year-b.year);$("or-planet-count").textContent=found.length;list.innerHTML=found.map(m=>'<button class="or-mini-machine '+(m.id===selected?"is-selected":"")+'" data-or-open="'+m.id+'" type="button"><span>'+esc(n(m))+'</span><small>'+m.year+' · '+esc(status(m))+'</small></button>').join("");}
const TEXTURES={
moon:"https://raw.githubusercontent.com/Shriisoot/Planets-texture/main/2k_moon.jpg",
mars:"https://raw.githubusercontent.com/JiayuanZhu/solar-system-viz/main/textures/2k_mars.jpg",
venus:"https://raw.githubusercontent.com/JiayuanZhu/solar-system-viz/main/textures/2k_venus_surface.jpg",
titan:"https://assets.science.nasa.gov/dynamicimage/assets/science/psd/solar/2023/09/p/i/a/PIA22770-1.jpg?crop=faces%2Cfocalpoint&fit=clip&h=2880&w=5760"
};
const BODY_GLOW={moon:0x9db8d2,mars:0xf18a5f,venus:0xe8b76c,titan:0xe4a04c};
function globeVector(lat,lon,radius){
 const latRad=lat*Math.PI/180;
 const phi=(lon+180)*Math.PI/180;
 const theta=Math.PI/2-latRad;
 return new THREE.Vector3(-Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi)).multiplyScalar(radius);
}
function addGlobeStars(){
 const vertices=[];
 for(let i=0;i<1150;i++){
  const y=1-2*(i+.5)/1150;
  const radius=Math.sqrt(1-y*y);
  const angle=i*2.399963229728653;
  const distance=3.8+(i%9)*.31;
  vertices.push(Math.cos(angle)*radius*distance,y*distance,Math.sin(angle)*radius*distance);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
 const material=new THREE.PointsMaterial({color:0xc7d9f4,size:.012,transparent:true,opacity:.78,sizeAttenuation:true});
 scene.add(new THREE.Points(geometry,material));
}
function rebuildMarkers(){
 if(!globeRoot)return;
 markerRecords.forEach(record=>{
  globeRoot.remove(record.group);
  record.dot.geometry.dispose();
  record.dot.material.dispose();
  record.ring.geometry.dispose();
  record.ring.material.dispose();
 });
 markerRecords=[];
 M.filter(m=>m.body===body).forEach(m=>{
  const normal=globeVector(m.lat,m.lon,1).normalize();
  const group=new THREE.Group();
  group.position.copy(normal.clone().multiplyScalar(1.001));
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  const active=m.id===selected;
  const dot=new THREE.Mesh(
   new THREE.SphereGeometry(.010,16,12),
   new THREE.MeshStandardMaterial({
    color:active?0xffffff:(m.state==="active"?0x5df0bd:0x60d0ff),
    emissive:active?0xffffff:(m.state==="active"?0x26b88e:0x168cb7),
    emissiveIntensity:active?1.5:1.1,roughness:.28,metalness:.05
   })
  );
  dot.position.z=.009;
  dot.userData.machineId=m.id;
  group.add(dot);
  const ring=new THREE.Mesh(
   new THREE.TorusGeometry(.020,.0022,6,28),
   new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95})
  );
  ring.position.z=.0025;
  ring.visible=active;
  group.add(ring);
  globeRoot.add(group);
  markerRecords.push({id:m.id,group,dot,ring});
 });
}
function updateMarkerSelection(){
 markerRecords.forEach(record=>{
  const machine=byId[record.id];
  const active=record.id===selected;
  record.dot.scale.setScalar(active?1.55:1);
  record.dot.material.color.set(active?0xffffff:(machine.state==="active"?0x5df0bd:0x60d0ff));
  record.dot.material.emissive.set(active?0xffffff:(machine.state==="active"?0x26b88e:0x168cb7));
  record.ring.visible=active;
 });
}
function setGlobeBody(value){
 body=value;
 if(!globeMesh||!THREE)return;
 const applyTexture=texture=>{
  if(body!==value||!globeMesh)return;
  globeMesh.material.map=texture||null;
  globeMesh.material.color.set(texture?0xffffff:BODY_GLOW[value]);
  globeMesh.material.needsUpdate=true;
  if(globeAtmosphere)globeAtmosphere.material.color.set(BODY_GLOW[value]);
  draw();
 };
 if(globeTextures[value])applyTexture(globeTextures[value]);
 else{
  applyTexture(null);
  const loader=new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  loader.load(TEXTURES[value],texture=>{
   texture.colorSpace=THREE.SRGBColorSpace;
   texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   texture.wrapS=THREE.ClampToEdgeWrapping;
   texture.wrapT=THREE.ClampToEdgeWrapping;
   globeTextures[value]=texture;
   applyTexture(texture);
  },undefined,error=>{
   console.error("[Orbital Research] Surface texture failed to load:",value,TEXTURES[value],error);
  });
 }
 rebuildMarkers();
 draw();
}
function draw(){
 if(!renderer||!scene||!camera)return;
 updateMarkerSelection();
 renderer.render(scene,camera);
}
function chooseMachine(id,go){let m=byId[id];if(!m)return;selected=id;if(body!==m.body){body=m.body;setGlobeBody(body);}document.querySelectorAll("[data-or-body]").forEach(b=>{let on=b.dataset.orBody===body;b.classList.toggle("is-active",on);b.setAttribute("aria-pressed",String(on));});renderPlanetList();renderDetail();draw();if(go!==false)showTab("planets");}
function setBody(v){if(!bodies.includes(v))return;body=v;setGlobeBody(body);let m=M.find(x=>x.body===v);if(m)selected=m.id;document.querySelectorAll("[data-or-body]").forEach(b=>{let on=b.dataset.orBody===v;b.classList.toggle("is-active",on);b.setAttribute("aria-pressed",String(on));});renderPlanetList();renderDetail();draw();}
function initGlobe(){
 const mount=$("or-globe");
 if(!mount)return;
 if(!window.THREE){
  mount.textContent="3D globe library is unavailable. Please reload the page.";
  return;
 }
 try{
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x020817);
  camera=new THREE.PerspectiveCamera(36,1,.1,100);
  camera.position.set(0,0,4.15);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(mount.clientWidth||520,mount.clientHeight||440,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-label","Interactive 3D globe with mission landing markers");
  renderer.domElement.style.width="100%";
  renderer.domElement.style.height="100%";
  renderer.domElement.style.display="block";
  renderer.domElement.style.touchAction="none";
  mount.replaceChildren(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc4dcff,0x152033,1.35));
  const sun=new THREE.DirectionalLight(0xffffff,2.3);
  sun.position.set(-3.5,2.8,4.5);
  scene.add(sun);
  const fill=new THREE.DirectionalLight(0x648ac7,.38);
  fill.position.set(3,-2,-3);
  scene.add(fill);
  addGlobeStars();
  globeRoot=new THREE.Group();
  globeRoot.rotation.set(tilt,-Math.PI/2+rotation,0);
  scene.add(globeRoot);
  globeMesh=new THREE.Mesh(
   new THREE.SphereGeometry(1,128,96),
   new THREE.MeshStandardMaterial({color:BODY_GLOW[body],roughness:.94,metalness:0})
  );
  globeRoot.add(globeMesh);
  globeAtmosphere=new THREE.Mesh(
   new THREE.SphereGeometry(1.025,80,64),
   new THREE.MeshBasicMaterial({color:BODY_GLOW[body],transparent:true,opacity:.07,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false})
  );
  globeRoot.add(globeAtmosphere);
  globeRaycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  const element=renderer.domElement;
  element.addEventListener("pointerdown",event=>{
   if(event.button!==undefined&&event.button!==0)return;
   globePointer={x:event.clientX,y:event.clientY,rotation:rotation,tilt:tilt,moved:false};
   element.setPointerCapture(event.pointerId);
  });
  element.addEventListener("pointermove",event=>{
   if(!globePointer)return;
   const dx=event.clientX-globePointer.x;
   const dy=event.clientY-globePointer.y;
   if(Math.abs(dx)+Math.abs(dy)>4)globePointer.moved=true;
   rotation=globePointer.rotation+dx*.006;
   tilt=Math.max(-1.25,Math.min(1.25,globePointer.tilt+dy*.005));
   globeRoot.rotation.x=tilt;
   globeRoot.rotation.y=-Math.PI/2+rotation;
   draw();
  });
  const release=event=>{
   if(!globePointer)return;
   const moved=globePointer.moved;
   globePointer=null;
   if(!moved){
    const rect=element.getBoundingClientRect();
    pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    globeRaycaster.setFromCamera(pointer,camera);
    const targets=[globeMesh].concat(markerRecords.map(record=>record.dot));
    const hit=globeRaycaster.intersectObjects(targets,false)[0];
    if(hit&&hit.object.userData.machineId)chooseMachine(hit.object.userData.machineId,false);
   }
  };
  element.addEventListener("pointerup",release);
  element.addEventListener("pointercancel",()=>{globePointer=null;});
  element.addEventListener("wheel",event=>{
   event.preventDefault();
   zoom=Math.max(.72,Math.min(1.48,zoom+(event.deltaY<0?.07:-.07)));
   camera.position.z=4.15/zoom;
   draw();
  },{passive:false});
  const resize=()=>{
   if(!renderer||!camera)return;
   const width=mount.clientWidth||440;
   const height=mount.clientHeight||width;
   const size=Math.max(240,Math.min(width,height));
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
   renderer.setSize(size,size,false);
   camera.aspect=1;
   camera.updateProjectionMatrix();
   draw();
  };
  if("ResizeObserver" in window){
   const observer=new ResizeObserver(resize);
   observer.observe(mount);
  }else window.addEventListener("resize",resize,{passive:true});
  $("or-zoom-in").addEventListener("click",()=>{
   zoom=Math.min(1.48,zoom+.12);
   camera.position.z=4.15/zoom;
   draw();
  });
  $("or-zoom-out").addEventListener("click",()=>{
   zoom=Math.max(.72,zoom-.12);
   camera.position.z=4.15/zoom;
   draw();
  });
  $("or-reset").addEventListener("click",()=>{
   rotation=0;tilt=-.13;zoom=1;
   globeRoot.rotation.set(tilt,-Math.PI/2,0);
   camera.position.z=4.15;
   draw();
  });
  $("or-spin").addEventListener("click",event=>{
   spinning=!spinning;
   event.currentTarget.textContent=spinning?t.spin:t.pause;
   event.currentTarget.setAttribute("aria-pressed",String(spinning));
  });
  setGlobeBody(body);
  let last=0;
  function frame(now){
   const delta=last?Math.min(.05,(now-last)/1000):0;
   last=now;
   if(spinning&&!globePointer&&tab==="planets"){
    rotation+=delta*.035;
    globeRoot.rotation.y=-Math.PI/2+rotation;
   }
   if(renderer&&scene&&camera&&!document.hidden)renderer.render(scene,camera);
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 }catch(error){
  console.error("[Orbital Research] 3D globe initialisation failed",error);
  mount.textContent="3D globe could not be started in this browser.";
 }
}
function renderMachines(){let host=$("or-machine-grid");let list=M.filter(m=>(fBody==="all"||m.body===fBody)&&(fState==="all"||m.state===fState)&&(!query||[n(m),m.place,bodyName(m.body),kindName(m)].join(" ").toLowerCase().includes(query.toLowerCase())));$("or-machine-count").textContent=list.length;host.innerHTML=list.map(m=>'<article class="or-machine-card"><div class="or-machine-card__top"><span>'+esc(bodyName(m.body))+' · '+m.year+'</span><span class="or-status '+statusClass(m)+'">'+esc(status(m))+'</span></div><h3>'+esc(n(m))+'</h3><p>'+esc(m.place)+' · '+esc(kindName(m))+'</p><p class="or-machine-summary">'+esc(about(m))+'</p><button class="or-text-button" type="button" data-or-open="'+m.id+'">'+esc(t.open)+' ↗</button></article>').join("");$("or-no-machines").hidden=list.length>0;}
function stateAt(m,y){if(y<m.year)return {label:t.future,cls:"future"};if(m.state==="active")return {label:t.live,cls:"active"};if(m.state==="stationary")return {label:t.landed,cls:"stationary"};if(m.state==="uncertain")return {label:t.unknown,cls:"uncertain"};if(m.end&&y>=m.end)return {label:t.ended,cls:"ended"};return {label:t.onSurface,cls:""};}
function renderTimeline(){let el=$("or-year");if(el){year=Number(el.value);$("or-year-value").textContent=year;}$("or-timeline-count").textContent=M.filter(m=>m.year<=year).length;$("or-timeline-list").innerHTML=[...M].sort((a,b)=>a.year-b.year).map(m=>{let s=stateAt(m,year);return '<button class="or-timeline-row '+(year<m.year?"is-future":"")+'" type="button" data-or-open="'+m.id+'"><span class="or-timeline-year">'+m.year+'</span><span class="or-timeline-main"><strong>'+esc(n(m))+'</strong><small>'+esc(bodyName(m.body))+' · '+esc(m.place)+'</small></span><span class="or-status '+s.cls+'">'+esc(s.label)+'</span></button>';}).join("");$("or-eras").innerHTML=t.timelineEras.map(e=>'<article class="or-era"><span>'+esc(e[0])+'</span><h3>'+esc(e[1])+'</h3><p>'+esc(e[2])+'</p></article>').join("");}
function renderScience(){$("or-instruments").innerHTML=t.instruments.map((a,i)=>{let ids=a[2].split(",").map(x=>M.find(m=>n(m).toLowerCase().includes(x.trim().toLowerCase()))?.id).filter(Boolean);return '<article class="or-instrument"><span class="or-instrument-number">'+String(i+1).padStart(2,"0")+'</span><div><h3>'+esc(a[0])+'</h3><p>'+esc(a[1])+'</p><div class="or-used">'+ids.map(id=>'<button type="button" data-or-open="'+id+'">'+esc(n(byId[id]))+'</button>').join("")+'</div></div></article>';}).join("");}
const DIST=[["perseverance",45.22],["opportunity",45.16],["curiosity",38.07],["lunokhod2",37],["lunokhod1",10.5],["spirit",7.7],["sojourner",.1]];
function renderFigures(){$("or-stats").innerHTML=t.statCards.map(a=>'<article class="or-stat"><p>'+esc(a[0])+'</p><strong>'+esc(a[1])+'</strong><small>'+esc(a[2])+'</small></article>').join("");let max=Math.max(...DIST.map(a=>a[1]));$("or-distance-chart").innerHTML=DIST.map(a=>'<a class="or-distance-row" href="'+byId[a[0]].src+'" target="_blank" rel="noopener noreferrer"><span>'+esc(n(byId[a[0]]))+'</span><span class="or-distance-track"><i style="width:'+Math.max(1,a[1]/max*100).toFixed(1)+'%"></i></span><b>'+String(a[1]).replace(".",L==="en"?".":",")+' km</b></a>').join("");}
const SOURCES=[["NASA — Perseverance mission","https://science.nasa.gov/mission/mars-2020-perseverance/","Mission status, instruments and current distance."],["NASA — Curiosity mission","https://science.nasa.gov/mission/msl-curiosity/","Curiosity mission and science payload."],["NASA — Perseverance driving record, October 2026","https://science.nasa.gov/blogs/perseverance-mars-rover/2026/10/12/nasas-perseverance-sets-off-world-record-for-total-distance-driven/","Record announcement from October 2026."],["NASA/JPL — Opportunity distance","https://www.jpl.nasa.gov/news/opportunity-surpasses-20-kilometers-of-total-driving/","Opportunity rover mission and historical distance."],["NASA NSSDC — Apollo Lunar Roving Vehicle","https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html","Apollo 15, 16 and 17 lunar vehicle facts."],["NASA NSSDC — Viking","https://nssdc.gsfc.nasa.gov/planetary/viking.html","Viking lander mission records."],["NASA — InSight","https://science.nasa.gov/mission/insight/","SEIS and Mars interior science."],["NASA — Mars Pathfinder","https://science.nasa.gov/mission/pathfinder/","Sojourner and Pathfinder."],["NASA NSSDC — Venus fact sheet","https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html","Venus reference values."],["NASA NSSDC — Titan fact sheet","https://nssdc.gsfc.nasa.gov/planetary/factsheet/titanfact.html","Titan reference values."],["ESA — Cassini–Huygens","https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens","Huygens and Titan."],["ISRO — Chandrayaan-3","https://www.isro.gov.in/Chandrayaan3.html","Pragyan rover."],["The Planetary Society — Yutu-2","https://www.planetary.org/space-missions/change-4","Chang'e-4 and Yutu-2 mission."],["Solar System Scope — lunar, Mars and Venus textures","https://www.solarsystemscope.com/textures/","Global surface maps used for the 3D globes; texture pack is distributed under CC BY 4.0."],["NASA/JPL — Titan surface mosaic","https://science.nasa.gov/resource/titan-mosaic-the-surface-under-the-haze/","Global Cassini ISS near-infrared surface mosaic of Titan."],["NASA NSSDC — Apollo landing coordinates","https://nssdc.gsfc.nasa.gov/planetary/lunar/apolloland.html","Published Apollo landing-site latitude and longitude."],["NASA — Surveyor 1 coordinates","https://science.nasa.gov/mission/surveyor-1/","Published Surveyor 1 touchdown coordinates."],["NASA — Huygens landing site","https://science.nasa.gov/resource/huygens-landing-site-2/","Huygens landing-site coordinates on Titan."],["ISRO — Chandrayaan-3 surface science","https://www.isro.gov.in/ISRO_EN/Ch3_APXS_volatile_measurements.html","Published Shiv Shakti / Pragyan coordinates."],["USGS — Titan controlled global mosaic (2026)","https://doi.org/10.5066/P14FAEKS","Geodetically controlled Titan mosaic release; CC0."],["NASA Image and Video Library","https://images.nasa.gov/","Open NASA image records."],["NASA Open APIs","https://api.nasa.gov/","NASA API documentation."],["NASA SVS — Lunar maps","https://svs.gsfc.nasa.gov/4720/","Lunar surface imagery."],["USGS Astrogeology","https://astrogeology.usgs.gov/","Planetary mapping resources."],["JPL Solar System Dynamics","https://ssd.jpl.nasa.gov/","Orbital and planetary data."]];
function renderSources(){$("or-sources").innerHTML=SOURCES.map(a=>'<article class="or-source"><div><h3>'+esc(a[0])+'</h3><p>'+esc(a[2])+'</p></div><a href="'+esc(a[1])+'" target="_blank" rel="noopener noreferrer">Open ↗</a></article>').join("");}
const nasa={q:L==="ru"?"Луна":L==="tr"?"Ay":"Moon",page:1,total:0,items:[],busy:false,loaded:false,error:false};
function renderNASA(){let grid=$("or-nasa-grid"),meta=$("or-nasa-meta");if(nasa.busy){grid.innerHTML='<p class="or-empty">'+esc(t.loading)+'</p>';meta.textContent="";return;}if(nasa.error){grid.innerHTML='<p class="or-empty">'+esc(t.nasaError)+'</p>';meta.textContent="";return;}meta.textContent=t.results+": "+Number(nasa.total).toLocaleString()+" · "+t.page+" "+nasa.page;grid.innerHTML=nasa.items.map((it,i)=>{let d=it.data?.[0]||{},img=it.links?.find(a=>a.rel==="preview")?.href||it.links?.[0]?.href||"";if(!/^https:\/\//i.test(img))return "";return '<article class="or-nasa-card"><button type="button" class="or-nasa-image" data-or-nasa-image="'+i+'"><img loading="lazy" src="'+esc(img)+'" alt="'+esc(d.title||"NASA image")+'"></button><div><h3>'+esc(d.title||"NASA image")+'</h3><small>'+esc((d.date_created||"").slice(0,10))+'</small><a href="https://images.nasa.gov/details/'+encodeURIComponent(d.nasa_id||"")+'" target="_blank" rel="noopener noreferrer">'+esc(t.openNasa)+'</a></div></article>';}).join("");$("or-nasa-prev").disabled=nasa.page<=1;$("or-nasa-next").disabled=nasa.page*12>=nasa.total;}
async function loadNASA(){nasa.busy=true;nasa.loaded=true;nasa.error=false;renderNASA();try{let r=await fetch("https://images-api.nasa.gov/search?q="+encodeURIComponent(nasa.q)+"&media_type=image&page="+nasa.page+"&page_size=12",{headers:{Accept:"application/json"}});if(!r.ok)throw Error("NASA "+r.status);let c=(await r.json()).collection||{};nasa.items=c.items||[];nasa.total=Number(c.metadata?.total_hits)||0;}catch(e){nasa.error=true;nasa.items=[];nasa.total=0;console.warn("[Orbital Research] NASA archive unavailable",e);}nasa.busy=false;renderNASA();}
document.addEventListener("click",e=>{let x=e.target.closest("[data-or-tab]");if(x){showTab(x.dataset.orTab);return;}x=e.target.closest("[data-or-body]");if(x){setBody(x.dataset.orBody);return;}x=e.target.closest("[data-or-open]");if(x){chooseMachine(x.dataset.orOpen,true);return;}x=e.target.closest("[data-or-filter-body]");if(x){fBody=x.dataset.orFilterBody;document.querySelectorAll("[data-or-filter-body]").forEach(b=>b.classList.toggle("is-active",b===x));renderMachines();return;}x=e.target.closest("[data-or-filter-state]");if(x){fState=x.dataset.orFilterState;document.querySelectorAll("[data-or-filter-state]").forEach(b=>b.classList.toggle("is-active",b===x));renderMachines();return;}x=e.target.closest("[data-or-nasa-preset]");if(x){nasa.q=x.dataset.orNasaPreset;$("or-nasa-query").value=nasa.q;nasa.page=1;nasa.loaded=true;showTab("nasa");loadNASA();return;}x=e.target.closest("[data-or-nasa-image]");if(x){let it=nasa.items[+x.dataset.orNasaImage],d=it?.data?.[0]||{},src=it?.links?.find(a=>a.rel==="preview")?.href||it?.links?.[0]?.href;if(src){$("or-viewer-img").src=src;$("or-viewer-img").alt=d.title||"";$("or-viewer-caption").textContent=d.title||"";$("or-viewer").hidden=false;}return;}if(e.target.closest("[data-or-viewer-close]")||e.target.id==="or-viewer")$("or-viewer").hidden=true;});
$("or-machine-query").addEventListener("input",e=>{query=e.target.value;renderMachines();});$("or-year").addEventListener("input",renderTimeline);
$("or-nasa-form").addEventListener("submit",e=>{e.preventDefault();nasa.q=$("or-nasa-query").value.trim()||"space";nasa.page=1;loadNASA();});$("or-nasa-prev").addEventListener("click",()=>{if(nasa.page>1){nasa.page--;loadNASA();}});$("or-nasa-next").addEventListener("click",()=>{if(nasa.page*12<nasa.total){nasa.page++;loadNASA();}});
$("or-machine-filter-clear").addEventListener("click",()=>{fBody="all";fState="all";query="";$("or-machine-query").value="";document.querySelectorAll("[data-or-filter-body],[data-or-filter-state]").forEach(b=>b.classList.toggle("is-active",b.dataset.orFilterBody==="all"||b.dataset.orFilterState==="all"));renderMachines();});
initGlobe();renderPlanetList();renderDetail();renderMachines();renderTimeline();renderScience();renderFigures();renderSources();let initial=(location.hash||"").slice(1);showTab(tabKeys.includes(initial)?initial:"planets");
})();