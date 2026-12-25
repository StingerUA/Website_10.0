/* Alba Space Academy, class mode: one way to show a question to the player, the teacher and the projector. */
(() => {
  const raw = String(document.documentElement.lang || "ru").toLowerCase();
  const LANG = raw.startsWith("tr") ? "tr" : raw.startsWith("en") ? "en" : "ru";
  const C = {
    tr: { wait: "Soru bekleniyor…", accepted: "Yanıtın kaydedildi", yours: "Yanıtın", others: "Diğer oyuncular bekleniyor.", send: "Yanıtla", type: "Yanıtını yaz", less: "Azalt", more: "Artır", age: "Yaş grubu", ages: { "6-8": ["6–8 yaş", "Resimli, kolay sorular. Yazı yazmak gerekmez."], "9-12": ["9–12 yaş", "Daha zor sorular. Bazılarının yanıtı yazılır."], ALL: ["Karışık", "Her iki yaş grubundan sorular."] } },
    en: { wait: "Waiting for a question…", accepted: "Your answer is saved", yours: "Your answer", others: "Waiting for the other players.", send: "Answer", type: "Type your answer", less: "Less", more: "More", age: "Age group", ages: { "6-8": ["Ages 6–8", "Easy questions with pictures. No typing."], "9-12": ["Ages 9–12", "Harder questions. Some answers are typed."], ALL: ["Mixed", "Questions for both age groups."] } },
    ru: { wait: "Ждём вопрос…", accepted: "Ответ принят", yours: "Твой ответ", others: "Ждём остальных игроков.", send: "Ответить", type: "Напиши ответ", less: "Меньше", more: "Больше", age: "Возраст", ages: { "6-8": ["6–8 лет", "Лёгкие вопросы с картинками. Печатать не нужно."], "9-12": ["9–12 лет", "Вопросы посложнее. Иногда ответ надо напечатать."], ALL: ["Смешанный", "Вопросы для обоих возрастов."] } }
  }[LANG];
  const esc = value => AlbaGame.esc(value);
  const year = q => q.min > 1900 && q.max < 2100;
  const number = (q, v) => `${year(q) ? v : new Intl.NumberFormat(LANG).format(v)}${q.unit ? ` ${q.unit}` : ""}`;
  const picture = q => q?.image && !q.optionImages ? `<div class="cq-pic"><img src="${esc(q.image)}" alt=""></div>` : "";
  const option = (q, i, extra = "") => `${q.optionImages ? `<img src="${esc(q.optionImages[i])}" alt="">` : ""}<span>${esc(q.options[i])}</span>${extra}`;

  /* The options as plain cards: for the teacher and the projector. right = the answer to mark once it is known. */
  function list(q, right = null) {
    if (!Array.isArray(q?.options)) return "";
    return `<div class="cq-options ${q.optionImages ? "cq-pics" : ""} ${q.options.length === 2 ? "cq-two" : ""} cq-view">${q.options.map((text, i) => `<div class="${right === null ? "" : text === right ? "cq-right" : "cq-idle"}">${option(q, i)}</div>`).join("")}</div>`;
  }

  /* What the player taps, drags or types. The answer field keeps the id "answer", so drafts survive a redraw. */
  function form(q, draft, player) {
    if (player.answered) return `<div class="notice cq-done"><strong>🔒 ${C.accepted}</strong><p>${C.yours}: <b>${esc(player.lastAnswer ?? draft ?? "—")}</b></p><p class="muted">${C.others}</p></div>`;
    if (Array.isArray(q.options)) return `<div class="cq-options ${q.optionImages ? "cq-pics" : ""} ${q.options.length === 2 ? "cq-two" : ""}">${q.options.map((_, i) => `<button type="button" data-option="${i}">${option(q, i)}</button>`).join("")}</div>`;
    if (q.type === "NUMBER" && Number.isFinite(q.min) && Number.isFinite(q.max)) {
      const middle = q.min + Math.round((q.max - q.min) / 2 / q.step) * q.step;
      return `<div class="cq-dial"><output id="cqValue"></output><div><button type="button" id="cqLess" aria-label="${C.less}">−</button><input id="answer" type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${draft === "" ? middle : esc(draft)}" aria-label="${esc(q.text)}"><button type="button" id="cqMore" aria-label="${C.more}">+</button></div></div><button id="submit" class="btn primary" style="width:100%">${C.send}</button>`;
    }
    return `<input id="answer" class="input" ${q.type === "NUMBER" ? 'inputmode="decimal"' : ""} value="${esc(draft)}" autocomplete="off" spellcheck="false" maxlength="60" placeholder="${C.type}">${q.unit ? `<p class="muted">${esc(q.unit)}</p>` : ""}<button id="submit" class="btn primary" style="width:100%">${C.send}</button>`;
  }
  function bind(q, onDraft, onSubmit) {
    const options = [...document.querySelectorAll("[data-option]")];
    options.forEach(button => button.addEventListener("click", () => { options.forEach(other => { other.disabled = true; }); button.classList.add("cq-chosen"); Promise.resolve(onSubmit(Number(button.dataset.option))).finally(() => options.forEach(other => { other.disabled = false; })); }));
    const input = document.getElementById("answer"), send = document.getElementById("submit");
    if (!input || !send) return;
    const range = input.type === "range", draw = () => { onDraft(input.value); if (range) document.getElementById("cqValue").textContent = number(q, Number(input.value)); };
    input.addEventListener("input", draw);
    if (range) { draw(); document.getElementById("cqLess").onclick = () => { input.stepDown(); draw(); }; document.getElementById("cqMore").onclick = () => { input.stepUp(); draw(); }; }
    else { input.addEventListener("keydown", event => { if (event.key === "Enter") send.click(); }); if (matchMedia("(hover:hover)").matches) input.focus(); }
    send.onclick = () => { onDraft(input.value); onSubmit(input.value); };
  }
  function agePicker(selected = "9-12") {
    return `<fieldset class="cq-ages"><legend class="muted">${C.age}</legend>${Object.entries(C.ages).map(([key, [name, note]]) => `<label><input type="radio" name="ageGroup" value="${key}" ${key === selected ? "checked" : ""}><span><b>${name}</b><small>${note}</small></span></label>`).join("")}</fieldset>`;
  }
  const chosenAge = () => document.querySelector('input[name="ageGroup"]:checked')?.value || "ALL";
  const ageLabel = key => (C.ages[key] || C.ages.ALL)[0];
  const answer = (q, value) => q?.type === "NUMBER" && Number.isFinite(Number(value)) ? number(q, Number(value)) : String(value ?? "—");
  window.AlbaQuestion = { picture, list, form, bind, answer, agePicker, chosenAge, ageLabel, waiting: C.wait };
})();
