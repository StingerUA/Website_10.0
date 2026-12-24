#!/usr/bin/env python3
"""Creates the model pages, atlas pages and catalogue cards for the nine telescopes that were new in Dec 2026.
Existing pages (Hubble, James Webb, Kepler) are never touched here. Run from the repo root; safe to re-run."""
import re, html
from pathlib import Path

NOTE_NEW = ' data-disable-model-player="true" data-disable-scanner="true"'   # no narration recorded yet; not in the printed book

# slug: names (tr, en, ru, ar), meta description (tr, en, ru), story paragraphs (tr, en, ru)
P = {
'chandra': (("Chandra X-Işını Gözlemevi", "Chandra X-ray Observatory", "Рентгеновская обсерватория «Чандра»", "مرصد تشاندرا للأشعة السينية"),
 ("Chandra: 1999'da fırlatılan NASA X-ışını teleskobu. 3D modelini parçalarına ayırın, iç içe dört aynasını ve kameralarını inceleyin.",
  "Chandra is NASA's X-ray telescope, launched in 1999. Take its 3D model apart and explore its four nested mirrors and cameras.",
  "«Чандра» — рентгеновский телескоп НАСА, запущенный в 1999 году. Разберите 3D-модель на части и рассмотрите четыре вложенных зеркала и камеры."),
 (["Hastanede röntgen çektirdiyseniz X-ışınlarını tanıyorsunuz. Uzayda da X-ışınları vardır; ama onları kemikler değil, milyonlarca derece sıcaklıktaki gazlar, patlayan yıldızlar ve kara deliklerin çevresi gösterir.",
   "Dünya'nın havası bu ışınları durdurur. Bu bizim için iyi bir haber, ama gökbilimciler için bir engel! Bu yüzden Chandra 1999'da uzay mekiği Columbia ile yola çıktı ve Dünya'nın çok yükseğinde dolanmaya başladı.",
   "Lara bana sordu: “Baba, X-ışınları aynadan geçip gitmez mi?” Haklıydı! Chandra'nın aynaları bu yüzden iç içe geçmiş fıçılara benzer. Işınlar onlara, suda seken bir taş gibi sıyırarak çarpar ve on metre ötedeki kamerada buluşur.",
   "Chandra patlamış yıldızların renkli bulutlarını, galaksilerin arasındaki sıcak gazı ve Samanyolu'nun merkezindeki dev kara deliğin parlamalarını gösterdi.",
   "Aşağıdaki modeli parçalarına ayırın, bir parçaya dokunun ve ne işe yaradığını okuyun."],
  ["If you have ever had an X-ray at the hospital, you already know X-rays. Space has them too, but there they do not show bones. They come from gas at millions of degrees, from exploding stars and from the surroundings of black holes.",
   "Earth's air stops these rays. That is good news for us, but an obstacle for astronomers! So in 1999 Chandra set off on the space shuttle Columbia and began circling high above Earth.",
   "Lara asked me, “Dad, don't X-rays go straight through a mirror?” She was right! That is why Chandra's mirrors look like barrels placed one inside another. The rays skim off them like a stone skipping on water and meet at a camera ten metres away.",
   "Chandra has shown us the colourful clouds of exploded stars, the hot gas between galaxies and flares from the giant black hole at the centre of the Milky Way.",
   "Take the model below apart, tap a part and read what it does."],
  ["Если вам когда-нибудь делали рентген в больнице, вы уже знакомы с рентгеновскими лучами. В космосе они тоже есть, только показывают не кости. Их испускают газ, раскалённый до миллионов градусов, взрывающиеся звёзды и окрестности чёрных дыр.",
   "Воздух Земли задерживает эти лучи. Для нас это хорошо, а вот астрономам мешает! Поэтому в 1999 году «Чандра» отправилась в путь на шаттле «Колумбия» и стала летать высоко над Землёй.",
   "Лара спросила меня: «Папа, а разве рентгеновские лучи не проходят сквозь зеркало?» И она права! Поэтому зеркала «Чандры» похожи на бочки, вложенные друг в друга. Лучи скользят по ним, как камешек по воде, и встречаются в камере за десять метров.",
   "«Чандра» показала нам разноцветные облака взорвавшихся звёзд, горячий газ между галактиками и вспышки огромной чёрной дыры в центре Млечного Пути.",
   "Разберите модель ниже на части, нажмите на любую деталь и прочитайте, для чего она нужна."])),
'spitzer': (("Spitzer Uzay Teleskobu", "Spitzer Space Telescope", "Космический телескоп «Спитцер»", "تلسكوب سبيتزر الفضائي"),
 ("Spitzer: 2003-2020 arasında evrenin ısısını gören NASA kızılötesi teleskobu. 3D modelini parçalarına ayırıp helyum tankını ve aletlerini görün.",
  "Spitzer was NASA's infrared telescope that saw the heat of the universe from 2003 to 2020. Take its 3D model apart to see the helium tank and instruments.",
  "«Спитцер» — инфракрасный телескоп НАСА, видевший тепло Вселенной с 2003 по 2020 год. Разберите 3D-модель и рассмотрите бак с гелием и приборы."),
 (["Elinizi yanağınıza yaklaştırın; dokunmadan da sıcaklığını hissedersiniz, değil mi? İşte bu, gözle görülmeyen kızılötesi ışıktır. Spitzer evreni tam da bu ışıkta görüyordu.",
   "Kızılötesi ışık toz bulutlarının içinden geçebilir. Spitzer bu sayede bulutların arkasına saklanan yeni doğmuş yıldızları buldu.",
   "Isıyı görebilmek için önce kendinizin çok soğuk olması gerekir. Spitzer bu yüzden içinde sıvı helyum dolu bir tank taşıdı ve neredeyse var olabilecek en düşük sıcaklığa kadar soğudu.",
   "En sevdiğim keşfi, TRAPPIST-1 yıldızının çevresindeki yedi gezegendir. Hepsi Dünya'mıza yakın boydadır. Lara her birine bir isim taktı bile!",
   "Spitzer 30 Ocak 2020'de görevini tamamladı. Modelini parçalarına ayırarak onu içeriden tanıyabilirsiniz."],
  ["Hold your hand close to your cheek. You can feel its warmth without touching, can't you? That is infrared light, invisible to the eye. Spitzer saw the universe in exactly this light.",
   "Infrared light can pass through clouds of dust. That let Spitzer find newborn stars hiding behind them.",
   "To see heat, you must first be very cold yourself. So Spitzer carried a tank full of liquid helium and cooled down almost to the lowest temperature possible.",
   "My favourite of its discoveries is the seven planets around the star TRAPPIST-1. All of them are close to Earth in size. Lara has already given each one a name!",
   "Spitzer finished its mission on 30 January 2020. Take its model apart and get to know it from the inside."],
  ["Поднесите ладонь к щеке. Чувствуете тепло, даже не касаясь? Это и есть инфракрасный свет, невидимый глазу. Именно в таком свете «Спитцер» видел Вселенную.",
   "Инфракрасный свет проходит сквозь облака пыли. Благодаря этому «Спитцер» находил новорождённые звёзды, которые за ними прячутся.",
   "Чтобы видеть тепло, нужно самому быть очень холодным. Поэтому «Спитцер» нёс бак с жидким гелием и остывал почти до самой низкой температуры, какая только возможна.",
   "Моё любимое его открытие — семь планет у звезды TRAPPIST-1. Все они размером почти с Землю. Лара уже придумала имя каждой!",
   "«Спитцер» завершил работу 30 января 2020 года. Разберите его модель на части и познакомьтесь с ним изнутри."])),
'tess': (("TESS Gezegen Avcısı", "TESS Planet Hunter", "Охотник за планетами TESS", "تيس صائد الكواكب"),
 ("TESS: yakın yıldızların çevresinde gezegen arayan NASA teleskobu. 3D modelini parçalarına ayırın, dört kamerasını yakından görün.",
  "TESS is the NASA telescope that searches for planets around nearby stars. Take its 3D model apart and see its four cameras up close.",
  "TESS — телескоп НАСА, который ищет планеты у близких звёзд. Разберите 3D-модель на части и рассмотрите четыре его камеры."),
 (["Uzaktaki bir sokak lambasının önünden bir kelebek geçtiğini düşünün. Işık bir an için azıcık azalır. TESS, yıldızlarda tam olarak bunu arar.",
   "Bir yıldızın ışığı düzenli aralıklarla kısılıyorsa, önünden bir gezegen geçiyor olabilir. TESS bu yöntemle yüzlerce yeni gezegenin bulunmasını sağladı.",
   "Ağabeyi Kepler gökyüzünün küçük bir köşesine çok uzun süre bakmıştı. TESS ise neredeyse bütün gökyüzünü, dilim dilim gezer ve bize yakın, parlak yıldızları seçer.",
   "TESS bir buzdolabından biraz büyüktür ve dört kamerası vardır. Küçük olmak, büyük keşifler yapmaya engel değildir; bunu Lara'ya sık sık hatırlatırım.",
   "Modeli parçalarına ayırın ve kameraların nasıl yan yana durduğuna bakın."],
  ["Imagine a butterfly flying past a distant street lamp. For a moment the light gets just a little dimmer. That is exactly what TESS looks for in stars.",
   "If a star dims at regular intervals, a planet may be passing in front of it. This method has helped TESS find hundreds of new planets.",
   "Its older brother Kepler stared at one small corner of the sky for a very long time. TESS travels over almost the whole sky, slice by slice, and picks bright stars close to us.",
   "TESS is only a little bigger than a refrigerator and has four cameras. Being small does not stop you from making big discoveries; I often remind Lara of that.",
   "Take the model apart and see how the cameras sit side by side."],
  ["Представьте, что мимо далёкого уличного фонаря пролетела бабочка. Свет на миг станет чуть слабее. Именно это TESS ищет у звёзд.",
   "Если звезда тускнеет через равные промежутки времени, возможно, перед ней проходит планета. Этот способ помог TESS найти сотни новых планет.",
   "Его старший брат «Кеплер» очень долго смотрел в один маленький уголок неба. А TESS обходит почти всё небо, полоса за полосой, и выбирает яркие звёзды недалеко от нас.",
   "TESS чуть больше холодильника, и у него четыре камеры. Маленький размер не мешает делать большие открытия: я часто напоминаю об этом Ларе.",
   "Разберите модель на части и посмотрите, как камеры стоят рядом друг с другом."])),
'euclid': (("Euclid Uzay Teleskobu", "Euclid Space Telescope", "Космический телескоп Euclid", "تلسكوب إقليدس الفضائي"),
 ("Euclid: karanlık maddeyi ve karanlık enerjiyi araştıran ESA teleskobu. 3D modelini parçalarına ayırıp 600 megapiksellik kamerasını görün.",
  "Euclid is the ESA telescope that studies dark matter and dark energy. Take its 3D model apart and see its 600-megapixel camera.",
  "Euclid — телескоп ЕКА, который изучает тёмную материю и тёмную энергию. Разберите 3D-модель и рассмотрите камеру на 600 мегапикселей."),
 (["Rüzgârı göremezsiniz, ama yaprakların kıpırdamasından orada olduğunu anlarsınız. Evrende de göremediğimiz bir şey var: karanlık madde. Euclid onu, ışığı nasıl büktüğüne bakarak arıyor.",
   "Avrupa Uzay Ajansı bu teleskobu 1 Temmuz 2023'te fırlattı. Adını, geometrinin babası sayılan Öklid'den aldı.",
   "Euclid milyarlarca galaksinin fotoğrafını çekecek ve gökyüzünün üçte birinin üç boyutlu haritasını çıkaracak. Haritadaki bazı ışıklar on milyar yıl önce yola çıktı!",
   "Bir de karanlık enerji var: evrenin gittikçe daha hızlı genişlemesine yol açan gizemli güç. Onun ne olduğunu henüz kimse bilmiyor. Belki cevabı bir gün siz bulursunuz.",
   "Modeli parçalarına ayırın; dev kamerayı ve aynaları içeride bulacaksınız."],
  ["You cannot see the wind, but you know it is there because the leaves move. The universe also holds something we cannot see: dark matter. Euclid searches for it by looking at how it bends light.",
   "The European Space Agency launched this telescope on 1 July 2023. It is named after Euclid, known as the father of geometry.",
   "Euclid will photograph billions of galaxies and make a three-dimensional map of a third of the sky. Some of the light on that map set out ten billion years ago!",
   "Then there is dark energy, the mysterious force that makes the universe expand faster and faster. Nobody knows yet what it is. Maybe one day you will find the answer.",
   "Take the model apart, and you will find the giant camera and the mirrors inside."],
  ["Ветер нельзя увидеть, но по шевелению листьев понятно, что он есть. Во Вселенной тоже есть то, чего мы не видим: тёмная материя. Euclid ищет её по тому, как она искривляет свет.",
   "Европейское космическое агентство запустило этот телескоп 1 июля 2023 года. Он назван в честь Евклида, которого считают отцом геометрии.",
   "Euclid сфотографирует миллиарды галактик и составит трёхмерную карту трети неба. Часть света на этой карте отправилась в путь десять миллиардов лет назад!",
   "А ещё есть тёмная энергия — таинственная сила, из-за которой Вселенная расширяется всё быстрее. Что это такое, пока не знает никто. Может быть, однажды ответ найдёте вы.",
   "Разберите модель на части: внутри вы найдёте огромную камеру и зеркала."])),
'gaia': (("Gaia Uzay Gözlemevi", "Gaia Space Observatory", "Космическая обсерватория «Гайя»", "مرصد غايا الفضائي"),
 ("Gaia: yaklaşık iki milyar yıldızın haritasını çıkaran ESA gözlemevi. 3D modelini parçalarına ayırıp milyar piksellik kamerasını görün.",
  "Gaia is the ESA observatory that mapped almost two billion stars. Take its 3D model apart and see its billion-pixel camera.",
  "«Гайя» — обсерватория ЕКА, составившая карту почти двух миллиардов звёзд. Разберите 3D-модель и рассмотрите камеру на миллиард пикселей."),
 (["Bir şehirde kaybolmamak için haritaya bakarız. Peki ya bir galakside? Gaia, evimiz Samanyolu'nun en ayrıntılı haritasını çıkardı.",
   "Bir gözünüzü kapatıp parmağınıza bakın, sonra öbür gözünüzle bakın: parmağınız yer değiştirir. Gaia da Dünya ile birlikte Güneş'in çevresinde dolanırken yıldızların böyle kaydığını ölçtü ve uzaklıklarını hesapladı.",
   "Bu yöntemle yaklaşık iki milyar yıldızın yerini, rengini ve hareketini öğrendik. Artık Samanyolu'nun geçmişte küçük galaksileri yuttuğunu biliyoruz.",
   "Gaia'nın on metrelik bir şemsiyesi vardı! Onu Güneş'ten koruyor ve bütün aletlerinin kıpırdamadan durmasını sağlıyordu. Avrupa Uzay Ajansı 2013'te başlayan görevi Mart 2025'te bitirdi, ama bilim insanları verilerini hâlâ inceliyor.",
   "Modeli parçalarına ayırın ve iki teleskobun aynalarını bulmaya çalışın."],
  ["In a city we use a map so we do not get lost. But what about a galaxy? Gaia made the most detailed map of our home, the Milky Way.",
   "Close one eye and look at your finger, then switch eyes: your finger seems to jump. As Gaia travelled around the Sun together with Earth, it measured stars shifting in the same way and worked out how far away they are.",
   "That is how we learned the positions, colours and motions of almost two billion stars. Now we know that the Milky Way swallowed smaller galaxies in the past.",
   "Gaia had an umbrella ten metres wide! It shaded the telescope from the Sun and kept all its instruments perfectly steady. The European Space Agency ended the mission, which began in 2013, in March 2025, but scientists are still studying its data.",
   "Take the model apart and try to find the mirrors of its two telescopes."],
  ["Чтобы не заблудиться в городе, мы смотрим на карту. А как быть в галактике? «Гайя» составила самую подробную карту нашего дома — Млечного Пути.",
   "Закройте один глаз и посмотрите на свой палец, а потом другим глазом: палец как будто прыгнет в сторону. Облетая Солнце вместе с Землёй, «Гайя» измеряла такие же сдвиги звёзд и вычисляла расстояние до них.",
   "Так мы узнали положение, цвет и движение почти двух миллиардов звёзд. Теперь известно, что в прошлом Млечный Путь поглощал небольшие галактики.",
   "У «Гайи» был зонтик шириной десять метров! Он закрывал её от Солнца и помогал всем приборам оставаться неподвижными. Европейское космическое агентство завершило миссию, начатую в 2013 году, в марте 2025-го, но учёные до сих пор изучают её данные.",
   "Разберите модель на части и попробуйте найти зеркала двух её телескопов."])),
'roman': (("Nancy Grace Roman Uzay Teleskobu", "Nancy Grace Roman Space Telescope", "Космический телескоп «Нэнси Грейс Роман»", "تلسكوب نانسي غريس رومان الفضائي"),
 ("Nancy Grace Roman: 30 Ağustos 2026'da fırlatılan NASA teleskobu. 3D modelini parçalarına ayırıp 300 megapiksellik kamerasını inceleyin.",
  "Nancy Grace Roman is the NASA telescope launched on 30 August 2026. Take its 3D model apart and explore its 300-megapixel camera.",
  "«Нэнси Грейс Роман» — телескоп НАСА, запущенный 30 августа 2026 года. Разберите 3D-модель и рассмотрите камеру на 300 мегапикселей."),
 (["Hubble'ı bir anahtar deliğinden bakmaya benzetirsek, Roman pencereyi sonuna kadar açmaktır. İkisi de aynı keskinlikte görür, ama Roman tek bakışta en az yüz kat geniş bir alanı yakalar.",
   "Teleskop adını Nancy Grace Roman'dan aldı. O, NASA'nın ilk baş gökbilimcisiydi ve Hubble'ın yapılması için o kadar çok çalıştı ki ona “Hubble'ın annesi” dendi.",
   "Roman 30 Ağustos 2026'da yola çıktı ve ilk fotoğrafları 7 Aralık 2026'da yayımlandı. Yani bu, uzayın en yeni gözlerinden biri!",
   "Görevi büyük: karanlık enerjinin izini sürmek, uzak galaksileri saymak ve binlerce yeni gezegen bulmak. Üstelik yıldızların göz kamaştıran ışığını örtüp yanlarındaki gezegenleri doğrudan görmeyi deneyecek.",
   "Modeli parçalarına ayırın ve bu yeni teleskobu herkesten önce tanıyın."],
  ["If looking through Hubble is like looking through a keyhole, Roman opens the window all the way. Both see equally sharply, but Roman takes in an area at least a hundred times larger at a glance.",
   "The telescope is named after Nancy Grace Roman. She was NASA's first chief astronomer, and she worked so hard to make Hubble happen that people called her the “mother of Hubble”.",
   "Roman set off on 30 August 2026, and its first pictures came out on 7 December 2026. So this is one of the newest eyes in space!",
   "It has a big job: tracing dark energy, counting distant galaxies and finding thousands of new planets. It will also try to cover the dazzling light of stars and see the planets beside them directly.",
   "Take the model apart and be among the first to get to know this new telescope."],
  ["Если смотреть через «Хаббл» — это как заглядывать в замочную скважину, то «Роман» распахивает окно настежь. Оба видят одинаково чётко, но «Роман» за один взгляд охватывает площадь как минимум в сто раз больше.",
   "Телескоп назван в честь Нэнси Грейс Роман. Она была первым главным астрономом НАСА и столько сделала ради «Хаббла», что её называли «мамой Хаббла».",
   "«Роман» отправился в путь 30 августа 2026 года, а первые его снимки опубликовали 7 декабря 2026-го. Так что это один из самых новых глаз в космосе!",
   "Задача у него большая: искать следы тёмной энергии, считать далёкие галактики и находить тысячи новых планет. А ещё он попробует закрыть слепящий свет звёзд и увидеть планеты рядом с ними напрямую.",
   "Разберите модель на части и познакомьтесь с этим новым телескопом одними из первых."])),
'herschel': (("Herschel Uzay Gözlemevi", "Herschel Space Observatory", "Космическая обсерватория «Гершель»", "مرصد هيرشل الفضائي"),
 ("Herschel: 3,5 metrelik aynasıyla soğuk evreni inceleyen ESA gözlemevi (2009-2013). 3D modelini parçalarına ayırıp helyum tankını görün.",
  "Herschel was the ESA observatory that studied the cold universe with a 3.5-metre mirror (2009–2013). Take its 3D model apart to see the helium tank.",
  "«Гершель» — обсерватория ЕКА, изучавшая холодную Вселенную с зеркалом 3,5 метра (2009–2013). Разберите 3D-модель и рассмотрите бак с гелием."),
 (["Yıldızlar nerede doğar? Uzayın en soğuk yerlerinde, karanlık gaz ve toz bulutlarının içinde. Herschel tam da bu soğuk köşeleri görmek için yapıldı.",
   "Adını, 1800 yılında kızılötesi ışığı keşfeden William Herschel'den aldı. O, bir prizmanın renklerinin sıcaklığını ölçmüş ve kırmızının ötesinde, gözün görmediği bir ışık bulmuştu.",
   "Herschel'in 3,5 metrelik aynası bir odanın tabanı kadar genişti. Aletlerini soğutmak için iki bin litreden fazla sıvı helyum taşıyordu.",
   "En çok aradığı şeylerden biri suydu. Yıldızların doğduğu bulutlarda çok büyük miktarda su buldu. Bardağınızdaki suyun bir kısmı belki de Güneş'ten bile yaşlıdır!",
   "Helyum 29 Nisan 2013'te bitti ve Herschel sonsuza kadar uykuya daldı. Modelinde o büyük helyum tankını bulabilir misiniz?"],
  ["Where are stars born? In the coldest places in space, inside dark clouds of gas and dust. Herschel was built to see exactly those cold corners.",
   "It is named after William Herschel, who discovered infrared light in 1800. He measured the temperature of the colours from a prism and found a light beyond red that the eye cannot see.",
   "Herschel's 3.5-metre mirror was as wide as the floor of a room. To cool its instruments it carried more than two thousand litres of liquid helium.",
   "One of the things it searched for most was water. It found enormous amounts in the clouds where stars are born. Some of the water in your glass may even be older than the Sun!",
   "The helium ran out on 29 April 2013, and Herschel fell asleep for good. Can you find the big helium tank in its model?"],
  ["Где рождаются звёзды? В самых холодных местах космоса, внутри тёмных облаков газа и пыли. «Гершель» построили, чтобы видеть именно эти холодные уголки.",
   "Он назван в честь Уильяма Гершеля, который в 1800 году открыл инфракрасный свет. Учёный измерял температуру цветов, на которые призма делит луч, и нашёл за красным свет, невидимый глазу.",
   "Зеркало «Гершеля» шириной 3,5 метра было размером с пол небольшой комнаты. Чтобы охлаждать приборы, он нёс больше двух тысяч литров жидкого гелия.",
   "Одной из главных его целей была вода. В облаках, где рождаются звёзды, он нашёл её огромное количество. Возможно, часть воды в вашем стакане старше Солнца!",
   "29 апреля 2013 года гелий закончился, и «Гершель» уснул навсегда. Сможете найти в модели большой бак с гелием?"])),
'cgro': (("Compton Gama Işını Gözlemevi", "Compton Gamma Ray Observatory", "Гамма-обсерватория «Комптон»", "مرصد كومبتون لأشعة غاما"),
 ("Compton: 1991-2000 arasında gama ışınlarını izleyen 17 tonluk NASA gözlemevi. 3D modelini parçalarına ayırıp dört aletini tanıyın.",
  "Compton was the 17-tonne NASA observatory that watched gamma rays from 1991 to 2000. Take its 3D model apart and meet its four instruments.",
  "«Комптон» — 17-тонная обсерватория НАСА, следившая за гамма-лучами с 1991 по 2000 год. Разберите 3D-модель и узнайте о четырёх её приборах."),
 (["Işığın en güçlü türü gama ışınıdır. Evrende onu ancak en büyük olaylar üretir: dev yıldızların patlaması, çarpışan nötron yıldızları, kara delikler.",
   "Compton bu ışınları izlemek için 5 Nisan 1991'de uzay mekiği Atlantis ile fırlatıldı. Tam 17 tondu; neredeyse üç fil ağırlığında!",
   "Başlangıcı heyecanlıydı. Anteni sıkışıp açılmayınca iki astronot planda olmayan bir uzay yürüyüşüne çıktı ve onu elleriyle kurtardı. Lara bu hikâyeyi her akşam yeniden anlatmamı ister.",
   "Compton neredeyse her gün gökyüzünde kısa ve çok parlak bir gama parlaması gördü. Bu patlamaların çok uzak galaksilerden geldiğini anlamamıza yardım etti.",
   "4 Haziran 2000'de görevini tamamladı ve güvenle okyanusa indirildi. Modelini ayırın ve köşelerdeki sekiz patlama dedektörünü sayın."],
  ["Gamma rays are the most powerful kind of light. In the universe only the biggest events make them: exploding giant stars, colliding neutron stars and black holes.",
   "To watch these rays, Compton was launched on the space shuttle Atlantis on 5 April 1991. It weighed 17 tonnes, almost as much as three elephants!",
   "Its start was exciting. When its antenna got stuck, two astronauts went on an unplanned spacewalk and freed it by hand. Lara asks me to tell this story again every evening.",
   "Almost every day Compton saw a short and very bright gamma-ray flash somewhere in the sky. It helped us understand that these bursts come from very distant galaxies.",
   "On 4 June 2000 it finished its work and was brought down safely into the ocean. Take the model apart and count the eight burst detectors at the corners."],
  ["Гамма-лучи — самый мощный вид света. Во Вселенной их создают только самые грандиозные события: взрывы огромных звёзд, столкновения нейтронных звёзд, чёрные дыры.",
   "Чтобы следить за этими лучами, «Комптон» запустили 5 апреля 1991 года на шаттле «Атлантис». Он весил 17 тонн — почти как три слона!",
   "Начало было захватывающим. Когда антенну заклинило, два астронавта вышли в незапланированный выход в открытый космос и освободили её руками. Лара просит рассказывать эту историю каждый вечер.",
   "Почти каждый день «Комптон» видел в небе короткую и очень яркую гамма-вспышку. Он помог понять, что такие всплески приходят из очень далёких галактик.",
   "4 июня 2000 года он закончил работу, и его безопасно свели в океан. Разберите модель и сосчитайте восемь детекторов вспышек на углах."])),
'fermi': (("Fermi Gama Işını Uzay Teleskobu", "Fermi Gamma-ray Space Telescope", "Гамма-телескоп «Ферми»", "تلسكوب فيرمي لأشعة غاما"),
 ("Fermi: her üç saatte bütün gökyüzünü gama ışınlarında tarayan NASA teleskobu. 3D modelini parçalarına ayırıp 16 kulesini görün.",
  "Fermi is the NASA telescope that scans the whole gamma-ray sky every three hours. Take its 3D model apart and see its 16 towers.",
  "«Ферми» — телескоп НАСА, который каждые три часа просматривает всё небо в гамма-лучах. Разберите 3D-модель и рассмотрите 16 его башен."),
 (["Gözlerimiz gama ışınlarını görebilseydi gökyüzü bambaşka olurdu: Samanyolu parlak bir kuşak gibi ışıldar, uzak galaksiler yanıp söner, arada bir de dev bir flaş patlardı. Fermi gökyüzünü işte böyle görüyor.",
   "NASA onu 11 Haziran 2008'de fırlattı. Dünya'nın çevresinde dolanırken her üç saatte bütün gökyüzünü bir kez tarar.",
   "Fermi'nin aynası yoktur, çünkü gama ışınları aynanın içinden geçip gider. Onun yerine on altı kulesi vardır. Işın kulelerde iki küçük parçacığa dönüşür ve geride izlenebilen bir yol bırakır; karda yürüyen bir tavşanın izi gibi.",
   "2017'de iki nötron yıldızı çarpıştığında Fermi parlamayı gördü. Aynı anda Dünya'daki dedektörler uzayın titreşimini duydu. İnsanlar ilk kez aynı olayı hem “duydu” hem “gördü”!",
   "Modeli parçalarına ayırın, kuleleri ve altlarındaki kristalleri bulun."],
  ["If our eyes could see gamma rays, the sky would look completely different. The Milky Way would glow like a bright belt, distant galaxies would flicker, and now and then a giant flash would go off. That is how Fermi sees the sky.",
   "NASA launched it on 11 June 2008. As it circles Earth, it scans the whole sky once every three hours.",
   "Fermi has no mirror, because gamma rays pass straight through one. It has sixteen towers instead. There a ray turns into two tiny particles that leave a trail behind, like the tracks of a rabbit in the snow.",
   "When two neutron stars collided in 2017, Fermi saw the flash. At almost the same moment, detectors on Earth felt space itself tremble. For the first time people both “heard” and “saw” the same event!",
   "Take the model apart and find the towers and the crystals beneath them."],
  ["Если бы наши глаза видели гамма-лучи, небо выглядело бы совсем иначе. Млечный Путь сиял бы яркой полосой, далёкие галактики мерцали бы, а иногда вспыхивала бы огромная вспышка. Именно таким видит небо «Ферми».",
   "НАСА запустило его 11 июня 2008 года. Облетая Землю, он каждые три часа просматривает всё небо целиком.",
   "У «Ферми» нет зеркала, потому что гамма-лучи пролетают сквозь него. Вместо зеркала у него шестнадцать башен. В них луч превращается в две крошечные частицы, которые оставляют след, как заяц на снегу.",
   "Когда в 2017 году столкнулись две нейтронные звезды, «Ферми» увидел вспышку. Почти в тот же миг детекторы на Земле почувствовали дрожь самого пространства. Впервые люди и «услышали», и «увидели» одно и то же событие!",
   "Разберите модель на части и найдите башни и кристаллы под ними."])),
}
ORDER = ['chandra', 'spitzer', 'tess', 'euclid', 'gaia', 'roman', 'herschel', 'cgro', 'fermi']
HELLO = ("Uzaydaşlar, merhaba! 👋✨<br><br>\n\nBen Albamen.", "Spacemates, hello! 👋✨<br><br>\n\nI am Albaman.", "Космодрузья, здравствуйте! 👋✨<br><br>\n\nЯ Альбамен.")
BYE = ("Vael-khrun — Bilgi ışığı çocukları yıldızlara ulaştırsın.", "Vael-khrun — May the light of knowledge guide children to the stars.", "Vael-khrun — Да свет знаний ведёт детей к звёздам.")
TITLE = "{} – Alba Space"
ATLAS_CART_IMG = re.compile(r"    function getImage\(\) \{.*?\n    \}\n", re.S)


def sub1(pat, rep, s, flags=re.S):
    s, n = re.subn(pat, lambda m: rep, s, count=1, flags=flags)
    assert n == 1, pat
    return s


def make(src, dst, slug, li, atlas):
    names, desc, story = P[slug]
    if atlas:   # the atlas page shows the locked placeholder: no "take the model apart" there
        end = ' '.join(x for x in re.split(r'(?<=[.!?])\s+', story[li][-1]) if not re.search('odel|модел', x))
        story = [story[i][:-1] + ([end] if i == li and end else []) for i in range(3)]
        tail = ("Albamen'in Uzay Atlası'ndaki hikâyesini okuyun.", "Read Albaman's story in the Space Atlas.", "Прочитайте рассказ Альбамена в космическом атласе.")[li]
        desc = [re.split(r'(?<=[.!?])\s+(?=3D modelini|Take its|Разберите)', d)[0] + ' ' + tail for d in desc]
    s = Path(src).read_text(encoding='utf-8')
    s = sub1(r'<title>.*?</title>', f'<title>{TITLE.format(names[li])}</title>', s)
    s = sub1(r'<meta name="description" content=".*?">', f'<meta name="description" content="{html.escape(desc[li], quote=True)}">', s)
    s = sub1(r'<h1 (.*?)>.*?</h1>', re.search(r'<h1 .*?>', s).group(0) + names[li] + '</h1>', s)
    body = '<br><br>\n\n'.join([HELLO[li] + ' ' + story[li][0]] + story[li][1:] + [BYE[li]])
    s = sub1(r'<div class="container">\s*<p>.*?</p>', '<div class="container">\n<p>' + body + '</p>', s)
    s = sub1(r'<body>', f'<body{NOTE_NEW}>', s)
    s = s.replace('data-model-name="kepler"', f'data-model-name="{slug}"').replace('/assets/models/kepler.glb', f'/assets/models/{slug}.glb').replace('"atlas-kepler"', f'"atlas-{slug}"')
    if atlas:
        if 'id="mainViewer"' not in s: s = s.replace('<model-viewer ', '<model-viewer id="mainViewer" ', 1)
        s, n = ATLAS_CART_IMG.subn(f"    function getImage() {{ return '/assets/models-pictures/{slug}.webp'; }}\n", s); assert n == 1
        assert 'src="/assets/models/zaglushka.glb"' in s and f'{slug}.glb' not in s
    assert 'epler' not in s.replace('Kepler', '', 1 if slug == 'tess' else 0) and 'Кеплер' not in (s if slug != 'tess' else ''), (dst, 'template text left')
    p = Path(dst); p.parent.mkdir(parents=True, exist_ok=True); p.write_text(s, encoding='utf-8')


def catalogue(path, li):
    s = Path(path).read_text(encoding='utf-8')
    line = next(l for l in s.split('\n') if 'atlas-kepler/"' in l and 'class="card"' in l)
    old = re.search(r'<h2>(.*?)</h2>', line).group(1)
    out = [line]
    for slug in ORDER:
        s = '\n'.join(l for l in s.split('\n') if f'atlas-{slug}/"' not in l)
        out.append(line.replace('atlas-kepler', f'atlas-{slug}').replace('Atlas Kepler', 'Atlas ' + slug.capitalize())
                   .replace('models-pictures/kepler.webp', f'models-pictures/{slug}.webp').replace('alt="kepler"', f'alt="{slug}"').replace(f'<h2>{old}</h2>', f'<h2>{P[slug][0][li]}</h2>'))
    Path(path).write_text(s.replace(line, '\n'.join(out)), encoding='utf-8')


for slug in ORDER:
    for li, pre in enumerate(('', 'eng/', 'rus/')):
        make(f'{pre}kepler/index.html', f'{pre}{slug}/index.html', slug, li, False)
        make(f'{pre}atlas/atlas-kepler/index.html', f'{pre}atlas/atlas-{slug}/index.html', slug, li, True)
for f, li in (('atlas.html', 0), ('eng/atlas.html', 1), ('rus/atlas.html', 2), ('ar/atlas.html', 3)):
    catalogue(f, li)
print('ok', len(ORDER) * 6, 'pages')
