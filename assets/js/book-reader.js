(function(){
'use strict';
const cfg=window.ALBA_BOOK||{};
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const i18n=cfg.i18n||{};
const els={stage:$('#readerStage'),book:$('#book'),zoomLayer:$('#bookZoomLayer'),status:$('#readerStatus'),total:$('#totalPages'),input:$('#pageInput'),prev:$('#prevBtn'),next:$('#nextBtn'),zoomIn:$('#zoomInBtn'),zoomOut:$('#zoomOutBtn'),fullscreen:$('#fullscreenBtn'),pages:$('#pagesBtn'),drawer:$('#pageDrawer'),drawerGrid:$('#drawerGrid'),drawerClose:$('#drawerClose'),scrim:$('#drawerScrim'),state:$('#readerState'),stateImg:$('#stateCover'),stateTitle:$('#stateTitle'),stateText:$('#stateText'),retry:$('#retryBtn'),toast:$('#readerToast'),langToggle:$('#langToggle'),langSwitch:$('.lang-switch')};
let pdf=null,pageFlip=null,descriptors=[],zoom=1,rendering=new Map(),rendered=new Set(),toastTimer=null,pinchStartDistance=0,pinchStartZoom=1,pinchCenter=null;
function t(key,fallback){return i18n[key]||fallback||key}
function toast(msg){if(!els.toast)return;els.toast.textContent=msg;els.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>els.toast.classList.remove('show'),1800)}
function analytics(name,params={}){try{window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:name,book_language:cfg.lang,...params})}catch{}try{if(typeof window.ym==='function'&&cfg.ymId)window.ym(cfg.ymId,'reachGoal',name,params)}catch{}}
function showState(kind){els.book?.classList.add('hidden');els.state?.classList.remove('hidden');els.stateImg.src=cfg.coverFallback||'/assets/images/albamenvelara-jpg.webp';if(kind==='coming'){els.stateTitle.textContent=t('comingTitle','Coming soon');els.stateText.textContent=t('comingText','This edition will be available here soon.');els.retry.classList.add('hidden')}else{els.stateTitle.textContent=t('errorTitle','The book could not be loaded');els.stateText.textContent=t('errorText','The reader is ready, but the PDF file is not available at this address yet.');els.retry.textContent=t('retry','Try again');els.retry.classList.remove('hidden')}}
function setBusy(text){els.status.textContent=text||t('loading','Loading book…')}
function descriptorLabel(d,i){return d.half?`${d.sourcePage}${d.half==='left'?'L':'R'}`:`${d.sourcePage}`}
async function buildDescriptors(){descriptors=[];for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n);const v=p.getViewport({scale:1});const forceSplit=Number(cfg.splitFromPage||0)>0&&n>=Number(cfg.splitFromPage);if(forceSplit||v.width/v.height>1.45){descriptors.push({sourcePage:n,half:'left'});descriptors.push({sourcePage:n,half:'right'})}else descriptors.push({sourcePage:n,half:null})}}
function makePages(){els.book.innerHTML='';descriptors.forEach((d,i)=>{const el=document.createElement('div');el.className='book-page';el.dataset.index=String(i);if(i===0||i===descriptors.length-1)el.dataset.density='hard';el.innerHTML='<div class="page-loading"><span class="spinner" aria-hidden="true"></span></div><img alt="" draggable="false">';els.book.appendChild(el)});els.total.textContent=String(descriptors.length);els.input.max=String(descriptors.length);els.drawerGrid.innerHTML=descriptors.map((d,i)=>`<button class="page-jump" data-page="${i}" title="${t('page','Page')} ${i+1}">${i+1}</button>`).join('')}
async function renderLogical(index){if(index<0||index>=descriptors.length||rendered.has(index))return;if(rendering.has(index))return rendering.get(index);const task=(async()=>{const d=descriptors[index],page=await pdf.getPage(d.sourcePage),base=page.getViewport({scale:1});const mobile=innerWidth<800;const target=mobile?760:980;const logicalW=d.half?base.width/2:base.width;const scale=target/logicalW;const viewport=page.getViewport({scale});const canvas=document.createElement('canvas');const outW=Math.round(d.half?viewport.width/2:viewport.width),outH=Math.round(viewport.height);canvas.width=outW;canvas.height=outH;const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,outW,outH);const offset=d.half==='right'?-viewport.width/2:0;await page.render({canvasContext:ctx,viewport,transform:[1,0,0,1,offset,0]}).promise;const blob=await new Promise(res=>canvas.toBlob(res,'image/jpeg',.9));if(!blob)throw new Error('canvas export failed');const url=URL.createObjectURL(blob);const pageEl=els.book.querySelector(`[data-index="${index}"]`);const img=$('img',pageEl);img.src=url;img.alt=`${cfg.title||'Albamen'} — ${t('page','Page')} ${index+1}`;img.onload=()=>$('.page-loading',pageEl)?.remove();rendered.add(index)})().catch(e=>{console.error('Book page render failed',index,e)}).finally(()=>rendering.delete(index));rendering.set(index,task);return task}
function warm(index){for(let i=index-3;i<=index+5;i++)renderLogical(i)}
function updateUi(index,fromFlip=true){index=Math.max(0,Math.min(index,descriptors.length-1));els.input.value=String(index+1);els.prev.disabled=index<=0;els.next.disabled=index>=descriptors.length-1;$$('.page-jump').forEach((b,i)=>b.classList.toggle('active',i===index));warm(index);if(fromFlip){const u=new URL(location.href);u.searchParams.set('page',String(index+1));history.replaceState(null,'',u);localStorage.setItem(`alba-book:${cfg.lang}:page`,String(index+1));analytics('book_page',{page:index+1,total_pages:descriptors.length});if(index===descriptors.length-1)analytics('book_finish',{total_pages:descriptors.length})}}
function createFlip(){const max=innerWidth<800?720:760;pageFlip=new St.PageFlip(els.book,{width:max,height:max,size:'stretch',minWidth:280,maxWidth:820,minHeight:280,maxHeight:820,maxShadowOpacity:.45,showCover:true,usePortrait:innerWidth<800,mobileScrollSupport:false,swipingDistance:18,clickEventForward:true,disableFlipByClick:false});pageFlip.loadFromHTML($$('.book-page',els.book));pageFlip.on('flip',e=>updateUi(e.data,true));pageFlip.on('changeOrientation',()=>warm(pageFlip.getCurrentPageIndex()));const q=Number(new URL(location.href).searchParams.get('page'));const saved=Number(localStorage.getItem(`alba-book:${cfg.lang}:page`));const start=Math.max(1,Math.min(descriptors.length,q||saved||1))-1;if(start>0)pageFlip.flip(start,'top');updateUi(start,false)}
function setZoom(next,anchor=null,showToast=true){
  const oldZoom=zoom;
  const nextZoom=Math.max(.85,Math.min(5,next));
  if(Math.abs(nextZoom-oldZoom)<.001)return;
  let local=null;
  if(anchor&&els.stage){
    const rect=els.stage.getBoundingClientRect();
    local={x:anchor.x-rect.left+els.stage.scrollLeft,y:anchor.y-rect.top+els.stage.scrollTop,ax:anchor.x-rect.left,ay:anchor.y-rect.top};
  }
  zoom=nextZoom;
  document.documentElement.style.setProperty('--zoom',String(zoom));
  els.stage?.classList.toggle('is-zoomed',zoom>1.01);
  if(local&&oldZoom>0){
    requestAnimationFrame(()=>{
      const ratio=zoom/oldZoom;
      els.stage.scrollLeft=Math.max(0,local.x*ratio-local.ax);
      els.stage.scrollTop=Math.max(0,local.y*ratio-local.ay);
    });
  }
  if(showToast)toast(`${Math.round(zoom*100)}%`);
}
function openDrawer(open=true){els.drawer.classList.toggle('open',open);els.scrim.classList.toggle('open',open);els.drawer.setAttribute('aria-hidden',String(!open))}
async function toggleFullscreen(){try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{toast(t('fullscreenError','Fullscreen is not available'))}}
function touchDistance(touches){if(!touches||touches.length<2)return 0;const a=touches[0],b=touches[1];return Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY)}
function touchCenter(touches){if(!touches||touches.length<2)return null;const a=touches[0],b=touches[1];return{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}}
function wire(){
  els.prev.addEventListener('click',()=>pageFlip?.flipPrev('top'));
  els.next.addEventListener('click',()=>pageFlip?.flipNext('top'));
  els.zoomIn.addEventListener('click',()=>setZoom(zoom+.15));
  els.zoomOut.addEventListener('click',()=>setZoom(zoom-.15));
  els.fullscreen.addEventListener('click',toggleFullscreen);
  els.pages.addEventListener('click',()=>openDrawer(true));
  els.drawerClose.addEventListener('click',()=>openDrawer(false));
  els.scrim.addEventListener('click',()=>openDrawer(false));
  els.drawerGrid.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b)return;const n=Number(b.dataset.page);pageFlip?.flip(n,'top');openDrawer(false)});
  els.input.addEventListener('change',()=>{const n=Math.max(1,Math.min(descriptors.length,Number(els.input.value)||1));pageFlip?.flip(n-1,'top')});
  els.retry.addEventListener('click',()=>location.reload());
  els.langToggle.addEventListener('click',e=>{e.stopPropagation();els.langSwitch.classList.toggle('open')});
  document.addEventListener('click',()=>els.langSwitch.classList.remove('open'));
  document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')pageFlip?.flipPrev('top');if(e.key==='ArrowRight')pageFlip?.flipNext('top');if(e.key==='Escape')openDrawer(false)});

  els.stage.addEventListener('wheel',e=>{
    if(!window.matchMedia('(pointer:fine)').matches)return;
    if(!e.target.closest('#bookZoomLayer'))return;
    e.preventDefault();
    const factor=Math.exp(-e.deltaY*0.0015);
    setZoom(zoom*factor,{x:e.clientX,y:e.clientY},false);
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast(`${Math.round(zoom*100)}%`),40);
  },{passive:false});

  els.stage.addEventListener('touchstart',e=>{
    if(e.touches.length!==2)return;
    pinchStartDistance=touchDistance(e.touches);
    pinchStartZoom=zoom;
    pinchCenter=touchCenter(e.touches);
  },{passive:true,capture:true});

  els.stage.addEventListener('touchmove',e=>{
    if(e.touches.length!==2||!pinchStartDistance)return;
    e.preventDefault();
    const distance=touchDistance(e.touches);
    const center=touchCenter(e.touches)||pinchCenter;
    setZoom(pinchStartZoom*(distance/pinchStartDistance),center,false);
  },{passive:false,capture:true});

  els.stage.addEventListener('touchend',e=>{
    if(e.touches.length<2&&pinchStartDistance){
      pinchStartDistance=0;
      pinchStartZoom=zoom;
      pinchCenter=null;
      toast(`${Math.round(zoom*100)}%`);
    }
  },{passive:true,capture:true});

  els.stage.addEventListener('touchcancel',()=>{
    pinchStartDistance=0;
    pinchStartZoom=zoom;
    pinchCenter=null;
  },{passive:true,capture:true});
}
function bookAuthHeaders(){try{const token=localStorage.getItem('albaspace_access_token')||'';return token?{Authorization:'Bearer '+token}:{}}catch{return{}}}
async function hasBookAccess(){try{const response=await fetch('https://api.albaspace.com.tr/api/book-access?lang='+encodeURIComponent(cfg.lang||''),{method:'GET',credentials:'include',headers:bookAuthHeaders(),cache:'no-store'});if(!response.ok)return false;const data=await response.json();return data.allowed===true}catch(error){console.warn('Albamen book access check failed',error);return false}}
async function init(){wire();if(cfg.status==='comingSoon'){showState('coming');return}if(!window.pdfjsLib||!window.St){showState('error');return}try{setBusy(t('loading','Loading book…'));if(!(await hasBookAccess())){location.replace('/iss/');return}pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';pdf=await pdfjsLib.getDocument({url:cfg.pdfUrl,withCredentials:true,httpHeaders:bookAuthHeaders()}).promise;await buildDescriptors();makePages();createFlip();els.state.classList.add('hidden');els.book.classList.remove('hidden');setBusy(`${t('page','Page')} 1 / ${descriptors.length}`);pageFlip.on('flip',e=>{els.status.textContent=`${t('page','Page')} ${e.data+1} / ${descriptors.length}`});warm(0);analytics('book_open',{total_pages:descriptors.length,source_pdf_pages:pdf.numPages})}catch(e){console.error(e);showState('error')}}
init();
})();