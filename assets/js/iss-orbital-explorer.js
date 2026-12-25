/* AlbaSpace ISS Orbital Explorer — lazy AR, responsive Three.js scene, optional local GLBs. */
(() => {
'use strict';
const root=document.getElementById('iss-orbital-explorer');
if(!root||root.dataset.initialized==='true')return;
if(!window.THREE){/* the 3D library did not arrive: say so instead of an endless loading screen */
 const failed=document.getElementById('loading-text'),l=(document.documentElement.lang||'tr').slice(0,2);
 const box=document.getElementById('loading-overlay');if(box)box.classList.add('is-error');
 if(failed)failed.textContent={ru:'⚠️ Не удалось загрузить модель. Проверьте соединение.',en:'⚠️ Failed to load model. Please check your connection.',ar:'⚠️ تعذّر تحميل النموذج. يرجى التحقق من الاتصال.'}[l]||'⚠️ Model yüklenemedi. Lütfen internet bağlantınızı kontrol edin.';
 return;
}
root.dataset.initialized='true';
const CONFIG={
 stationModelUrl:new URL('/assets/models/iss.glb?v=20261224-8arrays',location.origin).href,
 moduleBaseUrl:new URL('/assets/models/',location.origin).href,
 interiorBaseUrl:new URL('/assets/models/interior/',location.origin).href,
 autoLoadRemoteStation:true
};
const MODULES=[
{id:'cupola',agency:'ESA',year:'2010',color:'#38bdf8',pos:[.1907,-.0806,-.0027],size:[.07,.045,.07],cam:[.2795,-.2902,-.1657],name:{ru:'Купол (Cupola)',tr:'Cupola Gözlem Kubbesi',en:'Cupola Observatory',ar:'قبة المراقبة Cupola'},desc:{ru:'Семиоконный купол с панорамным видом на Землю и рабочую зону Canadarm2.',tr:'Dünya’yı izlemek ve Canadarm2 robot kolunu yönetmek için kullanılan yedi pencereli gözlem kubbesi.',en:'Seven-window observatory offering panoramic views of Earth and Canadarm2 robotic operations.',ar:'قبة مراقبة بسبع نوافذ توفر إطلالة واسعة على الأرض ومتابعة الذراع الروبوتية Canadarm2.'}},
{id:'zvezda',agency:'Роскосмос',year:'2000',color:'#f97316',pos:[0,.0526,-.692],size:[.16,.16,.36],cam:[.72,.58,-1.25],name:{ru:'Звезда (СМ)',tr:'Zvezda Hizmet Modülü',en:'Zvezda Service Module',ar:'وحدة الخدمة Zvezda'},desc:{ru:'Жилой и командный центр российского сегмента: системы жизнеобеспечения, каюты и двигатели коррекции орбиты.',tr:'Rus bölümünün yaşam ve komuta merkezi: yaşam destek sistemleri, mürettebat kabinleri ve yörünge motorları.',en:'Living quarters, life support systems, and propulsion center of the Russian Orbital Segment.',ar:'مركز المعيشة والتحكم في الجزء الروسي، ويضم أنظمة دعم الحياة ومقصورات الطاقم ومحركات تصحيح المدار.'}},
{id:'zarya',agency:'Роскосмос',year:'1998',color:'#fb923c',pos:[0,.0196,-.3304],size:[.11,.14,.32],cam:[.35,.32,-.63],name:{ru:'Заря (ФГБ)',tr:'Zarya FGB',en:'Zarya FGB',ar:'وحدة Zarya'},desc:{ru:'Первый модуль МКС, запущенный в 1998 году. Обеспечивает хранение грузов, топливные баки и питание.',tr:'Kasım 1998’de fırlatılan ilk ISS modülü. Yakıt depoları, enerji ve kargo depolama alanı sağlar.',en:'The first ISS module, launched in 1998, providing storage, propulsion tanks, and power.',ar:'أول وحدة أُطلقت للمحطة عام 1998، وتوفر التخزين وخزانات الدفع والطاقة.'}},
{id:'unity',agency:'NASA',year:'1998',color:'#60a5fa',pos:[0,0,-.0166],size:[.12,.12,.16],cam:[.22,.19,-.20],name:{ru:'Юнити (Node 1)',tr:'Unity (Node 1)',en:'Unity Node 1',ar:'وحدة الربط Unity 1'},desc:{ru:'Американский узловой модуль с шестью портами, соединяющий российский и американский сегменты.',tr:'Rus ve ABD bölümlerini birbirine bağlayan altı kenetlenme kapılı ilk Amerikan bağlantı modülü.',en:'US connecting node with six berthing ports linking the Russian and US segments.',ar:'عقدة ربط أمريكية تضم ستة منافذ وتصل بين الجزأين الروسي والأمريكي.'}},
{id:'destiny',agency:'NASA',year:'2001',color:'#3b82f6',pos:[-.0117,.0008,.1856],size:[.14,.14,.24],cam:[.27,.25,.43],name:{ru:'Дестини (US Lab)',tr:'Destiny ABD Laboratuvarı',en:'Destiny US Lab',ar:'مختبر Destiny الأمريكي'},desc:{ru:'Главная научная лаборатория США с 24 стойками для экспериментов по биологии, физике и материаловедению.',tr:'Biyoloji, fizik ve malzeme bilimi deneyleri için 24 rafa sahip ana ABD laboratuvarı.',en:'Primary US research laboratory housing 24 racks for biology, physics, and materials science.',ar:'المختبر العلمي الرئيسي للولايات المتحدة، ويضم 24 رفًا لتجارب الأحياء والفيزياء وعلوم المواد.'}},
{id:'harmony',agency:'NASA',year:'2007',color:'#60a5fa',pos:[0,0,.4023],size:[.13,.13,.19],cam:[.24,.21,.62],name:{ru:'Гармония (Node 2)',tr:'Harmony (Node 2)',en:'Harmony Node 2',ar:'وحدة الربط Harmony 2'},desc:{ru:'Узел, объединяющий лаборатории США, Европы (Columbus) и Японии (Kibo).',tr:'ABD, Avrupa (Columbus) ve Japonya (Kibo) laboratuvarlarını birleştiren enerji ve bağlantı merkezi.',en:'Utility hub connecting the US, European, and Japanese laboratories.',ar:'عقدة خدمات وربط تجمع مختبرات الولايات المتحدة وأوروبا واليابان.'}},
{id:'columbus',agency:'ESA',year:'2008',color:'#818cf8',pos:[-.1788,.0115,.4344],size:[.22,.13,.13],cam:[-.34,.29,.72],name:{ru:'Колумбус (ESA)',tr:'Columbus (ESA Laboratuvarı)',en:'Columbus ESA Lab',ar:'مختبر Columbus الأوروبي'},desc:{ru:'Европейская лаборатория для исследований физиологии человека, жидкостей и астробиологии.',tr:'İnsan fizyolojisi, akışkanlar ve astrobiyoloji araştırmaları için Avrupa Uzay Ajansı laboratuvarı.',en:'European Space Agency laboratory for human physiology, fluids, and astrobiology research.',ar:'مختبر وكالة الفضاء الأوروبية لأبحاث فسيولوجيا الإنسان والسوائل وعلم الأحياء الفلكي.'}},
{id:'kibo_lab',agency:'JAXA',year:'2008',color:'#ec4899',pos:[.2097,.0008,.4344],size:[.28,.13,.14],cam:[.40,.31,.75],name:{ru:'Кибо (JEM Lab)',tr:'Kibo (JEM Laboratuvarı)',en:'Kibo JEM Lab',ar:'مختبر Kibo الياباني'},desc:{ru:'Крупнейший герметичный научный модуль с собственным шлюзом и внешней экспериментальной платформой.',tr:'Kendi hava kilidine ve açık uzay deney platformuna sahip, ISS’in en büyük bilim modülü.',en:'Largest pressurized ISS science module, with its own airlock and exposed experiment platform.',ar:'أكبر مختبر مضغوط في المحطة، ويضم قفلًا هوائيًا ومنصة تجارب خارجية.'}},
{id:'kibo_logistics',agency:'JAXA',year:'2008',color:'#f472b6',pos:[.276,.1088,.4302],size:[.12,.10,.12],cam:[.42,.29,.62],name:{ru:'Кибо-Склад',tr:'Kibo Lojistik (ELM-PS)',en:'Kibo Logistics (ELM-PS)',ar:'وحدة Kibo اللوجستية'},desc:{ru:'Складской отсек японского комплекса Кибо для научного оборудования и расходных материалов.',tr:'Kibo kompleksinin üst kısmında yer alan bilimsel ekipman ve malzeme depolama modülü.',en:'Upper stowage compartment atop Kibo for science racks, tools, and experiment supplies.',ar:'حجرة تخزين علوية ضمن مجمع Kibo للمعدات العلمية والأدوات ومستلزمات التجارب.'}},
{id:'tranquility',agency:'NASA / ESA',year:'2010',color:'#22d3ee',pos:[.1572,0,0],size:[.18,.12,.12],cam:[.29,.24,.24],name:{ru:'Транквилити (Node 3)',tr:'Tranquility (Node 3)',en:'Tranquility Node 3',ar:'وحدة Tranquility 3'},desc:{ru:'Модуль систем регенерации воды и кислорода, тренажёров экипажа и перехода к куполу Cupola.',tr:'Su ve oksijen geri dönüşüm sistemleri, spor ekipmanları ve Cupola geçişini barındıran modül.',en:'Houses environmental life support, crew exercise gear, and the nadir port for Cupola.',ar:'تضم أنظمة دعم الحياة وتجهيزات التمارين وممر الوصول إلى قبة Cupola.'}},
{id:'quest',agency:'NASA',year:'2001',color:'#a78bfa',pos:[-.1358,-.0049,-.0036],size:[.14,.14,.13],cam:[-.26,.24,-.25],name:{ru:'Квест (Шлюз)',tr:'Quest Hava Kilidi',en:'Quest Airlock',ar:'القفل الهوائي Quest'},desc:{ru:'Шлюз американского сегмента для подготовки астронавтов к выходам в открытый космос.',tr:'Astronotların uzay yürüyüşlerine hazırlandığı ana hava kilidi modülü.',en:'Primary airlock for spacewalks from the US Orbital Segment.',ar:'القفل الهوائي الرئيسي في الجزء الأمريكي، ويُستخدم للاستعداد للسير في الفضاء.'}},
{id:'leonardo',agency:'NASA / ASI',year:'2011',color:'#34d399',pos:[.1907,0,.1515],size:[.12,.12,.17],cam:[.42,.22,.44],name:{ru:'Леонардо (PMM)',tr:'Leonardo (PMM)',en:'Leonardo PMM',ar:'وحدة Leonardo اللوجستية'},desc:{ru:'Постоянный грузовой модуль — орбитальный склад запчастей, припасов и оборудования.',tr:'Yedek parça, erzak ve ekipmanların saklandığı kalıcı çok amaçlı lojistik deposu.',en:'Permanent Multipurpose Module serving as the station’s orbital storage warehouse.',ar:'وحدة شحن دائمة متعددة الأغراض تُستخدم مخزنًا مداريًا لقطع الغيار والمؤن والمعدات.'}},
{id:'beam',agency:'NASA / Bigelow',year:'2016',color:'#a3e635',pos:[.1907,0,-.125],size:[.10,.10,.13],cam:[.42,.20,-.42],name:{ru:'BEAM (надувной модуль)',tr:'BEAM Şişirilebilir Modül',en:'BEAM Expandable Module',ar:'الوحدة القابلة للتمدد BEAM'},desc:{ru:'Надувной модуль Bigelow, развёрнутый на «Транквилити» в 2016 году для испытания мягких жилых конструкций; сейчас используется как склад.',tr:'2016’da Tranquility üzerinde şişirilen Bigelow modülü; yumuşak yapılı yaşam alanlarını test etti, bugün depo olarak kullanılıyor.',en:'Bigelow Expandable Activity Module, inflated on Tranquility in 2016 to test soft-structure habitats; now used for storage.',ar:'وحدة Bigelow القابلة للنفخ، نُشرت عام 2016 على Tranquility لاختبار المساكن ذات الهياكل المرنة، وتُستخدم اليوم للتخزين.'}},
{id:'bishop',agency:'NASA / Nanoracks',year:'2020',color:'#c084fc',pos:[.286,0,0],size:[.06,.06,.06],cam:[.52,.18,.22],name:{ru:'Бишоп (шлюз)',tr:'Bishop Hava Kilidi',en:'Bishop Airlock',ar:'القفل الهوائي Bishop'},desc:{ru:'Первый коммерческий шлюз (Nanoracks), установленный на «Транквилити» в 2020 году для выпуска малых спутников и полезных нагрузок.',tr:'2020’de Tranquility’ye eklenen ilk ticari hava kilidi (Nanoracks); küçük uyduları ve yükleri uzaya bırakır.',en:'First commercial airlock (Nanoracks), added to Tranquility in 2020 to release small satellites and payloads into open space.',ar:'أول قفل هوائي تجاري (Nanoracks)، أُضيف إلى Tranquility عام 2020 لإطلاق الأقمار الصغيرة والحمولات إلى الفضاء.'}},
{id:'poisk',agency:'Роскосмос',year:'2009',color:'#fbbf24',pos:[.0099,.1006,-.5356],size:[.10,.12,.10],cam:[.20,.26,-.70],name:{ru:'Поиск (МИМ-2)',tr:'Poisk (MRM-2)',en:'Poisk MRM-2',ar:'وحدة Poisk للبحث والالتحام'},desc:{ru:'Малый исследовательский модуль и стыковочный узел для кораблей «Союз» и выходов в открытый космос.',tr:'Soyuz kenetlenmeleri ve uzay yürüyüşleri için kullanılan küçük araştırma modülü.',en:'Mini-Research Module 2 supporting Soyuz dockings, science payloads, and Russian spacewalks.',ar:'وحدة بحث صغيرة وعقدة التحام لمركبات Soyuz ودعم أنشطة السير في الفضاء.'}},
{id:'nauka',agency:'Роскосмос',year:'2021',color:'#f59e0b',pos:[-.0099,-.185,-.5356],size:[.12,.38,.12],cam:[.55,-.55,-1.05],name:{ru:'Наука (МЛМ)',tr:'Nauka Çok Amaçlı Laboratuvar Modülü',en:'Nauka Multipurpose Lab (MLM)',ar:'وحدة المختبر متعدد الأغراض Nauka'},desc:{ru:'Многоцелевой лабораторный модуль, пристыкованный в 2021 году на место «Пирса». Несёт европейский манипулятор ERA, каюту, туалет и системы регенерации кислорода и воды.',tr:'2021’de Pirs’in yerine kenetlenen Rus çok amaçlı laboratuvar modülü. Avrupa Robot Kolu ERA’yı, bir mürettebat kabinini, tuvaleti ve oksijen-su geri kazanım sistemlerini taşır.',en:'Russian multipurpose laboratory docked in 2021 in place of Pirs. Carries the European Robotic Arm (ERA), a crew cabin, a toilet and oxygen and water regeneration systems.',ar:'مختبر روسي متعدد الأغراض التحم عام 2021 مكان وحدة Pirs، ويحمل الذراع الروبوتية الأوروبية ERA ومقصورة للطاقم ومرحاضًا وأنظمة لتجديد الأكسجين والمياه.'}},
{id:'prichal',agency:'Роскосмос',year:'2021',color:'#fde047',pos:[-.0099,-.444,-.5356],size:[.11,.11,.11],cam:[.32,-.64,-.86],name:{ru:'Причал (УМ)',tr:'Prichal Düğüm Modülü',en:'Prichal Node Module',ar:'وحدة الربط Prichal'},desc:{ru:'Сферический узловой модуль с шестью стыковочными узлами, установленный на «Науку» в 2021 году. Принимает корабли «Союз» и «Прогресс».',tr:'2021’de Nauka’ya eklenen, altı kenetlenme kapılı küresel düğüm modülü; Soyuz ve Progress araçlarını karşılar.',en:'Spherical node with six docking ports, added to Nauka in 2021 to receive Soyuz and Progress spacecraft.',ar:'عقدة كروية بستة منافذ التحام أُضيفت إلى Nauka عام 2021 لاستقبال مركبات Soyuz وProgress.'}},
{id:'rassvet',agency:'Роскосмос',year:'2010',color:'#fb923c',pos:[.0058,-.091,-.1874],size:[.11,.17,.12],cam:[.22,-.31,-.36],name:{ru:'Рассвет (МИМ-1)',tr:'Rassvet (MRM-1)',en:'Rassvet MRM-1',ar:'وحدة Rassvet'},desc:{ru:'Стыковочный и исследовательский модуль на нижней части «Зари» для кораблей и экспериментов.',tr:'Zarya’nın alt kısmında yer alan kenetlenme ve biyoteknoloji deney modülü.',en:'Docking and research module attached to Zarya for visiting spacecraft and experiments.',ar:'وحدة التحام وأبحاث متصلة بالجزء السفلي من Zarya لاستقبال المركبات وإجراء التجارب.'}}
];
const TEXT={
ru:{exterior:'Внешний вид станции',inside:'Внутри: ',back:'К станции',enter:'Войти внутрь модуля',badge:'3D интерьер',interiorHint:'Один палец — осмотреться, два пальца — масштаб и сдвиг',prev:'Пред.',next:'След.',ar:'AR в комнате',launch:'Открыть через камеру (AR)',arTitle:'МКС в дополненной реальности',arNote:'Откроется камера: можно сделать фото или видео с МКС, двигать её, менять размер и переключать камеру.',loading:'Загрузка 3D-модели…',interiorLoading:'Открываем интерьер: ',tap:'Нажмите на модуль станции или выберите его внизу',loaded:'Загружена интерактивная 3D-модель станции',fallback:'Для этого модуля не найден файл 3D-интерьера.',hd:'Высокая детализация',lite:'Экономия памяти',pins:'Метки модулей',reset:'Сброс камеры',ready:'Интерактивная модель МКС готова',arLoading:'Загружаем AR-просмотрщик…',arReady:'3D-модель загружена. Нажмите кнопку ниже, чтобы открыть AR.',arUnavailable:'AR не поддерживается этим браузером или устройством.',arFailed:'Не удалось запустить AR. Проверьте поддержку и разрешения браузера.',arMissing:'AR-модель пока не загружена на сервер. Добавьте GLB в папку models/.',close:'Закрыть',storyShow:'Показать текст',storyHide:'Скрыть текст',fullscreen:'На весь экран',exitFullscreen:'Выйти из полного экрана',fullscreenUnavailable:'Полноэкранный режим недоступен'},
tr:{exterior:'İstasyon dış görünümü',inside:'İçeride: ',back:'İstasyona dön',enter:'Modülün içine gir',badge:'3D iç mekân',interiorHint:'Tek parmak: etrafa bak · İki parmak: yakınlaştır ve kaydır',prev:'Önceki',next:'Sonraki',ar:'Odamda AR',launch:'Kamerada AR ile aç',arTitle:'Artırılmış gerçeklikte ISS',arNote:'Kamera açılır: ISS ile fotoğraf veya video çekebilir, modeli taşıyıp boyutunu değiştirebilir ve kamerayı çevirebilirsiniz.',loading:'3D model yükleniyor…',interiorLoading:'İç mekân açılıyor: ',tap:'İstasyondaki bir modüle dokunun veya aşağıdan seçin',loaded:'Etkileşimli ISS 3D modeli yüklendi',fallback:'Bu modül için kullanılabilir bir iç mekân GLB dosyası bulunamadı.',hd:'Yüksek detay',lite:'Bellek tasarrufu',pins:'Modül işaretleri',reset:'Kamerayı sıfırla',ready:'ISS etkileşimli modeli hazır',arLoading:'AR görüntüleyici yükleniyor…',arReady:'3D model yüklendi. AR’ı açmak için aşağıdaki düğmeye basın.',arUnavailable:'Bu tarayıcı veya cihaz AR’ı desteklemiyor.',arFailed:'AR başlatılamadı. Tarayıcı desteğini ve izinleri kontrol edin.',arMissing:'AR modeli henüz sunucuya yüklenmedi. Önce models/ klasörüne GLB ekleyin.',close:'Kapat',storyShow:'Metni göster',storyHide:'Metni gizle',fullscreen:'Tam ekran',exitFullscreen:'Tam ekrandan çık',fullscreenUnavailable:'Tam ekran kullanılamıyor'},
en:{exterior:'Station exterior',inside:'Inside: ',back:'Back to station',enter:'Enter module interior',badge:'3D interior',interiorHint:'One finger: look around · Two fingers: zoom and move',prev:'Prev.',next:'Next',ar:'View in room (AR)',launch:'Open camera AR',arTitle:'ISS in augmented reality',arNote:'The camera opens: take a photo or video with the ISS, move and resize it, and switch cameras.',loading:'Loading 3D model…',interiorLoading:'Opening interior: ',tap:'Tap a station module or choose one below',loaded:'Interactive ISS 3D model loaded',fallback:'No usable 3D interior file was found for this module.',hd:'High detail',lite:'Save memory',pins:'Module markers',reset:'Reset camera',ready:'Interactive ISS model is ready',arLoading:'Loading AR viewer…',arReady:'3D model loaded. Press the button below to launch AR.',arUnavailable:'AR is not supported by this browser or device.',arFailed:'AR could not start. Check browser support and permissions.',arMissing:'The AR model is not on the server yet. Add the GLB file to models/ first.',close:'Close',storyShow:'Show text',storyHide:'Hide text',fullscreen:'Full screen',exitFullscreen:'Exit full screen',fullscreenUnavailable:'Full screen is unavailable'},
ar:{exterior:'المظهر الخارجي للمحطة',inside:'من الداخل: ',back:'العودة إلى المحطة',enter:'الدخول إلى الوحدة',badge:'تصميم داخلي ثلاثي الأبعاد',interiorHint:'اسحب بإصبعك أو بالفأرة لاستكشاف الوحدة',prev:'السابق',next:'التالي',ar:'عرض داخل الغرفة (AR)',launch:'فتح كاميرا الواقع المعزز',arTitle:'محطة الفضاء بالواقع المعزز',arNote:'تُفتح الكاميرا: التقط صورة أو فيديو مع المحطة، وحرّكها وغيّر حجمها وبدّل الكاميرا.',loading:'جارٍ تحميل النموذج ثلاثي الأبعاد…',interiorLoading:'جارٍ فتح التصميم الداخلي: ',tap:'اضغط على إحدى وحدات المحطة أو اخترها من الأسفل',loaded:'تم تحميل نموذج المحطة التفاعلي',fallback:'لا يتوفر ملف تصميم داخلي ثلاثي الأبعاد لهذه الوحدة.',hd:'تفاصيل عالية',lite:'توفير الذاكرة',pins:'علامات الوحدات',reset:'إعادة ضبط الكاميرا',ready:'نموذج المحطة التفاعلي جاهز',arLoading:'جارٍ تحميل عارض الواقع المعزز…',arReady:'تم تحميل النموذج. اضغط الزر أدناه لبدء AR.',arUnavailable:'هذا المتصفح أو الجهاز لا يدعم الواقع المعزز.',arFailed:'تعذر تشغيل الواقع المعزز. تحقق من دعم المتصفح والأذونات.',arMissing:'لم يُرفع نموذج AR إلى الخادم بعد. أضف ملف GLB إلى مجلد models/ أولاً.',close:'إغلاق',storyShow:'عرض النص',storyHide:'إخفاء النص',fullscreen:'ملء الشاشة',exitFullscreen:'الخروج من ملء الشاشة',fullscreenUnavailable:'ملء الشاشة غير متاح'}
};
const detectLang=()=>{const l=(document.documentElement.lang||'').slice(0,2).toLowerCase();return TEXT[l]?l:(location.pathname.startsWith('/eng/')?'en':location.pathname.startsWith('/rus/')?'ru':location.pathname.startsWith('/ar/')?'ar':'tr');};
const state={lang:detectLang(),mode:'exterior',showPins:true,modulesOpen:false,selectedId:null,hoveredId:null,arReady:null};
const $=id=>document.getElementById(id),t=()=>TEXT[state.lang];
const viewport=$('iss-orbital-canvas'),pinsLayer=$('iss-orbital-pins'),moduleStrip=$('module-strip'),sheet=$('module-sheet'),zoomSlider=$('zoom-slider');
const loading=$('loading-overlay'),loadingText=$('loading-text'),loadingBar=$('loading-bar'),toast=$('toast');
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),projected=new THREE.Vector3();
const moduleMeshes=new Map(),clickableMeshes=[],pinElements=new Map(),originalEmissive=new WeakMap();
let scene,camera,renderer,controls,exteriorGroup,interiorGroup,flyAnim=null,toastTimer=null,requestSeq=0,dracoLoader=null,interiorCatalogPromise=null,interiorCameraHome=null;
let stationCenter=new THREE.Vector3(0,0,0),stationRadius=1.45;

function module(id){return MODULES.find(m=>m.id===id)||null;}
function showToast(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),3300);}
const stationLoadingText=loadingText.textContent;let loadingTimer=null;
function showLoading(message,pct=0){clearTimeout(loadingTimer);loadingText.textContent=message||stationLoadingText;loadingBar.style.width=pct+'%';loading.classList.remove('fade-out');loading.setAttribute('aria-busy','true');loading.hidden=false;}
function progress(pct){loadingBar.style.width=Math.max(4,Math.min(100,pct))+'%';}
function hideLoading(){loadingBar.style.width='100%';loading.setAttribute('aria-busy','false');loading.classList.add('fade-out');clearTimeout(loadingTimer);loadingTimer=setTimeout(()=>{loading.hidden=true;},480);}
/* the homepage keeps its floating picture until the station is really drawn */
function announceReady(){if(window.parent===window)return;requestAnimationFrame(()=>requestAnimationFrame(()=>{try{window.parent.postMessage('alba-iss-ready',location.origin);}catch(_){}}));}
async function fileExists(url){
 try{const head=await fetch(url,{method:'HEAD',cache:'no-store'});if(head.ok)return true;}catch(_){}
 try{
  const response=await fetch(url,{method:'GET',headers:{Range:'bytes=0-0'},cache:'no-store'});
  const ok=response.ok;
  if(response.body){try{await response.body.cancel();}catch(_){}}
  return ok;
 }catch(_){return false;}
}
function clearGroup(group){while(group.children.length){const child=group.children[0];group.remove(child);child.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}}
function moduleIdFrom(obj){let o=obj;while(o){const id=o.userData&&o.userData.moduleId;if(id)return String(id).toLowerCase();o=o.parent;}return null;}
function registerMesh(mesh,id){if(!module(id))return;mesh.userData.moduleId=id;if(!moduleMeshes.has(id))moduleMeshes.set(id,[]);moduleMeshes.get(id).push(mesh);clickableMeshes.push(mesh);const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mats.forEach(m=>{if(m&&m.emissive&&!originalEmissive.has(m))originalEmissive.set(m,m.emissive.clone());});}
function highlight(){moduleMeshes.forEach((meshes,id)=>meshes.forEach(mesh=>{const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mats.forEach(m=>{if(!m||!m.emissive)return;const base=originalEmissive.get(m)||new THREE.Color(0);if(id===state.selectedId){m.emissive.setHex(0x0ea5e9);m.emissiveIntensity=.62;}else if(id===state.hoveredId){m.emissive.setHex(0x60a5fa);m.emissiveIntensity=.32;}else{m.emissive.copy(base);m.emissiveIntensity=0;}});}));}
function buildProceduralStation(){
 clearGroup(exteriorGroup);moduleMeshes.clear();clickableMeshes.length=0;
 const metal=new THREE.MeshStandardMaterial({color:0xcbd5e1,metalness:.55,roughness:.38});
 const trussMat=new THREE.MeshStandardMaterial({color:0x475569,metalness:.72,roughness:.43});
 const solar=new THREE.MeshStandardMaterial({color:0xb45309,emissive:0x451a03,emissiveIntensity:.32,metalness:.72,roughness:.3});
 const truss=new THREE.Mesh(new THREE.BoxGeometry(2.75,.055,.065),trussMat);truss.position.set(0,.05,.14);exteriorGroup.add(truss);
 [-1.26,-.96,.96,1.26].forEach(x=>[-.46,.46].forEach(y=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.18,.74,.008),solar);p.position.set(x,.05+y,.14);p.rotation.x=.22;exteriorGroup.add(p);}));
 [-.42,.42].forEach(x=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.11,.008,.36),metal);r.position.set(x,.06,-.06);exteriorGroup.add(r);});
 MODULES.forEach(m=>{
  const mat=new THREE.MeshStandardMaterial({color:0xe2e8f0,metalness:.54,roughness:.34,emissive:0,emissiveIntensity:0});
  if(m.id==='cupola'){const g=new THREE.Group(),d=new THREE.Mesh(new THREE.CylinderGeometry(.026,.038,.032,7),mat),w=new THREE.Mesh(new THREE.CylinderGeometry(.022,.032,.02,7),new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x0284c7,emissiveIntensity:.5,metalness:.9,roughness:.1}));w.position.y=-.012;g.add(d,w);g.position.set(...m.pos);exteriorGroup.add(g);registerMesh(d,m.id);registerMesh(w,m.id);return;}
  const [sx,sy,sz]=m.size,max=Math.max(sx,sy,sz),rad=Math.min(sx,sy,sz)*.47;
  const geo=new THREE.CylinderGeometry(rad,rad,max*.94,20);if(sz===max)geo.rotateX(Math.PI/2);else if(sx===max)geo.rotateZ(Math.PI/2);
  const mesh=new THREE.Mesh(geo,mat);mesh.position.set(...m.pos);
  const rg=new THREE.TorusGeometry(Math.max(.018,rad*.98),.0035,8,24);if(sx===max)rg.rotateY(Math.PI/2);else if(sy===max)rg.rotateX(Math.PI/2);
  const ring=new THREE.Mesh(rg,new THREE.MeshStandardMaterial({color:new THREE.Color(m.color),emissive:new THREE.Color(m.color),emissiveIntensity:.22,metalness:.5,roughness:.3}));mesh.add(ring);exteriorGroup.add(mesh);registerMesh(mesh,m.id);registerMesh(ring,m.id);
 });
}
function createGLTFLoader(){
 if(!THREE.GLTFLoader)return null;
 const loader=new THREE.GLTFLoader();
 if(THREE.DRACOLoader){
  if(!dracoLoader){
   dracoLoader=new THREE.DRACOLoader();
   dracoLoader.setDecoderPath('/assets/vendor/three/draco/');
   if(typeof dracoLoader.setWorkerLimit==='function')dracoLoader.setWorkerLimit(2);
  }
  loader.setDRACOLoader(dracoLoader);
 }
 return loader;
}
function loadGLTF(url,onProgress){
 return new Promise((resolve,reject)=>{
  const loader=createGLTFLoader();
  if(!loader){reject(new Error('THREE.GLTFLoader is unavailable'));return;}
  loader.load(url,resolve,xhr=>{if(onProgress&&xhr.total>0)onProgress(Math.min(95,Math.round(xhr.loaded/xhr.total*100)));},reject);
 });
}
function disposeObject(object){
 if(!object)return;
 object.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
}
/* strong phones and computers with good internet get the station in maximum detail (assets/models/hd/iss.glb), the others the usual one */
let noHd=false;
async function stationHd(){
 if(noHd)return null;
 try{
  const d=await import('/assets/js/alba-device.js?v=20261225g');if(!d.hdAllowed())return null;
  const list=await fetch('/assets/models/hd/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{});
  return list.iss?{url:'/assets/models/hd/iss.glb?v='+list.iss.v,d}:null;
 }catch(_){return null;}
}
function studioLight(){                                          // bright panels around the station, so that metal has something to reflect
 if(scene.environment)return;
 const s=new THREE.Scene(),panel=(c,k,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
 s.background=new THREE.Color(0x141c2b);panel(0xffffff,5,9,6,8,8,5);panel(0xbfd8ff,2.2,12,5,-9,3,-6);panel(0x3f78c8,1.6,16,16,0,-10,0);panel(0xffffff,2.4,3,10,-3,4,10);panel(0xffe9cf,1.6,5,5,10,-1,-7);
 const g=new THREE.PMREMGenerator(renderer);scene.environment=g.fromScene(s,.03).texture;g.dispose();
}
function watchHd(hd,done,url){                                  // too slow for this device: the usual station takes its place without a word
 let n=0,slow=0,last=0;const seq=requestSeq,t0=performance.now();
 const look=now=>{if(seq!==requestSeq)return done();if(last&&!document.hidden&&onScreen){n++;if(now-last>70)slow++;}last=now;if(n<60&&now-t0<12000)return requestAnimationFrame(look);done();if(hd.d.forced===null&&n>12&&slow/n>.5){hd.d.hdFailed();noHd=true;loadStation(url);}};
 setTimeout(()=>requestAnimationFrame(look),900);
}
function loadStation(url){
 const seq=++requestSeq;showLoading('',2);
 stationHd().then(hd=>{if(seq===requestSeq)openStation(url,seq,hd);});
}
function openStation(url,seq,hd){
 const done=hd?hd.d.hdGuard():null;
 loadGLTF(hd?hd.url:url,p=>{if(seq===requestSeq)progress(p);}).then(gltf=>{
  if(hd)studioLight();
  if(seq!==requestSeq){disposeObject(gltf.scene);return;}
  clearGroup(exteriorGroup);moduleMeshes.clear();clickableMeshes.length=0;
  const modelRoot=gltf.scene;modelRoot.traverse(o=>{if(!o.isMesh)return;if(o.material)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();const id=moduleIdFrom(o);if(id)registerMesh(o,id);});
  MODULES.forEach(m=>{if(moduleMeshes.has(m.id))return;const [sx,sy,sz]=m.size;const hit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(sx*1.8,.12),Math.max(sy*1.8,.12),Math.max(sz*1.8,.12)),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.set(...m.pos);registerMesh(hit,m.id);modelRoot.add(hit);});
  exteriorGroup.add(modelRoot);hideLoading();frameStation(modelRoot);showToast(t().loaded);announceReady();if(hd)watchHd(hd,done,url);
 }).catch(error=>{
  if(hd){done();noHd=true;if(seq===requestSeq)loadStation(url);return;}
  if(seq!==requestSeq)return;console.warn('[ISS] Station GLB failed; using procedural station.',error);buildProceduralStation();hideLoading();
 });
}
const INTERIOR_ID_ALIASES={kibo_lab:'kibo',kibo_logistics:'kibo_elm'};
async function getInteriorCatalog(){
 if(!interiorCatalogPromise){
  const fetchCatalog=url=>fetch(url,{cache:'no-store'}).then(response=>{if(!response.ok)throw new Error('Interior catalogue HTTP '+response.status);return response.json();});
  interiorCatalogPromise=fetchCatalog('/assets/models/interior/catalog-stage3.json?v=20261214-stage3')
   .catch(()=>fetchCatalog('/assets/models/interior/catalog-stage2.json?v=20261202-three-interior-fix'))
   .then(data=>{if(!Array.isArray(data))throw new Error('Interior catalogue is invalid');return new Map(data.map(item=>[String(item.id).toLowerCase(),item]));})
   .catch(error=>{interiorCatalogPromise=null;throw error;});
 }
 return interiorCatalogPromise;
}
function vectorFromMetricString(value){
 if(typeof value!=='string')return null;
 const values=value.trim().split(/\s+/).map(part=>parseFloat(part));
 return values.length===3&&values.every(Number.isFinite)?new THREE.Vector3(values[0],values[1],values[2]):null;
}
function fitInterior(modelRoot,entry,mod){
 const box=new THREE.Box3().setFromObject(modelRoot);
 const center=box.getCenter(new THREE.Vector3());
 const size=box.getSize(new THREE.Vector3());
 modelRoot.position.sub(center);
 interiorGroup.add(modelRoot);

 // Make one-sided room panels visible from the inside as well as the outside.
 modelRoot.traverse(obj=>{
  if(!obj.isMesh||!obj.material)return;
  const materials=Array.isArray(obj.material)?obj.material:[obj.material];
  materials.forEach(material=>{
   material.side=THREE.DoubleSide;
   material.needsUpdate=true;
  });
 });

 // Close gaps around doors and panels with a dark inner hull.
 // The GLB has already been shifted by -center, so this hull is centered at
 // the new local origin (not at the original bounding-box center).
 if(!mod||mod.id!=='cupola'){
  const hullSize=new THREE.Vector3(
   Math.max(size.x*1.03,.02),
   Math.max(size.y*1.03,.02),
   Math.max(size.z*1.03,.02)
  );
  const hullGeometry=new THREE.BoxGeometry(hullSize.x,hullSize.y,hullSize.z);
  const hullMaterial=new THREE.MeshStandardMaterial({
   color:0x0f172a,
   roughness:.9,
   metalness:.2,
   side:THREE.BackSide
  });
  const hull=new THREE.Mesh(hullGeometry,hullMaterial);
  hull.name='AlbaSpaceInteriorLightSeal';
  hull.position.set(0,0,0);
  hull.renderOrder=-1;
  interiorGroup.add(hull);
 }
 exteriorGroup.visible=false;interiorGroup.visible=true;
 const savedTarget=vectorFromMetricString(entry&&entry.cameraTarget);
 const target=savedTarget?savedTarget.sub(center):new THREE.Vector3(0,0,0);
 const orbit=String(entry&&entry.cameraOrbit||'0deg 90deg 0.08m').trim().split(/\s+/);
 const theta=(parseFloat(orbit[0])||0)*Math.PI/180;
 const phi=Math.max(0,Math.min(180,parseFloat(orbit[1])||90))*Math.PI/180;
 const modelRadius=parseFloat(orbit[2])||Math.max(.04,Math.min(.14,Math.max(size.x,size.y,size.z)*.025));
 const radius=Math.max(.012,Math.min(.16,modelRadius));
 const offset=new THREE.Vector3(Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta)).multiplyScalar(radius);
 camera.near=.001;camera.far=120;camera.updateProjectionMatrix();
 camera.position.copy(target).add(offset);
 controls.target.copy(target);
 controls.minDistance=.005;controls.maxDistance=.5;
 controls.syncFromCamera();controls.update();camera.lookAt(target);
 interiorCameraHome={position:camera.position.clone(),target:target.clone()};
 startInside(size);
}
/* Zoom inside a module: "closer" first moves the visitor through the room up to the wall in front, then narrows the lens
   so labels and screws can be read; "further" undoes this, walks backwards and at the back wall widens the lens. */
const LENS={min:17,base:44,max:82},STEP=1.7,interiorRay=new THREE.Raycaster();
let interiorMeshes=[],interiorFree={at:0,front:0,back:0,key:''};
function setLens(v){camera.fov=Math.max(LENS.min,Math.min(LENS.max,v));camera.updateProjectionMatrix();}
function startInside(size){interiorMeshes=[];interiorGroup.traverse(o=>{if(o.isMesh&&o.name!=='AlbaSpaceInteriorLightSeal')interiorMeshes.push(o);});
 const half=size.clone().multiplyScalar(.5).subScalar(.22);half.x=Math.max(half.x,.05);half.y=Math.max(half.y,.05);half.z=Math.max(half.z,.05);
 controls.inside={box:new THREE.Box3(half.clone().negate(),half)};controls.inside.box.expandByPoint(controls.target);controls.pending=0;interiorFree.key='';setLens(LENS.base);}
function endInside(){controls.inside=null;controls.pending=0;interiorMeshes=[];if(camera.fov!==LENS.base)setLens(LENS.base);}
function freeWay(dir,sign){const d=dir.clone().multiplyScalar(sign),p=controls.target,b=controls.inside.box;let far=Infinity;
 ['x','y','z'].forEach(k=>{if(Math.abs(d[k])>1e-5)far=Math.min(far,((d[k]>0?b.max[k]:b.min[k])-p[k])/d[k]);});far=Math.max(0,far);
 interiorRay.set(p,d);interiorRay.near=.02;interiorRay.far=far+.4;const hit=interiorRay.intersectObjects(interiorMeshes,false)[0];return Math.max(0,Math.min(far,hit?hit.distance-.42:far));}
function interiorSpace(){const dir=camera.getWorldDirection(new THREE.Vector3()),p=controls.target,key=[p.x,p.y,p.z,dir.x,dir.y,dir.z].map(v=>v.toFixed(2)).join(),now=performance.now();
 if(key!==interiorFree.key&&now-interiorFree.at>90){interiorFree={at:now,key,front:freeWay(dir,1),back:freeWay(dir,-1)};}interiorFree.dir=dir;return interiorFree;}
function interiorDolly(a){if(!controls.inside)return;const f=interiorSpace(),sign=a>0?1:-1;let rest=Math.abs(a);const lens=to=>{const need=Math.abs(Math.log(camera.fov/to)),use=Math.min(rest,need);if(use>0){setLens(camera.fov*Math.exp(-sign*use));rest-=use;}};
 if((sign>0&&camera.fov>LENS.base)||(sign<0&&camera.fov<LENS.base))lens(LENS.base);
 const room=sign>0?f.front:f.back,move=Math.min(rest*STEP,room);if(move>0){controls.target.addScaledVector(f.dir,sign*move);f.front-=sign*move;f.back+=sign*move;rest-=move/STEP;}
 if(rest>1e-4&&room-move<.01)lens(sign>0?LENS.min:LENS.max);}
function interiorZoomSpan(){const f=interiorSpace(),wide=Math.log(LENS.max/LENS.base),tele=Math.log(LENS.base/LENS.min),walk=(f.front+f.back)/STEP,total=wide+walk+tele,now=wide-Math.max(0,Math.log(camera.fov/LENS.base))+f.back/STEP+Math.max(0,Math.log(LENS.base/camera.fov));return {total,q:total>0?now/total:.5};}
async function enterInterior(mod){
 if(!mod)return;
 const seq=++requestSeq;
 state.mode='interior';state.selectedId=mod.id;flyAnim=null;interiorCameraHome=null;endInside();
 updateUI();showLoading(t().interiorLoading+mod.name[state.lang],12);clearGroup(interiorGroup);
 try{
  const catalog=await getInteriorCatalog();
  if(seq!==requestSeq)return;
  const key=INTERIOR_ID_ALIASES[mod.id]||mod.id;
  const entry=catalog.get(key);
  if(!entry)throw new Error('No interior GLB is registered for module '+mod.id);
  const candidates=[entry.detailed,entry.glb].filter((value,index,array)=>typeof value==='string'&&array.indexOf(value)===index);
  let loaded=null,lastError=null;
  for(const path of candidates){
   const url=new URL(path,location.origin).href;
   try{
    loaded=await loadGLTF(url,p=>{if(seq===requestSeq)progress(p);});
    if(loaded)break;
   }catch(error){lastError=error;console.warn('[ISS] Could not load interior model:',url,error);}
   if(seq!==requestSeq)return;
  }
  if(seq!==requestSeq){if(loaded)disposeObject(loaded.scene);return;}
  if(!loaded)throw lastError||new Error('No usable GLB was found for '+mod.id);
  fitInterior(loaded.scene,entry,mod);hideLoading();
 }catch(error){
  if(seq!==requestSeq)return;
  console.error('[ISS] Interior load failed:',mod.id,error);
  clearGroup(interiorGroup);interiorGroup.visible=false;exteriorGroup.visible=true;
  state.mode='exterior';endInside();controls.minDistance=.16;controls.maxDistance=6;interiorCameraHome=null;
  updateUI();hideLoading();
  const selected=module(state.selectedId);if(selected)flyTo(selected);
  showToast(t().fallback);
 }
}
function animateCamera(position,target,duration=750){flyAnim={from:camera.position.clone(),to:position.clone(),fromTarget:controls.target.clone(),toTarget:target.clone(),start:performance.now(),duration};}
function frameStation(object){
 const bounds=new THREE.Box3().setFromObject(object),sphere=bounds.getBoundingSphere(new THREE.Sphere());
 if(!Number.isFinite(sphere.radius)||sphere.radius<=0)return;
 stationCenter.copy(sphere.center);stationRadius=Math.max(sphere.radius,.01);
 const direction=new THREE.Vector3(1,.58,1).normalize();
 const distance=stationRadius/Math.sin(THREE.MathUtils.degToRad(camera.fov*.5))*1.18;
 camera.near=Math.max(stationRadius/10000,.00001);camera.far=Math.max(120,distance+stationRadius*12);camera.updateProjectionMatrix();
 controls.target.copy(stationCenter);camera.position.copy(stationCenter).addScaledVector(direction,distance);
 controls.minDistance=Math.max(stationRadius*.035,.0005);controls.maxDistance=Math.max(stationRadius*30,6);controls.syncFromCamera();camera.lookAt(stationCenter);
}
function resetCamera(animate=true){state.selectedId=null;highlight();updateSheet();updateStrip();updatePinSelection();const direction=new THREE.Vector3(1,.58,1).normalize();const distance=stationRadius/Math.sin(THREE.MathUtils.degToRad(camera.fov*.5))*1.18;const p=stationCenter.clone().addScaledVector(direction,distance),target=stationCenter.clone();if(animate)animateCamera(p,target);else{camera.position.copy(p);controls.target.copy(target);controls.syncFromCamera();camera.lookAt(target);}}
function flyTo(mod){animateCamera(new THREE.Vector3(...mod.cam),new THREE.Vector3(...mod.pos),800);}
function selectModule(id){const mod=module(id);if(!mod)return;state.selectedId=id;state.modulesOpen=false;highlight();updateUI();if(state.mode==='exterior')flyTo(mod);}
function buildPins(){pinsLayer.replaceChildren();pinElements.clear();MODULES.forEach(m=>{const el=document.createElement('button');el.type='button';el.className='iss-orbital-pin';el.dataset.id=m.id;const dot=document.createElement('span');dot.className='iss-orbital-pin-dot';const label=document.createElement('span');label.className='iss-orbital-pin-label';el.append(dot,label);el.addEventListener('click',e=>{e.stopPropagation();selectModule(m.id);});pinsLayer.append(el);pinElements.set(m.id,el);});refreshPinLabels();}
function refreshPinLabels(){MODULES.forEach(m=>{const el=pinElements.get(m.id);if(el)el.querySelector('.iss-orbital-pin-label').textContent=m.name[state.lang].split(' (')[0];});}
function updatePinSelection(){pinElements.forEach((el,id)=>el.classList.toggle('selected',id===state.selectedId));}
function updatePins(){const show=state.mode==='exterior'&&state.showPins;pinsLayer.style.display=show?'block':'none';if(!show)return;const rect=viewport.getBoundingClientRect();MODULES.forEach(m=>{const el=pinElements.get(m.id);if(!el)return;projected.set(...m.pos).project(camera);if(projected.z>1||projected.z< -1){el.style.opacity='0';el.style.pointerEvents='none';return;}const x=(projected.x*.5+.5)*rect.width,y=(-projected.y*.5+.5)*rect.height;el.style.left=x+'px';el.style.top=y+'px';const inside=x>20&&x<rect.width-42&&y>65&&y<rect.height-100;el.style.opacity=inside?'1':'0';el.style.pointerEvents=inside?'auto':'none';});}
function buildStrip(){moduleStrip.replaceChildren();MODULES.forEach(m=>{const b=document.createElement('button');b.type='button';b.className='iss-orbital-btn';b.dataset.id=m.id;const dot=document.createElement('span');dot.style.cssText='width:7px;height:7px;border-radius:50%;flex:0 0 7px;background:'+m.color;const label=document.createElement('span');label.className='strip-label';b.append(dot,label);b.addEventListener('click',()=>state.mode==='interior'?enterInterior(m):selectModule(m.id));moduleStrip.append(b);});refreshStrip();}
function refreshStrip(){moduleStrip.querySelectorAll('button').forEach(b=>{const m=module(b.dataset.id);if(m)b.querySelector('.strip-label').textContent=m.name[state.lang].split(' (')[0];});}
function updateStrip(){moduleStrip.querySelectorAll('button').forEach(b=>{const active=b.dataset.id===state.selectedId;b.classList.toggle('is-selected',active);if(active){const left=(b.offsetLeft-moduleStrip.offsetLeft)-(moduleStrip.clientWidth-b.offsetWidth)/2;moduleStrip.scrollTo({left:Math.max(0,left),behavior:'smooth'});}});}
function sheetEvent(m,hidden){try{window.dispatchEvent(new CustomEvent('iss:sheet',{detail:{id:m?m.id:null,lang:state.lang,hidden:!!hidden}}));}catch(_){}}
function updateSheet(){const m=module(state.selectedId);if(!m||state.mode==='interior'){sheet.classList.add('sheet-hidden');sheetEvent(m,true);return;}$('sheet-agency').textContent=m.agency;$('sheet-year').textContent=m.year;$('sheet-title').textContent=m.name[state.lang];$('sheet-desc').textContent=m.desc[state.lang];sheet.classList.remove('sheet-hidden');sheetEvent(m,false);}
function updateUI(){const m=module(state.selectedId),inside=state.mode==='interior';root.classList.toggle('is-interior',inside);$('module-window').hidden=!state.modulesOpen;const hudModeLabel=$('hud-mode-label');if(hudModeLabel)hudModeLabel.textContent=inside&&m?t().inside+m.name[state.lang]:t().exterior;$('btn-back-station').hidden=!inside;$('interior-bar').hidden=!inside;$('txt-back-station').textContent=t().back;$('txt-enter-interior').textContent=t().enter;$('sheet-interior-badge').textContent=t().badge;$('txt-prev').textContent=t().prev;$('txt-next').textContent=t().next;$('txt-ar-btn').textContent=t().ar;$('btn-pins').title=t().pins;$('btn-reset').title=t().reset;$('btn-fullscreen').title=document.fullscreenElement===root?t().exitFullscreen:t().fullscreen;root.dir=state.lang==='ar'?'rtl':'ltr';refreshPinLabels();refreshStrip();updateSheet();updateStrip();updatePinSelection();}
function setLanguage(lang){if(!TEXT[lang]||lang===state.lang)return;state.lang=lang;updateUI();}
window.addEventListener('alba:languagechange',e=>{const l=e.detail&&(e.detail.lang||e.detail.language);if(l)setLanguage(String(l).slice(0,2).toLowerCase());});
const langObserver=new MutationObserver(()=>{const l=detectLang();if(l!==state.lang)setLanguage(l);});langObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
class SmoothOrbitController{
 constructor(cam,dom){this.camera=cam;this.dom=dom;this.target=new THREE.Vector3();this.spherical=new THREE.Spherical();this.targetSpherical=new THREE.Spherical();this.minDistance=.16;this.maxDistance=6;this.damping=.085;this.pointers=new Map();this.prevPinchDist=null;this.lastPos=null;this.syncFromCamera();this.bind();}
 syncFromCamera(){const offset=this.camera.position.clone().sub(this.target);this.spherical.setFromVector3(offset);this.targetSpherical.copy(this.spherical);}
 bind(){
  this.dom.addEventListener('pointerdown',e=>{this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{this.dom.setPointerCapture(e.pointerId);}catch(_){}this.panMode=e.pointerType==='mouse'&&(e.button===2||e.shiftKey);if(this.pointers.size===1)this.lastPos={x:e.clientX,y:e.clientY};else if(this.pointers.size===2){const p=Array.from(this.pointers.values());this.prevPinchDist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);this.prevMid={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};}});this.dom.addEventListener('contextmenu',e=>e.preventDefault());
  this.dom.addEventListener('pointermove',e=>{if(!this.pointers.has(e.pointerId))return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size===1&&this.lastPos){const dx=e.clientX-this.lastPos.x,dy=e.clientY-this.lastPos.y;this.lastPos={x:e.clientX,y:e.clientY};if(this.panMode){this.pan(dx,dy);return;}this.targetSpherical.theta-=dx*.0062;this.targetSpherical.phi=Math.max(.14,Math.min(Math.PI-.14,this.targetSpherical.phi-dy*.0062));}else if(this.pointers.size===2){const p=Array.from(this.pointers.values()),d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(this.prevPinchDist&&this.inside)this.dolly(Math.log(Math.max(d,1)/Math.max(this.prevPinchDist,1))*1.35);else if(this.prevPinchDist){const scale=this.prevPinchDist/Math.max(d,1);this.targetSpherical.radius=Math.max(this.minDistance,Math.min(this.maxDistance,this.targetSpherical.radius*scale));}this.prevPinchDist=d;const mid={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};if(this.prevMid)this.pan(mid.x-this.prevMid.x,mid.y-this.prevMid.y);this.prevMid=mid;}});
  const up=e=>{this.pointers.delete(e.pointerId);if(this.pointers.size<2){this.prevPinchDist=null;this.prevMid=null;}if(!this.pointers.size)this.panMode=false;if(this.pointers.size===1){const p=Array.from(this.pointers.values())[0];this.lastPos={x:p.x,y:p.y};}else this.lastPos=null;};
  this.dom.addEventListener('pointerup',up);this.dom.addEventListener('pointercancel',up);
  this.dom.addEventListener('wheel',e=>{e.preventDefault();if(this.inside){this.dolly(Math.max(-.5,Math.min(.5,-e.deltaY*(e.deltaMode?16:1)*(e.ctrlKey?.012:.0024))));return;}const factor=e.deltaY>0?1.09:.92;this.targetSpherical.radius=Math.max(this.minDistance,Math.min(this.maxDistance,this.targetSpherical.radius*factor));},{passive:false});
 }
 pan(dx,dy){/* two-finger drag, right-drag or Shift-drag moves the view left/right/up/down (station and module interiors) */const h=Math.max(this.dom.clientHeight,1),k=2*(this.inside?1.6:this.spherical.radius)*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))/h;this.camera.updateMatrixWorld();const right=new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld,1);this.target.addScaledVector(right,-dx*k).addScaledVector(up,dy*k);if(this.inside)this.inside.box.clampPoint(this.target,this.target);}
 dolly(a){this.pending=Math.max(-3,Math.min(3,(this.pending||0)+a));}
 update(){if(this.inside&&Math.abs(this.pending||0)>.0005){const a=this.pending*.17;this.pending-=a;interiorDolly(a);}this.spherical.theta+=(this.targetSpherical.theta-this.spherical.theta)*this.damping;this.spherical.phi+=(this.targetSpherical.phi-this.spherical.phi)*this.damping;this.spherical.radius+=(this.targetSpherical.radius-this.spherical.radius)*this.damping;const offset=new THREE.Vector3().setFromSpherical(this.spherical);this.camera.position.copy(this.target).add(offset);this.camera.lookAt(this.target);}
}
function initScene(){
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(44,1,.01,120);camera.position.set(1.65,.92,1.85);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x000000,0);renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;viewport.append(renderer.domElement);
 scene.add(new THREE.AmbientLight(0x94a3b8,.72));const sun=new THREE.DirectionalLight(0xfff7ed,2.2);sun.position.set(5,4,3);scene.add(sun);const bounce=new THREE.DirectionalLight(0x38bdf8,1.15);bounce.position.set(-2,-6,1);scene.add(bounce);const rim=new THREE.DirectionalLight(0x818cf8,.75);rim.position.set(-4,3,-5);scene.add(rim);
 const background=new THREE.Group();scene.add(background);const positions=new Float32Array(2700);for(let i=0;i<900;i++){const r=18+Math.random()*28,a=Math.random()*Math.PI*2,p=Math.acos(2*Math.random()-1);positions[i*3]=r*Math.sin(p)*Math.cos(a);positions[i*3+1]=r*Math.cos(p);positions[i*3+2]=r*Math.sin(p)*Math.sin(a);}const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));background.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xe2e8f0,size:.075,transparent:true,opacity:.85})));
 const earthPosition=new THREE.Vector3(0,-15.85,-1.8);
 const earthFallback=new THREE.Mesh(new THREE.SphereGeometry(14,64,48),new THREE.MeshPhongMaterial({color:0x17436c,emissive:0x061426,specular:0x4b8fc4,shininess:22}));
 earthFallback.position.copy(earthPosition);background.add(earthFallback);
 const halo=new THREE.Mesh(new THREE.SphereGeometry(14.22,64,48),new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.18,side:THREE.BackSide}));halo.position.copy(earthPosition);background.add(halo);
 if(THREE.GLTFLoader){createGLTFLoader().load('/assets/models/earth.glb',gltf=>{
  const planet=gltf.scene;const bounds=new THREE.Box3().setFromObject(planet);const center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3());const maxDim=Math.max(size.x,size.y,size.z);
  if(maxDim>0){planet.position.sub(center);planet.scale.setScalar(28/maxDim);planet.position.copy(earthPosition);planet.traverse(o=>{if(o.isMesh&&o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map)m.map.encoding=THREE.sRGBEncoding;if(m.emissiveMap)m.emissiveMap.encoding=THREE.sRGBEncoding;m.needsUpdate=true;});}});background.add(planet);earthFallback.visible=false;}
 },undefined,error=>console.warn('[ISS] Textured Earth model could not be loaded; using fallback sphere.',error));}
 exteriorGroup=new THREE.Group();interiorGroup=new THREE.Group();interiorGroup.visible=false;scene.add(exteriorGroup,interiorGroup);
 controls=new SmoothOrbitController(camera,renderer.domElement);controls.target.set(0,0,-.05);controls.syncFromCamera();resize();
 const start={x:0,y:0};renderer.domElement.addEventListener('pointerdown',e=>{start.x=e.clientX;start.y=e.clientY;flyAnim=null;});
 renderer.domElement.addEventListener('pointermove',e=>{if(state.mode!=='exterior'||e.pointerType==='touch')return;const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(clickableMeshes,true);const id=hits.length?moduleIdFrom(hits[0].object):null;if(id!==state.hoveredId){state.hoveredId=id;highlight();}});
 renderer.domElement.addEventListener('pointerup',e=>{if(state.mode!=='exterior'||Math.hypot(e.clientX-start.x,e.clientY-start.y)>7)return;const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(clickableMeshes,true);if(hits.length){const id=moduleIdFrom(hits[0].object);if(id)selectModule(id);}});
}
function resize(){
 if(!renderer||!camera||!root||!viewport)return;
 const r=root.getBoundingClientRect();
 const w=Math.max(1,Math.round(root.clientWidth||r.width||window.innerWidth));
 const h=Math.max(1,Math.round(root.clientHeight||r.height||Math.min(window.innerHeight*.72,720)));
 viewport.style.position='absolute';viewport.style.left='0';viewport.style.top='0';viewport.style.right='0';viewport.style.bottom='0';viewport.style.width='100%';viewport.style.height='100%';viewport.style.minWidth='0';viewport.style.minHeight='0';
 camera.aspect=w/h;camera.updateProjectionMatrix();
 renderer.setSize(w,h,false);
 const canvas=renderer.domElement;
 canvas.style.position='absolute';canvas.style.left='0';canvas.style.top='0';canvas.style.right='0';canvas.style.bottom='0';canvas.style.display='block';canvas.style.width='100%';canvas.style.height='100%';canvas.style.maxWidth='none';canvas.style.maxHeight='none';canvas.style.margin='0';canvas.style.padding='0';
}
function wireButtons(){
 $('btn-fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement===root)await document.exitFullscreen();else if(root.requestFullscreen)await root.requestFullscreen();else showToast(t().fullscreenUnavailable);}catch(_){showToast(t().fullscreenUnavailable);}});
 document.addEventListener('fullscreenchange',()=>{$('btn-fullscreen').textContent=document.fullscreenElement===root?'⤢':'⛶';$('btn-fullscreen').title=document.fullscreenElement===root?t().exitFullscreen:t().fullscreen;});
 document.getElementById('iss-story-toggle').addEventListener('click',()=>{const panel=document.getElementById('iss-story-content'),button=document.getElementById('iss-story-toggle'),label=document.getElementById('iss-story-toggle-label'),open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));panel.classList.toggle('is-open',open);panel.style.maxHeight=open?panel.scrollHeight+'px':'0px';label.textContent=open?t().storyHide:t().storyShow;});
 $('btn-back-station').addEventListener('click',()=>{requestSeq++;state.mode='exterior';endInside();interiorCameraHome=null;interiorGroup.visible=false;clearGroup(interiorGroup);exteriorGroup.visible=true;controls.minDistance=.16;controls.maxDistance=6;updateUI();const m=module(state.selectedId);if(m)flyTo(m);else resetCamera();});
 $('btn-enter-interior').addEventListener('click',()=>enterInterior(module(state.selectedId)));
 $('btn-close-sheet').addEventListener('click',()=>{state.selectedId=null;highlight();updateSheet();updateStrip();updatePinSelection();});
 $('btn-prev-mod').addEventListener('click',()=>{const i=MODULES.findIndex(m=>m.id===state.selectedId);enterInterior(MODULES[(i-1+MODULES.length)%MODULES.length]);});
 $('btn-next-mod').addEventListener('click',()=>{const i=MODULES.findIndex(m=>m.id===state.selectedId);enterInterior(MODULES[(i+1)%MODULES.length]);});
 $('btn-pins').addEventListener('click',()=>{state.showPins=!state.showPins;$('btn-pins').classList.toggle('active',state.showPins);});
 
 $('btn-reset').addEventListener('click',()=>{if(state.mode==='interior'&&interiorCameraHome){camera.position.copy(interiorCameraHome.position);controls.target.copy(interiorCameraHome.target);controls.pending=0;setLens(LENS.base);controls.syncFromCamera();controls.update();}else resetCamera();});
 const zoomBox=zoomSlider.parentElement,mark=zoomBox.querySelector('output');if(mark)mark.remove();
 [['＋',1],['−',-1]].forEach(([sign,dir])=>{const b=document.createElement('button');b.type='button';b.className='iss-orbital-zoom-btn';b.textContent=sign;b.setAttribute('aria-label',dir>0?'Zoom in':'Zoom out');let timer=0;
  const step=()=>{flyAnim=null;if(controls.inside)controls.dolly(dir*.16);else controls.targetSpherical.radius=Math.max(controls.minDistance,Math.min(controls.maxDistance,controls.targetSpherical.radius*(dir>0?.92:1.087)));};
  const stop=()=>{clearInterval(timer);timer=0;};b.addEventListener('pointerdown',e=>{e.preventDefault();stop();step();timer=setInterval(step,70);});['pointerup','pointerleave','pointercancel'].forEach(n=>b.addEventListener(n,stop));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();step();}});b.addEventListener('contextmenu',e=>e.preventDefault());
  if(dir>0)zoomSlider.before(b);else zoomSlider.after(b);});
 let sliderQ=null;['change','pointerup','pointercancel','blur'].forEach(n=>zoomSlider.addEventListener(n,()=>{sliderQ=null;zoomSlider.blur();}));
 zoomSlider.addEventListener('input',()=>{const q=Number(zoomSlider.value)/100;if(controls.inside){const s=interiorZoomSpan();interiorDolly((q-(sliderQ===null?s.q:sliderQ))*s.total);sliderQ=q;return;}controls.targetSpherical.radius=controls.maxDistance*Math.pow(controls.minDistance/controls.maxDistance,q);controls.spherical.radius=controls.targetSpherical.radius;});
 $('btn-open-modules').addEventListener('click',()=>{state.modulesOpen=!state.modulesOpen;updateUI();});
 $('btn-close-modules').addEventListener('click',()=>{state.modulesOpen=false;updateUI();});
 $('btn-ar').addEventListener('click',()=>openAr('iss',CONFIG.stationModelUrl,t().arTitle));
 $('btn-module-ar').addEventListener('click',()=>{const m=module(state.selectedId);if(m)openAr(m.id,CONFIG.moduleBaseUrl+m.id+'.glb',m.name[state.lang]);});
 loadAr();
}
/* AR: one tap, no extra window. On the home page the station lives in a frame, so AR is started by the page itself
   (a frame may not use the camera or open other apps). alba-ar-launch.js chooses the best AR of this phone. */
const arHost=(()=>{try{return window.top.location.origin===location.origin?window.top:window;}catch(_){return window;}})();
function loadAr(){if(!state.arReady)state.arReady=new Promise((ok,fail)=>{if(arHost.AlbaAR)return ok();const d=arHost.document,s=d.createElement('script');s.type='module';s.src='/assets/js/alba-ar-launch.js?v=20261225g';s.onload=()=>ok();s.onerror=()=>{state.arReady=null;fail();};d.head.appendChild(s);});state.arReady.catch(()=>{});return state.arReady;}
async function openAr(name,src,title){const o={name,src,title,placement:'float'};if(!arHost.AlbaAR){try{await loadAr();}catch(_){return;}}arHost.AlbaAR.launch(o);}
const arBusy=()=>arHost.document.body.classList.contains('neil-portrait-open');
let onScreen=true;
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{onScreen=entries[entries.length-1].isIntersecting;},{rootMargin:'120px'}).observe(root);
function animate(now){requestAnimationFrame(animate);if((!onScreen&&!document.fullscreenElement)||arBusy()||!renderer||!renderer.getContext()||renderer.getContext().isContextLost())return;if(zoomSlider&&document.activeElement!==zoomSlider){const q=controls.inside?interiorZoomSpan().q:Math.log(controls.targetSpherical.radius/controls.maxDistance)/Math.log(controls.minDistance/controls.maxDistance);zoomSlider.value=String(Math.round(Math.max(0,Math.min(1,q))*100));}if(flyAnim){const p=Math.min(1,(now-flyAnim.start)/flyAnim.duration),e=1-Math.pow(1-p,3);camera.position.lerpVectors(flyAnim.from,flyAnim.to,e);controls.target.lerpVectors(flyAnim.fromTarget,flyAnim.toTarget,e);controls.syncFromCamera();camera.lookAt(controls.target);if(p>=1)flyAnim=null;}else controls.update();renderer.render(scene,camera);updatePins();}
function init(){initScene();buildPins();buildStrip();wireButtons();updateUI();const ro=window.ResizeObserver?new ResizeObserver(()=>resize()):null;if(ro){ro.observe(root);ro.observe(viewport);}window.addEventListener('resize',resize,{passive:true});document.addEventListener('fullscreenchange',()=>requestAnimationFrame(resize));requestAnimationFrame(()=>requestAnimationFrame(resize));if(CONFIG.autoLoadRemoteStation){fileExists(CONFIG.stationModelUrl).then(exists=>{if(exists)loadStation(CONFIG.stationModelUrl);else{buildProceduralStation();frameStation(exteriorGroup);hideLoading();showToast(t().ready);}});}else{buildProceduralStation();hideLoading();}setTimeout(()=>showToast(t().tap),700);requestAnimationFrame(animate);}
try{init();}catch(error){console.error('[ISS] 3D viewer could not start:',error);showLoading({ru:'⚠️ 3D не запускается в этом браузере.',en:'⚠️ 3D cannot start in this browser.',ar:'⚠️ تعذّر تشغيل العرض ثلاثي الأبعاد في هذا المتصفح.',tr:'⚠️ 3D bu tarayıcıda başlatılamadı.'}[state.lang],100);loading.classList.add('is-error');}
})();