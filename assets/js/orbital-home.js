/* Orbital Atlas overview: a live world map, three live readouts and the planet missions. */
(() => {
  "use strict";

  const lang = (document.documentElement.lang || "ru").slice(0, 2).toLowerCase();
  const prefix = lang === "en" || lang === "ar" ? "/eng" : lang === "tr" ? "/tr" : "";
  const api = (window.ORBITAL_ATLAS_API || "https://albaspace-api.nncdecdgc.workers.dev").replace(/\/$/, "") + "/api/orbital";
  const locale = { ru: "ru-RU", tr: "tr-TR", en: "en-GB", ar: "ar" }[lang] || "en-GB";
  const byId = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[c]);

  const texts = {
    ru: { units: ["дн", "ч", "мин", "с"], kmh: "км/ч", km: "км", day: "Сейчас летит над дневной стороной", night: "Сейчас летит над ночной стороной", height: "высота", iss: "МКС", pad: "Старт", soon: "Уже стартует!", noLaunch: "Ждём расписание", local: "по вашему времени", people: "человек сейчас в космосе" },
    tr: { units: ["gün", "saat", "dk", "sn"], kmh: "km/sa", km: "km", day: "Şu an gündüz tarafının üzerinde", night: "Şu an gece tarafının üzerinde", height: "yükseklik", iss: "ISS", pad: "Fırlatma", soon: "Kalkış zamanı!", noLaunch: "Takvim bekleniyor", local: "senin saatinle", people: "insan şu an uzayda" },
    en: { units: ["days", "hrs", "min", "sec"], kmh: "km/h", km: "km", day: "Flying over the day side right now", night: "Flying over the night side right now", height: "altitude", iss: "ISS", pad: "Launch", soon: "Lift-off time!", noLaunch: "Waiting for the schedule", local: "your time", people: "people are in space right now" },
    ar: { units: ["يوم", "ساعة", "دقيقة", "ثانية"], kmh: "كم/س", km: "كم", day: "تحلّق الآن فوق جانب النهار", night: "تحلّق الآن فوق جانب الليل", height: "الارتفاع", iss: "ISS", pad: "إطلاق", soon: "حان الإطلاق!", noLaunch: "في انتظار الجدول", local: "بتوقيتك", people: "أشخاص في الفضاء الآن" }
  };
  const t = texts[lang] || texts.en;

  async function getJson(url, ttl) {
    const key = `oa-home:${url}`;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (saved && Date.now() - saved.time < ttl) return saved.data;
    try {
      const response = await fetch(url, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      try { localStorage.setItem(key, JSON.stringify({ time: Date.now(), data })); } catch {}
      return data;
    } catch (error) {
      if (saved) return saved.data;
      throw error;
    }
  }

  /* ───── where the Sun is ───── */
  const rad = Math.PI / 180;
  function sunPoint(date) {
    const d = date.getTime() / 86400000 - 10957.5;
    const g = (357.529 + 0.98560028 * d) * rad;
    const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad;
    const gmst = (18.697374558 + 24.06570982441908 * d) * 15;
    const lon = ((ra - gmst) % 360 + 540) % 360 - 180;
    return { lat: Math.asin(Math.sin(e) * Math.sin(L)) / rad, lon };
  }
  const isDay = (lat, lon, sun) => Math.sin(lat * rad) * Math.sin(sun.lat * rad) + Math.cos(lat * rad) * Math.cos(sun.lat * rad) * Math.cos((lon - sun.lon) * rad) > 0;

  /* Outline of the area where the Sun is more than `below` degrees under the horizon. */
  function nightPath(sun, below) {
    const dec = sun.lat * rad, h0 = Math.sin(-below * rad);
    const columns = [];
    for (let x = 0; x <= 360; x += 3) {
      const H = (x - 180 - sun.lon) * rad;
      let from = null, to = null;
      for (let lat = -90; lat <= 90; lat += 1) {
        const up = Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(H);
        if (up < h0) { if (from === null) from = lat; to = lat; }
      }
      columns.push([x, from, to]);
    }
    let path = "", run = [];
    const flush = () => {
      if (run.length > 1) path += "M" + run.map(([x, , to]) => `${x} ${90 - to}`).join("L") + "L" + run.slice().reverse().map(([x, from]) => `${x} ${90 - from}`).join("L") + "Z";
      run = [];
    };
    columns.forEach(c => { if (c[1] === null) flush(); else run.push(c); });
    flush();
    return path;
  }

  /* ───── the live map ───── */
  function initMap() {
    const host = byId("liveMap");
    if (!host) return;
    const centre = { tr: 35, ru: 60, ar: 45, en: 0 }[lang] ?? 0;
    const turkey = lang === "tr" ? `<path class="oag-tr" d="${TURKEY}"/>` : "";
    let grid = "";
    for (let x = 0; x < 360; x += 30) grid += `M${x} 0V180`;
    for (let y = 30; y < 180; y += 30) grid += `M0 ${y}H360`;
    host.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><g id="oaWorld"><image href="/assets/images/orbital-atlas/world-map.svg" width="360" height="180" preserveAspectRatio="none"/>${turkey}<path class="oag-grid" d="${grid}"/><path class="oag-dusk" id="oaDusk"/><path class="oag-night" id="oaNight"/><path class="oag-track oag-past" id="oaPast"/><path class="oag-track oag-next" id="oaNext"/></g></defs>
      <use href="#oaWorld" x="-360"/><use href="#oaWorld"/><use href="#oaWorld" x="360"/>
    </svg>`);
    const svg = host.querySelector("svg");
    const issPin = byId("pinIss"), padPin = byId("pinPad");
    let track = [], fixed = null, pad = null, view = { x: 0, w: 360, y: 0, h: 180 };

    function issNow() {
      const now = Date.now();
      for (let i = 1; i < track.length; i++) {
        const a = track[i - 1], b = track[i];
        if (a.ms <= now && now <= b.ms) {
          const k = (now - a.ms) / (b.ms - a.ms || 1);
          let dl = b.longitude - a.longitude;
          if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
          return { lat: a.latitude + (b.latitude - a.latitude) * k, lon: ((a.longitude + dl * k + 540) % 360) - 180, altitude: a.altitudeKm ?? fixed?.altitude, velocity: fixed?.velocity };
        }
      }
      return fixed;
    }

    function place(pin, lat, lon) {
      const x = ((lon + 180 - view.x) % 360 + 360) % 360, y = 90 - lat;
      const fx = x / view.w, fy = (y - view.y) / view.h;
      const visible = fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1;
      pin.style.visibility = visible ? "visible" : "hidden";
      pin.style.setProperty("--x", `${(fx * 100).toFixed(2)}%`);
      pin.style.setProperty("--y", `${(fy * 100).toFixed(2)}%`);
      pin.classList.toggle("is-flipped", fx > 0.68);
    }

    function frame() {
      const box = host.getBoundingClientRect();
      if (!box.width) return;
      const ratio = box.width / box.height;
      const w = Math.min(360, 180 * ratio), h = w / ratio;
      const iss = issNow();
      /* a narrow screen follows the station, a wide one keeps the reader's part of the world in the middle */
      const mid = w < 330 && iss ? iss.lon : centre;
      view = { x: ((mid + 180 - w / 2) % 360 + 360) % 360, w, h, y: (180 - h) * 0.3 };
      svg.setAttribute("viewBox", `${view.x.toFixed(2)} ${view.y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
      if (iss) place(issPin, iss.lat, iss.lon); else issPin.style.visibility = "hidden";
      if (pad) place(padPin, pad.lat, pad.lon); else padPin.style.visibility = "hidden";
      if (iss) {
        const sun = sunPoint(new Date());
        const speed = byId("issSpeedNow"), line = byId("issLine");
        if (speed && iss.velocity) speed.textContent = `${new Intl.NumberFormat(locale).format(Math.round(iss.velocity / 10) * 10)} ${t.kmh}`;
        if (line) line.textContent = `${isDay(iss.lat, iss.lon, sun) ? t.day : t.night}${iss.altitude ? `, ${t.height} ${Math.round(iss.altitude)} ${t.km}` : ""}`;
      }
    }

    function drawSky() {
      const sun = sunPoint(new Date());
      byId("oaNight").setAttribute("d", nightPath(sun, 6));
      byId("oaDusk").setAttribute("d", nightPath(sun, 0));
    }

    function drawTrack() {
      const now = Date.now();
      const line = points => {
        /* keep x continuous over the date line; the three world copies wrap it back into view */
        let d = "", last = null;
        points.forEach(p => {
          let x = p.longitude + 180;
          const y = 90 - p.latitude;
          if (last !== null) x += Math.round((last - x) / 360) * 360;
          d += `${last === null ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
          last = x;
        });
        return d;
      };
      byId("oaPast").setAttribute("d", line(track.filter(p => p.ms <= now && p.ms > now - 50 * 60000)));
      byId("oaNext").setAttribute("d", line(track.filter(p => p.ms > now - 60000 && p.ms < now + 75 * 60000)));
    }

    async function loadTrack() {
      try {
        const data = await getJson(`${api}/iss-track?window=90&step=60`, 10 * 60000);
        track = (data.points || []).map(p => ({ ...p, ms: Date.parse(p.time) }));
        drawTrack(); frame();
      } catch (error) { console.warn("[Orbital Atlas] ISS track unavailable", error); }
    }

    getJson(`${api}/overview`, 30000).then(data => {
      const iss = data.iss;
      if (iss) fixed = { lat: iss.latitude, lon: iss.longitude, altitude: iss.altitude, velocity: iss.velocity };
      frame();
    }).catch(() => {});

    window.addEventListener("orbital:next-launch", event => { pad = event.detail; frame(); });
    window.addEventListener("resize", frame, { passive: true });
    drawSky(); frame(); loadTrack();
    setInterval(frame, 1000);
    setInterval(() => { drawSky(); drawTrack(); }, 30000);
    setInterval(loadTrack, 10 * 60000);
  }

  /* ───── next launch ───── */
  function initLaunch() {
    const name = byId("nextName");
    if (!name) return;
    let net = 0;
    const tick = () => {
      const box = byId("nextCount");
      if (!net) return;
      let left = Math.floor((net - Date.now()) / 1000);
      if (left <= 0) { box.innerHTML = `<span>${esc(t.soon)}</span>`; return; }
      const parts = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
      box.innerHTML = parts.map((v, i) => `<span><b>${String(v).padStart(2, "0")}</b><em>${esc(t.units[i])}</em></span>`).join("");
    };
    const show = launch => {
      name.textContent = launch.name;
      net = Date.parse(launch.net) || 0;
      byId("nextMeta").textContent = net ? `${new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(net)} (${t.local})` : "";
      if (launch.pad) window.dispatchEvent(new CustomEvent("orbital:next-launch", { detail: launch.pad }));
      tick();
    };
    const upcoming = list => list.find(x => Date.parse(x.net) > Date.now() - 600000);
    getJson(`${api}/ll2/launches/upcoming/?limit=6&mode=normal&ordering=net`, 10 * 60000).then(data => {
      const item = upcoming(data.results || []);
      if (!item) throw new Error("empty");
      const lat = Number(item.pad?.latitude), lon = Number(item.pad?.longitude);
      show({ name: item.name, net: item.net, pad: Number.isFinite(lat) && Number.isFinite(lon) && item.pad?.latitude !== null ? { lat, lon } : null });
    }).catch(() => getJson(`${api}/overview`, 30000).then(data => {
      const item = upcoming(data.launches || []);
      if (item) show({ name: item.name, net: item.net }); else name.textContent = t.noLaunch;
    }).catch(() => { name.textContent = t.noLaunch; }));
    setInterval(tick, 1000);
  }

  /* ───── people in space ───── */
  function initCrew() {
    const crew = window.ORBITAL_CREW;
    if (!crew) return;
    const people = crew.missions.flatMap(m => m.members);
    const count = byId("crewCount");
    if (count) count.textContent = String(people.length);
    const faces = byId("crewFaces");
    if (faces) {
      const withPhoto = people.filter(p => p.image).slice(0, 3);
      faces.innerHTML = withPhoto.map(p => `<img src="${esc(p.image)}" alt="">`).join("") + `<i>+${people.length - withPhoto.length}</i>`;
    }
  }

  /* ───── missions ───── */
  const missions = {
    ru: {
      open: "Посмотреть в атласе", done: "Миссия выполнена! Теперь вы", right: "Верно!", wrong: "Пока нет. Откройте атлас и проверьте.", next: "Следующий шаг",
      list: [
        { id: "mars", short: "Марс", name: "Гора-великан", badge: "исследователь Марса", steps: [
          { tab: "Найти гору", title: "Найдите Olympus Mons", text: "Это огромный вулкан на Марсе. Его высота около 22 км, примерно в два с половиной раза выше Эвереста.", q: "Что означает слово Mons в названии?", a: ["Гора", "Кратер", "Долина"], why: "Mons — это гора. Так её обозначают в каталоге названий IAU." },
          { tab: "Измерить", title: "Измерьте великана", text: "Откройте карточку горы в атласе и найдите строку «Диаметр».", q: "Какой диаметр у Olympus Mons?", a: ["648 км", "84 км", "6 480 км"], why: "648 км: почти как от Москвы до Санкт-Петербурга." },
          { tab: "Координаты", title: "Прочитайте координаты", text: "Широта показывает, насколько точка севернее или южнее экватора. Центр горы: 18,4° широты и 226° восточной долготы.", q: "В каком полушарии находится вершина?", a: ["В северном", "В южном", "Точно на экваторе"], why: "18,4° северной широты, значит, это северное полушарие." } ] },
        { id: "moon", short: "Луна", name: "След удара", badge: "исследователь Луны", steps: [
          { tab: "Найти Tycho", title: "Найдите Tycho", text: "От Tycho расходятся светлые лучи, в полнолуние их видно даже в бинокль. Он назван в честь астронома Тихо Браге.", q: "Что такое Tycho?", a: ["Кратер", "Гора", "Море"], why: "Это кратер: яма от удара большого космического камня." },
          { tab: "Измерить", title: "Измерьте кратер", text: "Найдите в карточке кратера его диаметр.", q: "Сколько примерно километров в поперечнике?", a: ["85 км", "8 км", "850 км"], why: "85,29 км: внутри поместился бы большой город." },
          { tab: "Долгота", title: "Загадка долготы", text: "Долготу считают двумя способами: от 0° до 360° на восток или от −180° до +180°. Долгота Tycho в атласе: 348,8° восточной.", q: "Какая запись означает то же самое?", a: ["−11,2°", "+11,2°", "−168,8°"], why: "360 − 348,8 = 11,2, и это к западу, поэтому −11,2°." } ] },
        { id: "venus", short: "Венера", name: "Корона Венеры", badge: "исследователь Венеры", steps: [
          { tab: "Найти Haumea", title: "Найдите Haumea Corona", text: "На Венере есть большие кольцевые структуры. Их подняло горячее вещество из глубины планеты.", q: "Что означает слово Corona?", a: ["Венец, кольцо", "Кратер", "Река"], why: "Corona по-латыни венец: такие структуры похожи на кольцо." },
          { tab: "Измерить", title: "Измерьте кольцо", text: "Найдите диаметр в карточке атласа.", q: "Какой диаметр у Haumea Corona?", a: ["375 км", "37 км", "3 750 км"], why: "Верно, 375 км." },
          { tab: "Имя", title: "Откуда имя?", text: "Все названия на Венере проверяет Международный астрономический союз. Это имя утвердили в 1994 году. Откройте карточку и найдите происхождение названия.", q: "В честь кого названа корона?", a: ["Полинезийской богини плодородия", "Известного астронома", "Города на Земле"], why: "Хаумеа — богиня плодородия из полинезийских мифов." } ] }
      ] },
    tr: {
      open: "Atlasta bak", done: "Görev tamam! Artık sen bir", right: "Doğru!", wrong: "Henüz değil. Atlası aç ve kontrol et.", next: "Sonraki adım",
      list: [
        { id: "mars", short: "Mars", name: "Dev dağ", badge: "Mars kâşifisin", steps: [
          { tab: "Dağı bul", title: "Olympus Mons'u bul", text: "Mars'taki dev bir yanardağ. Yüksekliği yaklaşık 22 km, yani Everest'in yaklaşık iki buçuk katı.", q: "Adındaki “Mons” ne demek?", a: ["Dağ", "Krater", "Vadi"], why: "Mons dağ demek. IAU ad kataloğunda dağlar böyle geçer." },
          { tab: "Ölç", title: "Devi ölç", text: "Atlasta dağın kartını aç ve “Çap” satırını bul.", q: "Olympus Mons'un çapı kaç kilometre?", a: ["648 km", "84 km", "6.480 km"], why: "648 km: neredeyse İstanbul ile Adana arası kadar." },
          { tab: "Koordinat", title: "Koordinatı oku", text: "Enlem, bir noktanın ekvatorun ne kadar kuzeyinde ya da güneyinde olduğunu söyler. Dağın merkezi: 18,4° enlem, 226° doğu boylamı.", q: "Zirve hangi yarımkürede?", a: ["Kuzey yarımkürede", "Güney yarımkürede", "Tam ekvatorda"], why: "18,4° kuzey enlemi, yani kuzey yarımküre." } ] },
        { id: "moon", short: "Ay", name: "Çarpma izi", badge: "Ay kâşifisin", steps: [
          { tab: "Tycho'yu bul", title: "Tycho'yu bul", text: "Tycho'dan parlak ışınlar yayılır; dolunayda dürbünle bile görülür. Adını astronom Tycho Brahe'den alır.", q: "Tycho nedir?", a: ["Krater", "Dağ", "Deniz"], why: "Bir krater: büyük bir uzay taşının çarpmasıyla açılan çukur." },
          { tab: "Ölç", title: "Krateri ölç", text: "Kraterin kartında çapını bul.", q: "Çapı yaklaşık kaç kilometre?", a: ["85 km", "8 km", "850 km"], why: "85,29 km: içine büyük bir şehir sığar." },
          { tab: "Boylam", title: "Boylam bilmecesi", text: "Boylam iki şekilde sayılır: doğuya doğru 0°–360° ya da −180° ile +180° arası. Tycho'nun atlastaki boylamı 348,8° doğu.", q: "Hangisi aynı yeri anlatır?", a: ["−11,2°", "+11,2°", "−168,8°"], why: "360 − 348,8 = 11,2 ve batıya doğru olduğu için −11,2°." } ] },
        { id: "venus", short: "Venüs", name: "Venüs'ün tacı", badge: "Venüs kâşifisin", steps: [
          { tab: "Haumea'yı bul", title: "Haumea Corona'yı bul", text: "Venüs'te halka biçiminde dev yapılar var. Gezegenin derinlerinden yükselen sıcak madde onları oluşturdu.", q: "“Corona” ne demek?", a: ["Taç, halka", "Krater", "Nehir"], why: "Corona Latincede taç demek: bu yapılar halkaya benzer." },
          { tab: "Ölç", title: "Halkayı ölç", text: "Atlas kartında çapı bul.", q: "Haumea Corona'nın çapı kaç kilometre?", a: ["375 km", "37 km", "3.750 km"], why: "Doğru, 375 km." },
          { tab: "Ad", title: "Adı nereden geliyor?", text: "Venüs'teki her adı Uluslararası Astronomi Birliği onaylar. Bu ad 1994'te kabul edildi. Kartı aç ve adın kökenine bak.", q: "Corona adını kimden alıyor?", a: ["Polinezya bereket tanrıçasından", "Ünlü bir astronomdan", "Dünya'daki bir şehirden"], why: "Haumea, Polinezya mitolojisinde bereket tanrıçasıdır." } ] }
      ] },
    ar: {
      open: "انظر في الأطلس", done: "اكتملت المهمة! أنت الآن", right: "صحيح!", wrong: "ليس بعد. افتح الأطلس وتحقق.", next: "الخطوة التالية",
      list: [
        { id: "mars", short: "المريخ", name: "الجبل العملاق", badge: "مستكشف المريخ", steps: [
          { tab: "اعثر عليه", title: "اعثر على Olympus Mons", text: "بركان عملاق على المريخ. يبلغ ارتفاعه نحو 22 كم، أي ما يقارب ضعفين ونصف ارتفاع إيفرست.", q: "ماذا تعني كلمة «Mons» في اسمه؟", a: ["جبل", "فوهة", "وادٍ"], why: "‏Mons تعني الجبل، وهكذا تُسمّى الجبال في قائمة أسماء الاتحاد الفلكي الدولي." },
          { tab: "قِس", title: "قِس العملاق", text: "افتح بطاقة الجبل في الأطلس وابحث عن القطر.", q: "كم يبلغ قطر Olympus Mons؟", a: ["648 كم", "84 كم", "6480 كم"], why: "648 كم: أبعد من المسافة بين القاهرة والأقصر." },
          { tab: "الإحداثيات", title: "اقرأ الإحداثيات", text: "يخبرك خط العرض كم يبعد المكان شمال خط الاستواء أو جنوبه. مركز الجبل: خط العرض 18.4° وخط الطول 226° شرقًا.", q: "في أي نصف من الكوكب تقع القمة؟", a: ["النصف الشمالي", "النصف الجنوبي", "على خط الاستواء تمامًا"], why: "18.4° شمالًا، إذن هي في النصف الشمالي." } ] },
        { id: "moon", short: "القمر", name: "أثر الاصطدام", badge: "مستكشف القمر", steps: [
          { tab: "اعثر على Tycho", title: "اعثر على Tycho", text: "تنطلق من Tycho أشعة ساطعة يمكن رؤيتها بالمنظار عند اكتمال القمر. سُمّي على اسم الفلكي تيخو براهي.", q: "ما هو Tycho؟", a: ["فوهة", "جبل", "بحر"], why: "إنه فوهة: حفرة صنعها اصطدام صخرة فضائية كبيرة." },
          { tab: "قِس", title: "قِس الفوهة", text: "ابحث عن القطر في بطاقة الفوهة.", q: "كم يبلغ عرضها تقريبًا؟", a: ["85 كم", "8 كم", "850 كم"], why: "85.29 كم: تتسع لمدينة كبيرة." },
          { tab: "خط الطول", title: "لغز خط الطول", text: "يُعدّ خط الطول بطريقتين: من 0° إلى 360° نحو الشرق، أو من \u200e−180° إلى \u200e+180°. يعطي الأطلس Tycho القيمة 348.8° شرقًا.", q: "أي قيمة تدل على المكان نفسه؟", a: ["\u200e−11.2°", "\u200e+11.2°", "\u200e−168.8°"], why: "360 − 348.8 = 11.2، والاتجاه نحو الغرب، إذن \u200e−11.2°." } ] },
        { id: "venus", short: "الزهرة", name: "تاج الزهرة", badge: "مستكشف الزهرة", steps: [
          { tab: "اعثر على Haumea", title: "اعثر على Haumea Corona", text: "على الزهرة تراكيب ضخمة على شكل حلقات، صنعتها مواد ساخنة صعدت من أعماق الكوكب.", q: "ماذا تعني كلمة «Corona»؟", a: ["تاج أو حلقة", "فوهة", "نهر"], why: "‏Corona في اللاتينية تعني التاج، وهذه التراكيب تشبه الحلقات." },
          { tab: "قِس", title: "قِس الحلقة", text: "ابحث عن القطر في بطاقة الأطلس.", q: "كم يبلغ قطر Haumea Corona؟", a: ["375 كم", "37 كم", "3750 كم"], why: "صحيح، 375 كم." },
          { tab: "الاسم", title: "من أين جاء الاسم؟", text: "يعتمد الاتحاد الفلكي الدولي كل اسم على الزهرة، وقد اعتُمد هذا الاسم عام 1994. افتح البطاقة وتحقق من أصل الاسم.", q: "على اسم مَن سُمّيت هذه الحلقة؟", a: ["إلهة خصوبة بولينيزية", "عالم فلك مشهور", "مدينة على الأرض"], why: "هاوميا هي إلهة الخصوبة في الأساطير البولينيزية." } ] }
      ] },
    en: {
      open: "Look in the atlas", done: "Mission complete! You are now a", right: "Correct!", wrong: "Not yet. Open the atlas and check.", next: "Next step",
      list: [
        { id: "mars", short: "Mars", name: "Giant mountain", badge: "Mars explorer", steps: [
          { tab: "Find it", title: "Find Olympus Mons", text: "A giant volcano on Mars. It is about 22 km high, roughly two and a half times the height of Everest.", q: "What does “Mons” in its name mean?", a: ["Mountain", "Crater", "Valley"], why: "Mons means mountain. That is how the IAU name list marks mountains." },
          { tab: "Measure", title: "Measure the giant", text: "Open the mountain's card in the atlas and find the diameter.", q: "How wide is Olympus Mons?", a: ["648 km", "84 km", "6,480 km"], why: "648 km: farther than London to Glasgow." },
          { tab: "Coordinates", title: "Read the coordinates", text: "Latitude tells you how far north or south of the equator a place is. The centre of the mountain: 18.4° latitude, 226° east longitude.", q: "Which hemisphere is the summit in?", a: ["Northern", "Southern", "Right on the equator"], why: "18.4° north, so it is in the northern hemisphere." } ] },
        { id: "moon", short: "Moon", name: "Impact mark", badge: "Moon explorer", steps: [
          { tab: "Find Tycho", title: "Find Tycho", text: "Bright rays spread out from Tycho; at full moon you can see them with binoculars. It is named after the astronomer Tycho Brahe.", q: "What is Tycho?", a: ["A crater", "A mountain", "A sea"], why: "It is a crater: a hole made when a large space rock hit." },
          { tab: "Measure", title: "Measure the crater", text: "Find the diameter on the crater's card.", q: "About how many kilometres across is it?", a: ["85 km", "8 km", "850 km"], why: "85.29 km: a big city would fit inside." },
          { tab: "Longitude", title: "A longitude puzzle", text: "Longitude can be counted two ways: 0° to 360° eastwards, or −180° to +180°. The atlas gives Tycho 348.8° east.", q: "Which one means the same place?", a: ["−11.2°", "+11.2°", "−168.8°"], why: "360 − 348.8 = 11.2, and it is to the west, so −11.2°." } ] },
        { id: "venus", short: "Venus", name: "Crown of Venus", badge: "Venus explorer", steps: [
          { tab: "Find Haumea", title: "Find Haumea Corona", text: "Venus has huge ring-shaped structures. Hot material rising from deep inside the planet made them.", q: "What does “Corona” mean?", a: ["Crown, ring", "Crater", "River"], why: "Corona is Latin for crown: these structures look like rings." },
          { tab: "Measure", title: "Measure the ring", text: "Find the diameter on the atlas card.", q: "How wide is Haumea Corona?", a: ["375 km", "37 km", "3,750 km"], why: "Right, 375 km." },
          { tab: "Name", title: "Where is the name from?", text: "The International Astronomical Union approves every name on Venus. This one was adopted in 1994. Open the card and check the name's origin.", q: "Who is the corona named after?", a: ["A Polynesian fertility goddess", "A famous astronomer", "A city on Earth"], why: "Haumea is a fertility goddess in Polynesian myth." } ] }
      ] }
  };

  function initMissions() {
    const host = byId("missionHost");
    if (!host) return;
    const m = missions[lang] || missions.en;
    const look = {
      mars: { c: "var(--coral)", ball: 'url("/assets/images/orbital-planets/mars.webp")', atlas: "body=mars&feature=4453" },
      moon: { c: "var(--sky)", ball: "radial-gradient(circle at 34% 34%, #8d93a6 0 9%, transparent 10%), radial-gradient(circle at 63% 62%, #959bae 0 13%, transparent 14%), radial-gradient(circle at 68% 30%, #9aa0b2 0 6%, transparent 7%), radial-gradient(circle, #e4e7ef, #aeb4c4)", atlas: "body=moon&feature=6163" },
      venus: { c: "var(--sun)", ball: 'url("/assets/images/orbital-planets/venus.webp")', atlas: "body=venus&feature=2386" }
    };
    const wanted = new URL(location.href).searchParams.get("learn");
    let done = {};
    try { done = JSON.parse(localStorage.getItem("oa-missions-v1")) || {}; } catch {}
    const stepsDone = id => new Set(Array.isArray(done[id]) ? done[id] : []);
    const firstOpen = id => { const set = stepsDone(id); return [0, 1, 2].find(i => !set.has(i)) ?? 0; };
    let current = look[wanted] ? wanted : "mars", step = firstOpen(current), solved = false;

    const shuffle = id => [[1, 0, 2], [0, 2, 1], [2, 1, 0]][id % 3];

    function render(focus) {
      const mission = m.list.find(x => x.id === current);
      const item = mission.steps[step];
      const set = stepsDone(current);
      solved = set.has(step);
      const order = shuffle(step + current.length);
      host.innerHTML = `
        <div class="oa-missions" role="tablist">${m.list.map(x => `<button type="button" role="tab" class="oa-mission${x.id === current ? " is-active" : ""}" style="--c:${look[x.id].c}" aria-selected="${x.id === current}" data-mission="${x.id}"><i class="oa-mission__ball" style='--ball:${look[x.id].ball}'></i><span><b>${esc(x.short)}</b><span>${esc(x.name)}, ${stepsDone(x.id).size}/3</span></span></button>`).join("")}</div>
        <div class="oa-quest" style="--c:${look[current].c}">
          <ol>${mission.steps.map((s, i) => `<li><button type="button" class="${set.has(i) ? "is-done" : ""}" data-step="${i}"${i === step ? ' aria-current="step"' : ""}><i>${set.has(i) ? "✓" : i + 1}</i>${esc(s.tab)}</button></li>`).join("")}</ol>
          <div class="oa-quest__body">
            <h3>${esc(item.title)}</h3>
            <p>${esc(item.text)}</p>
            <div class="oa-actions"><a class="oa-button" href="${prefix}/orbital-solar-system.html?${look[current].atlas}#worldAtlas">${esc(m.open)}</a></div>
            <p class="oa-quest__q">${esc(item.q)}</p>
            <div class="oa-answers">${order.map(i => `<button type="button" data-answer="${i}"${solved && i === 0 ? ' class="is-right"' : ""}>${esc(item.a[i])}</button>`).join("")}</div>
            <p class="oa-quest__feedback" role="status">${solved ? `${esc(m.right)} ${esc(item.why)}` : ""}</p>
            ${solved && set.size < 3 ? `<div class="oa-actions"><button type="button" class="oa-button oa-button--primary" data-next>${esc(m.next)}</button></div>` : ""}
            ${set.size === 3 ? `<div class="oa-quest__badge"><i class="oa-ico oa-ico--crew"></i><span>${esc(m.done)} ${esc(mission.badge)}</span></div>` : ""}
          </div>
        </div>`;
      if (focus) host.querySelector(focus)?.focus({ preventScroll: true });
    }

    host.addEventListener("click", event => {
      const tab = event.target.closest("[data-mission]");
      const pick = event.target.closest("[data-step]");
      const answer = event.target.closest("[data-answer]");
      if (tab) {
        current = tab.dataset.mission; step = firstOpen(current);
        const url = new URL(location.href); url.searchParams.set("learn", current); history.replaceState(history.state, "", url);
        render(`[data-mission="${current}"]`);
      } else if (pick) {
        step = Number(pick.dataset.step); render(`[data-step="${step}"]`);
      } else if (event.target.closest("[data-next]")) {
        step = firstOpen(current); render(`[data-step="${step}"]`);
      } else if (answer && !solved) {
        if (answer.dataset.answer === "0") {
          done[current] = [...stepsDone(current).add(step)];
          try { localStorage.setItem("oa-missions-v1", JSON.stringify(done)); } catch {}
          render("[data-next]");
        } else {
          answer.classList.add("is-wrong"); answer.disabled = true;
          host.querySelector(".oa-quest__feedback").textContent = m.wrong;
        }
      }
    });
    render();
    /* a shared link such as ?learn=mars should land on the mission itself */
    if (look[wanted]) setTimeout(() => byId("orbitalLearning")?.scrollIntoView({ block: "start" }), 450);
  }

  const TURKEY = "M221.5 48.5L222.8 48.4L223.6 49.1L223.7 49.9L224.8 50.3L224.6 50.2L224.4 50.6L224.0 50.6L224.5 51.7L224.2 52.1L224.6 52.3L224.8 52.9L224.3 53.0L224.1 52.7L222.8 52.6L222.5 52.9L222.2 52.7L220.7 52.9L219.4 53.3L218.2 53.1L217.4 53.4L216.7 53.2L216.6 53.8L216.2 54.2L215.9 54.1L215.8 53.7L216.2 53.3L216.0 53.1L215.4 53.4L214.7 53.2L213.7 53.8L212.8 54.0L211.0 53.2L210.6 53.2L210.4 53.7L209.7 53.8L209.0 53.3L207.5 53.3L208.2 53.0L207.3 53.0L207.5 52.8L207.1 52.3L207.2 52.0L206.3 51.7L206.4 51.4L206.7 51.7L207.1 51.5L206.8 51.3L207.0 51.1L206.7 50.7L206.9 50.4L206.1 50.5L206.2 50.0L206.7 49.6L209.0 49.6L208.8 49.5L209.8 49.3L209.1 49.1L209.1 48.8L211.3 48.9L213.4 48.0L215.0 47.9L215.3 48.3L216.1 48.3L216.4 48.7L218.4 49.1L219.4 48.9L220.3 49.0L221.5 48.5ZM208.0 48.0L208.2 48.4L209.1 48.8L209.0 49.0L207.5 49.0L206.2 49.9L206.8 49.4L206.1 49.4L206.3 49.0L206.6 48.6L206.3 48.3L206.6 48.1L208.0 48.0Z";

  initCrew(); initMap(); initLaunch(); initMissions();
})();
