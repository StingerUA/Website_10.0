(async()=>{
'use strict';
document.body.dataset.disableScanner='true';
const viewerEarly=document.getElementById('mainViewer');
if(viewerEarly)viewerEarly.setAttribute('data-no-alba-ar-fix','');
const removeLegacyAR=()=>document.querySelectorAll('#alba-scanner-btn-wrap,#alba-scanner-hint,.alba-direct-ar-action,.alba-ar-browser-button,.alba-ar-native-alternative,.alba-ar-recovery').forEach(el=>el.remove());
removeLegacyAR();
const legacyARObserver=new MutationObserver(removeLegacyAR);
legacyARObserver.observe(document.body,{childList:true,subtree:true});
const panel=document.getElementById('iss-interior-explorer'),viewer=viewerEarly;if(!panel||!viewer)return;
const $=s=>panel.querySelector(s),lang=(document.documentElement.lang||'tr').slice(0,2).toLowerCase();
const messages={
tr:{outside:'Tüm istasyon',ready:n=>`${n} modül kullanıma hazır. İçini keşfetmek için bir modül seçin.`,loading:n=>`${n} — 3D model yükleniyor…`,loaded:n=>`${n} — İç görünüm hazır. Etrafınıza bakmak için sürükleyin.`,error:n=>`${n} yüklenemedi. Yeniden seçerek deneyin.`,catalogError:'Modül listesi yüklenemedi. Sayfayı yenileyin.',open:': iç görünümü aç',render:'3D görseli aç',base:'Optimize edilmiş',next:'Yüksek detaylı',note:'Haritadaki bir modülü seçerek görevini öğrenin ve iç mekânını 3D olarak keşfedin. Detaylı görünüm daha fazla veri indirebilir.',cupola:'Cupola’ya geç',corridor:'Tranquility’ye dön',choose:'Haritadan veya listeden bir modül seçin.',detail:'MODÜL BİLGİSİ',available:'modül kullanılabilir',loadingCount:'Modüller yükleniyor…',failedCount:'Modüller yüklenemedi',explorer:'ALBASPACE / YÖRÜNGE KEŞFİ',arButton:'Odamda AR ile görüntüle',arHint:'Modeli gerçek ölçekte çevrenizdeki zemine yerleştirin.',arMarker:'Hedef görseli tara',arMarkerHint:'İşaretçi tabanlı AR, özel hedef görseli kamerayla tarar. Oda içinde yerleştirmeden farklıdır.',arLoading:'AR deneyimi başlatılıyor…',arUnsupported:'Bu cihaz veya tarayıcı oda içi AR özelliğini desteklemiyor. Android’de Chrome, iPhone’da Safari kullanın.',arFailed:'AR başlatılamadı. Tarayıcının kamera ve hareket izinlerini kontrol edip yeniden deneyin.'},
en:{outside:'Entire station',ready:n=>`${n} modules are ready to explore.`,loading:n=>`Loading ${n} 3D model…`,loaded:n=>`${n} — interior ready. Drag to look around.`,error:n=>`Could not load ${n}. Select it again to retry.`,catalogError:'Could not load the module list. Refresh the page.',open:': open interior',render:'Open 3D preview',base:'Optimized',next:'Detailed',note:'Select a module on the map to learn what it does and explore its interior in 3D. Detailed view may download more data.',cupola:'Go to Cupola',corridor:'Back to Tranquility',choose:'Choose a module from the map or list.',detail:'MODULE INFORMATION',available:'modules available',loadingCount:'Loading modules…',failedCount:'Modules unavailable',explorer:'ALBASPACE / ORBITAL EXPLORER',arButton:'View in your room (AR)',arHint:'Place the station at life size on a surface around you.',arMarker:'Scan a target image',arMarkerHint:'Marker-based AR scans a dedicated target image with your camera. It is different from placing the model in your room.',arLoading:'Starting the AR experience…',arUnsupported:'Room-scale AR is not supported by this device or browser. Use Chrome on Android or Safari on iPhone.',arFailed:'AR could not start. Check browser camera and motion permissions, then try again.'},
ru:{outside:'Вся станция',ready:n=>`Доступно модулей: ${n}. Выберите модуль для осмотра.`,loading:n=>`${n} — загружается 3D-модель…`,loaded:n=>`${n} — интерьер готов. Перетаскивайте, чтобы оглядеться.`,error:n=>`Не удалось загрузить ${n}. Выберите модуль ещё раз.`,catalogError:'Не удалось загрузить список модулей. Обновите страницу.',open:': открыть интерьер',render:'Открыть 3D-изображение',base:'Оптимизированная',next:'Детализированная',note:'Выберите модуль на схеме, чтобы узнать о его назначении и осмотреть интерьер в 3D. Детальный режим может потребовать загрузки большего объёма данных.',cupola:'Перейти в Cupola',corridor:'Вернуться в Tranquility',choose:'Выберите модуль на схеме или в списке.',detail:'ИНФОРМАЦИЯ О МОДУЛЕ',available:'модулей доступно',loadingCount:'Загрузка модулей…',failedCount:'Не удалось загрузить модули',explorer:'ALBASPACE / ОРБИТАЛЬНАЯ ЭКСПЕДИЦИЯ',arButton:'Посмотреть в комнате (AR)',arHint:'Разместите станцию в реальном масштабе на поверхности рядом с вами.',arMarker:'Сканировать изображение-маркер',arMarkerHint:'Маркерный AR сканирует камерой специальное целевое изображение. Это отличается от размещения модели в комнате.',arLoading:'Запуск AR…',arUnsupported:'Это устройство или браузер не поддерживает AR с размещением в комнате. Используйте Chrome на Android или Safari на iPhone.',arFailed:'Не удалось запустить AR. Проверьте разрешения камеры и датчиков движения в браузере и попробуйте снова.'},
ar:{outside:'المحطة بأكملها',ready:n=>`الوحدات المتاحة: ${n}`,loading:n=>`جارٍ تحميل نموذج ${n} ثلاثي الأبعاد…`,loaded:n=>`${n} — أصبح العرض الداخلي جاهزًا. اسحب لاستكشاف المكان.`,error:n=>`تعذر تحميل ${n}. اختر الوحدة مرة أخرى للمحاولة.`,catalogError:'تعذر تحميل قائمة الوحدات. أعد تحميل الصفحة.',open:': استكشف من الداخل',render:'فتح العرض ثلاثي الأبعاد',base:'محسّن',next:'تفصيلي',note:'اختر وحدة من الخريطة لمعرفة وظيفتها واستكشاف تصميمها الداخلي ثلاثي الأبعاد. قد يتطلب العرض التفصيلي تنزيل بيانات أكثر.',cupola:'الانتقال إلى Cupola',corridor:'العودة إلى Tranquility',choose:'اختر وحدة من الخريطة أو القائمة.',detail:'معلومات الوحدة',available:'وحدة متاحة',loadingCount:'جارٍ تحميل الوحدات…',failedCount:'تعذر تحميل الوحدات',explorer:'ALBASPACE / مستكشف المدار',arButton:'عرض المحطة داخل غرفتك (AR)',arHint:'ضع المحطة بحجمها الحقيقي على سطح من حولك.',arMarker:'امسح صورة الهدف',arMarkerHint:'يعتمد الواقع المعزز بالعلامة على مسح صورة هدف مخصصة بالكاميرا، وهو مختلف عن وضع النموذج داخل الغرفة.',arLoading:'جارٍ تشغيل تجربة الواقع المعزز…',arUnsupported:'هذا الجهاز أو المتصفح لا يدعم وضع الواقع المعزز داخل الغرفة. استخدم Chrome على Android أو Safari على iPhone.',arFailed:'تعذر تشغيل الواقع المعزز. تحقق من أذونات الكاميرا ومستشعرات الحركة في المتصفح ثم حاول مجددًا.'}
};
const ui=messages[lang]||messages.tr;

const list=$('#iss-available-list'),status=$('#iss-interior-status'),count=$('#iss-ready-count'),quality=$('#iss-interior-quality'),route=$('#iss-tranquility-route'),outside=$('#iss-interior-outside');
const extraStyle=document.createElement('style');
extraStyle.textContent=`
#mainViewer::part(default-ar-button){display:none!important}
#iss-interior-explorer .iss-explorer-counter[data-loading="true"] .iss-counter-led{width:11px;height:11px;border:2px solid #5cdcff;border-right-color:transparent;background:transparent;box-shadow:none;animation:issCounterSpin .8s linear infinite}
@keyframes issCounterSpin{to{transform:rotate(360deg)}}
#iss-interior-explorer .iss-module-detail{margin-top:12px;padding:13px;border:1px solid #32728e;border-radius:13px;background:linear-gradient(145deg,#0c2c43,#071a2d);color:#e8f8ff}
#iss-interior-explorer .iss-module-detail[hidden]{display:none!important}
#iss-interior-explorer .iss-module-detail-kicker{font:800 9px system-ui,sans-serif;letter-spacing:1.4px;color:#6fc9e8;margin-bottom:7px}
#iss-interior-explorer .iss-module-detail-main{display:flex;gap:12px;align-items:flex-start}
#iss-interior-explorer .iss-module-detail img{width:94px;height:72px;object-fit:cover;border-radius:8px;background:#132c40;flex:none}
#iss-interior-explorer .iss-module-detail h3{margin:0 0 7px;color:#f5fcff;font:800 16px/1.2 system-ui,sans-serif}
#iss-interior-explorer .iss-module-detail p{margin:0;color:#b7d4e1;font:12px/1.6 system-ui,sans-serif;text-align:left;text-shadow:none;max-width:none}
#iss-ar-experience{max-width:900px;margin:14px auto 26px;padding:16px 18px;border:1px solid rgba(79,193,232,.28);border-radius:17px;background:linear-gradient(125deg,rgba(7,33,57,.97),rgba(3,15,31,.98));text-align:center;box-shadow:0 12px 32px rgba(0,20,45,.25)}
#iss-ar-main{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:13px 25px;border:1px solid #55d8ff;border-radius:999px;background:linear-gradient(135deg,#087eaa,#07517e);color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer;box-shadow:0 0 22px rgba(0,194,255,.18)}
#iss-ar-main:disabled{opacity:.5;cursor:wait}
#iss-ar-hint{margin:9px auto 0;color:#a9c9d9;font:12px/1.5 system-ui,sans-serif}
#iss-ar-status{margin:9px auto 0;color:#ffe0ac;font:12px/1.5 system-ui,sans-serif}
#iss-ar-marker{display:inline-block;margin-top:10px;color:#80dffc;font:700 12px system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px}
#iss-ar-marker-hint{margin:5px auto 0;color:#7799ad;font:11px/1.5 system-ui,sans-serif}
#alba-scanner-btn-wrap,#alba-scanner-hint,.alba-direct-ar-action,.alba-ar-browser-button,.alba-ar-native-alternative,.alba-ar-recovery{display:none!important}
html[lang="ar"] #iss-interior-explorer{direction:rtl}
html[lang="ar"] #iss-interior-explorer .iss-explorer-brand,html[lang="ar"] #iss-interior-explorer .iss-explorer-heading,html[lang="ar"] #iss-interior-explorer .iss-explorer-actions{direction:rtl}
html[lang="ar"] #iss-interior-explorer h2,html[lang="ar"] #iss-interior-explorer .iss-explorer-status,html[lang="ar"] #iss-interior-explorer .iss-module-detail,html[lang="ar"] #iss-interior-explorer .iss-card-copy{text-align:right}
html[lang="ar"] #iss-interior-explorer .iss-module-detail-main{flex-direction:row-reverse}
html[lang="ar"] #iss-interior-explorer .iss-module-detail p{text-align:right}
html[lang="ar"] #iss-interior-explorer .iss-station-map{direction:ltr}
@media(max-width:680px){#iss-ar-experience{margin:12px 0 20px;padding:14px 12px}#iss-ar-main{width:100%}#iss-interior-explorer .iss-module-detail img{width:82px;height:66px}}
`;
document.head.appendChild(extraStyle);

const counter=panel.querySelector('.iss-explorer-counter');
const counterLabel=document.createElement('span');
counterLabel.className='iss-counter-label';
counter.querySelectorAll('b').forEach(()=>{});
Array.from(counter.childNodes).forEach(n=>{if(n.nodeType===3)n.remove();});
counter.append(counterLabel);
counter.dataset.loading='true';
count.textContent='…';
counterLabel.textContent=ui.loadingCount;
panel.querySelector('.iss-explorer-eyebrow').textContent=ui.explorer;
const detailPanel=document.createElement('section');
detailPanel.className='iss-module-detail';
detailPanel.hidden=true;
detailPanel.setAttribute('aria-live','polite');
detailPanel.innerHTML='<div class="iss-module-detail-kicker"></div><div class="iss-module-detail-main"><img alt="" loading="lazy"><div><h3></h3><p></p></div></div>';
status.insertAdjacentElement('afterend',detailPanel);
const detailKicker=detailPanel.querySelector('.iss-module-detail-kicker'),detailImage=detailPanel.querySelector('img'),detailTitle=detailPanel.querySelector('h3'),detailCopy=detailPanel.querySelector('p');
detailKicker.textContent=ui.detail;
function showDetails(m){
 if(!m){detailPanel.hidden=true;return;}
 detailTitle.textContent=m.name;
 detailCopy.textContent=(m.details&&m.details[lang])||(m.description&&m.description[lang])||(m.description&&m.description.tr)||'';
 detailImage.src=m.render||'';
 detailImage.alt=m.name;
 detailPanel.hidden=false;
}
function mountAR(){
 let box=document.getElementById('iss-ar-experience');if(box)return;
 box=document.createElement('section');box.id='iss-ar-experience';box.setAttribute('aria-label',ui.arButton);
 const button=document.createElement('button');button.id='iss-ar-main';button.type='button';button.textContent=ui.arButton;button.disabled=!viewer.loaded;
 const hint=document.createElement('p');hint.id='iss-ar-hint';hint.textContent=ui.arHint;
 const state=document.createElement('p');state.id='iss-ar-status';state.setAttribute('role','status');state.setAttribute('aria-live','polite');state.hidden=true;
 const marker=document.createElement('a');marker.id='iss-ar-marker';marker.href='/scanner/';marker.textContent=ui.arMarker;
 const markerHint=document.createElement('p');markerHint.id='iss-ar-marker-hint';markerHint.textContent=ui.arMarkerHint;
 box.append(button,hint,state,marker,markerHint);
 viewer.insertAdjacentElement('afterend',box);
 const setStatus=value=>{state.textContent=value;state.hidden=!value;};
 const update=()=>{button.disabled=!viewer.loaded;};
 viewer.addEventListener('load',()=>{update();setStatus('');});
 viewer.addEventListener('error',update);
 viewer.addEventListener('ar-status',event=>{
  const value=event.detail&&event.detail.status;
  if(value==='failed'){update();setStatus(ui.arFailed);}
  if(value==='session-started'||value==='object-placed')setStatus('');
  if(value==='not-presenting')update();
 });
 button.addEventListener('click',()=>{
  if(!viewer.loaded){update();return;}
  if(!viewer.canActivateAR||typeof viewer.activateAR!=='function'){setStatus(ui.arUnsupported);return;}
  const ua=navigator.userAgent||'';
  const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=/Android/i.test(ua);
  viewer.setAttribute('ar-modes',ios?'quick-look':android?'scene-viewer webxr':'webxr scene-viewer quick-look');
  button.disabled=true;setStatus(ui.arLoading);
  try{Promise.resolve(viewer.activateAR()).then(()=>{setTimeout(update,700);}).catch(()=>{update();setStatus(ui.arFailed);});}
  catch(_){update();setStatus(ui.arFailed);}
 });
}
mountAR();

let modules=new Map(),current='exterior',activeSrc='';const exteriorURL='/assets/models/iss.glb?v=20261214-2026config';
const msg=(text,kind='info')=>{status.textContent=text;status.dataset.kind=kind;};
quality.replaceChildren(new Option(ui.base,'optimized'),new Option(ui.next,'detailed'));quality.value='detailed';
const note=document.createElement('p');note.className='iss-stage-note';note.textContent=ui.note;panel.querySelector('.iss-explorer-heading').insertAdjacentElement('afterend',note);
$('#iss-look-cupola').textContent=ui.cupola;$('#iss-back-corridor').textContent=ui.corridor;
const renderLink=document.createElement('a');renderLink.className='iss-render-link';renderLink.textContent=ui.render;renderLink.target='_blank';renderLink.rel='noopener';renderLink.hidden=true;status.insertAdjacentElement('afterend',renderLink);
const saved={};for(const a of ['disable-pan','camera-orbit','camera-target','field-of-view','min-field-of-view','max-field-of-view','max-camera-orbit','min-camera-orbit','exposure','shadow-intensity','environment-image','ar-scale','auto-rotate'])saved[a]=viewer.getAttribute(a);
function repaint(){
 for(const el of panel.querySelectorAll('[data-iss-go],[data-iss-module]')){const key=el.dataset.issGo||el.dataset.issModule;el.classList.toggle('is-active',key===current);if(el.matches('button'))el.setAttribute('aria-pressed',String(key===current));}
 outside.setAttribute('aria-pressed',String(current==='exterior'));route.hidden=!['tranquility','cupola'].includes(current);renderLink.hidden=current==='exterior';if(current!=='exterior')renderLink.href=quality.value==='detailed'?modules.get(current).render:(modules.get(current).baseRender||modules.get(current).render);
}
function position(key){
 if(key==='exterior'){
  for(const [a,v] of Object.entries(saved)){if(v===null)viewer.removeAttribute(a);else viewer.setAttribute(a,v);}
  viewer.setAttribute('camera-target','auto auto auto');viewer.setAttribute('camera-orbit','35deg 65deg 110%');viewer.setAttribute('field-of-view','45deg');viewer.setAttribute('min-camera-orbit','auto auto 0.005m');
 }else{
  const m=modules.get(key);
  // Always orbit around the actual bounding-box center of the currently loaded GLB.
  // This avoids stale or hand-entered per-model pivots when switching interiors.
  viewer.setAttribute('camera-target','auto auto auto');
  // Keep orbit and zoom, but prevent camera translation/panning.
  viewer.setAttribute('disable-pan','');
  viewer.setAttribute('camera-orbit',m.cameraOrbit);viewer.setAttribute('min-field-of-view','35deg');viewer.setAttribute('max-field-of-view','90deg');viewer.setAttribute('field-of-view',quality.value==='detailed'?'65deg':'82deg');viewer.setAttribute('min-camera-orbit','auto auto 0.005m');viewer.setAttribute('max-camera-orbit','auto auto 0.5m');viewer.setAttribute('exposure',quality.value==='detailed'?'0.95':'1.15');viewer.setAttribute('shadow-intensity','0');viewer.setAttribute('ar-scale','fixed');viewer.removeAttribute('auto-rotate');
 }
 viewer.jumpCameraToGoal?.();viewer.dispatchEvent(new CustomEvent('iss-explorer-camera-changed'));
}
function loaded(){if(viewer.getAttribute('src')!==activeSrc)return;position(current);msg(current==='exterior'?ui.outside:ui.loaded(modules.get(current).name),'success');}
function select(key){
 if(key!=='exterior'&&!modules.has(key))return;current=key;const m=modules.get(key);showDetails(m);activeSrc=m?(quality.value==='detailed'?m.detailed:m.glb):exteriorURL;repaint();msg(ui.loading(m?m.name:ui.outside));viewer.setAttribute('data-src',activeSrc);viewer.setAttribute('data-model-name',m?'iss-'+key:'iss');position(key);
 if(viewer.getAttribute('src')===activeSrc&&viewer.loaded)loaded();else viewer.setAttribute('src',activeSrc);
 requestAnimationFrame(()=>viewer.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}));
}
quality.addEventListener('change',()=>{if(current!=='exterior')select(current);});
viewer.addEventListener('load',loaded);viewer.addEventListener('error',()=>{if(viewer.getAttribute('src')===activeSrc)msg(ui.error(modules.get(current)?.name||'ISS'),'warning');});
outside.addEventListener('click',()=>select('exterior'));$('#iss-look-cupola').addEventListener('click',()=>select('cupola'));$('#iss-back-corridor').addEventListener('click',()=>select('tranquility'));
try{
 const response=await fetch('/assets/models/interior/catalog-stage2.json?v=20261202');if(!response.ok)throw new Error(response.status);const catalog=await response.json();modules=new Map(catalog.map(m=>[m.id,m]));
 const mapLabels={
  tr:{destiny:'ABD LABORATUVARI',harmony:'BAĞLANTI DÜĞÜMÜ',tranquility:'YAŞAM DESTEK',columbus:'AVRUPA LABORATUVARI',kibo:'JAPON LABORATUVARI',unity:'BAĞLANTI DÜĞÜMÜ 1',zarya:'KARGO BLOĞU',zvezda:'SERVİS VE YAŞAM',nauka:'ÇOK AMAÇLI LAB.',poisk:'ARAŞTIRMA VE ŞLUZ',rassvet:'ARAŞTIRMA VE KARGO',prichal:'KENETLENME DÜĞÜMÜ',quest:'UZAY YÜRÜYÜŞ ŞLUZU',leonardo:'LOJİSTİK MODÜLÜ',kibo_elm:'JAPON KARGO MODÜLÜ',beam:'GENİŞLEYEBİLİR MODÜL',bishop:'YÜK HAVA KİLİDİ',cupola:'GÖZLEM KUBBESİ'},
  en:{destiny:'US LABORATORY',harmony:'CONNECTING NODE',tranquility:'LIFE SUPPORT',columbus:'EUROPEAN LAB',kibo:'JAPANESE LAB',unity:'CONNECTING NODE 1',zarya:'CARGO BLOCK',zvezda:'SERVICE & HABITATION',nauka:'MULTIPURPOSE LAB',poisk:'RESEARCH & AIRLOCK',rassvet:'RESEARCH & CARGO',prichal:'DOCKING NODE',quest:'SPACEWALK AIRLOCK',leonardo:'LOGISTICS MODULE',kibo_elm:'JAPANESE CARGO',beam:'EXPANDABLE MODULE',bishop:'PAYLOAD AIRLOCK',cupola:'OBSERVATORY'},
  ru:{destiny:'ЛАБОРАТОРИЯ США',harmony:'СОЕДИНИТЕЛЬНЫЙ УЗЕЛ',tranquility:'ЖИЗНЕОБЕСПЕЧЕНИЕ',columbus:'ЛАБОРАТОРИЯ ЕКА',kibo:'ЛАБОРАТОРИЯ ЯПОНИИ',unity:'УЗЕЛ NODE 1',zarya:'ГРУЗОВОЙ БЛОК',zvezda:'СЛУЖЕБНЫЙ И ЖИЛОЙ',nauka:'МНОГОЦЕЛЕВАЯ ЛАБ.',poisk:'ИССЛЕДОВАНИЯ И ШЛЮЗ',rassvet:'ИССЛЕДОВАНИЯ И ГРУЗЫ',prichal:'СТЫКОВОЧНЫЙ УЗЕЛ',quest:'ШЛЮЗ ДЛЯ ВЫХОДА',leonardo:'ЛОГИСТИЧЕСКИЙ МОДУЛЬ',kibo_elm:'ГРУЗОВОЙ ОТСЕК KIBO',beam:'РАСШИРЯЕМЫЙ МОДУЛЬ',bishop:'ГРУЗОВОЙ ШЛЮЗ',cupola:'СМОТРОВОЙ КУПОЛ'},
  ar:{destiny:'مختبر أمريكي',harmony:'عقدة اتصال',tranquility:'دعم الحياة',columbus:'مختبر أوروبي',kibo:'مختبر ياباني',unity:'عقدة اتصال 1',zarya:'وحدة شحن',zvezda:'خدمة وسكن',nauka:'مختبر متعدد الأغراض',poisk:'بحث وقفل هوائي',rassvet:'بحث وشحن',prichal:'عقدة التحام',quest:'قفل السير الفضائي',leonardo:'وحدة لوجستية',kibo_elm:'شحن ياباني',beam:'وحدة قابلة للتمدد',bishop:'قفل شحن',cupola:'قبة مراقبة'}
 };
 panel.querySelectorAll('[data-iss-module]').forEach(node=>{
  const key=node.dataset.issModule,sub=node.querySelector('.iss-node-sub');
  if(sub&&mapLabels[lang]&&mapLabels[lang][key])sub.textContent=mapLabels[lang][key];
 });
 panel.querySelectorAll('.iss-map-orbit-label').forEach(el=>el.remove());
list.replaceChildren();
 for(const m of catalog){
  const card=document.createElement('button');card.type='button';card.className='iss-module-card';card.dataset.issGo=m.id;card.setAttribute('aria-label',m.name+ui.open);
  const thumb=document.createElement('img');thumb.className='iss-card-thumb';thumb.src=m.render;thumb.alt='';thumb.loading='lazy';thumb.width=70;thumb.height=48;
  const copy=document.createElement('span');copy.className='iss-card-copy';const title=document.createElement('span');title.className='iss-card-name';title.textContent=m.name;const desc=document.createElement('span');desc.className='iss-card-desc';desc.textContent=m.description[lang]||m.description.tr;
  copy.append(title,desc);card.append(thumb,copy);card.addEventListener('click',()=>select(m.id));list.append(card);
 }
 for(const node of panel.querySelectorAll('[data-iss-module]')){const m=modules.get(node.dataset.issModule);if(!m)continue;node.classList.add('is-ready');node.classList.remove('is-pending');node.setAttribute('aria-label',m.name+ui.open);node.addEventListener('click',()=>select(m.id));node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(m.id);}});}
 count.textContent=String(catalog.length);counter.dataset.loading='false';counterLabel.textContent=ui.available;msg(ui.ready(catalog.length),'success');repaint();const initial=new URLSearchParams(location.search).get('module');if(modules.has(initial))select(initial);
}catch(e){console.error('[ISS explorer]',e);counter.dataset.loading='false';count.textContent='!';counterLabel.textContent=ui.failedCount;msg(ui.catalogError,'warning');}
})();
