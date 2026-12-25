// Диплом рисуется прямо в браузере: имя никуда не отправляется.
const cache = {};
const img = src => cache[src] || (cache[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
const COL = [['#0f4a45', '#0b1c46', '#7de0a0'], ['#7a2c22', '#2a1038', '#ffb27a'], ['#0d4f8f', '#0a1746', '#9adfff'], ['#4b2f9c', '#160b3e', '#cdb8ff'], ['#2a4a86', '#0c1436', '#9fc4ff']];
let ticket = 0;
export async function drawDiploma(cv, { t, w, name, heroes, lang }) {
  if (!cv) return; const my = ++ticket;
  const [alb, lara, ...hs] = await Promise.all([img('art/albamen.webp'), img('art/lara.webp'), ...heroes.map(h => img(`art/heroes/${h}.webp`)), document.fonts.load('800 60px "Unbounded Alba"', 'АŞı'), document.fonts.load('500 40px "Onest Alba"', 'АŞı')]);
  if (my !== ticket) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, [a, b, c] = COL[w];
  const bg = g.createRadialGradient(W * .5, H * .1, 60, W * .5, H * .5, W * .8); bg.addColorStop(0, a); bg.addColorStop(1, b); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 170; i++) { const x = (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1 * W, y = (Math.sin(i * 47.3) * 24634.6 % 1 + 1) % 1 * H; g.globalAlpha = .25 + (i % 5) * .14; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 1 + i % 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, 46); g.stroke(); g.globalAlpha = .4; g.lineWidth = 2; g.beginPath(); g.roundRect(62, 62, W - 124, H - 124, 34); g.stroke(); g.globalAlpha = 1;
  g.textAlign = 'center'; const fit = (s, max, px, font, weight) => { do g.font = `${weight} ${px}px "${font}"`; while (g.measureText(s).width > max && (px -= 2) > 20); };
  g.fillStyle = c; g.font = '700 34px "Unbounded Alba"'; g.fillText('ALBA SPACE', W / 2, 150);
  g.fillStyle = '#fff'; fit(t.certTitle, W - 260, 64, 'Unbounded Alba', 800); g.fillText(t.certTitle, W / 2, 244);
  g.fillStyle = '#ffd34d'; const who = name.trim() || t.certWho; fit(who, W - 420, 104, 'Unbounded Alba', 800); g.fillText(who, W / 2, 420);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 420, 456); g.lineTo(W / 2 + 420, 456); g.stroke();
  g.fillStyle = '#eef2ff'; g.font = '500 40px "Onest Alba"'; const words = t.certText(t.worlds[w][0]).split(' '); let line = '', y = 530; for (const q of words) { if (g.measureText(line + q).width > 1000) { g.fillText(line.trim(), W / 2, y); y += 54; line = ''; } line += q + ' '; } g.fillText(line.trim(), W / 2, y);
  const put = (i, x, base, h) => { if (!i) return; const k = h / i.height; g.drawImage(i, x - i.width * k / 2, base - h, i.width * k, h); };
  const n = hs.length - 2, list = hs.slice(0, n); // последние два — загрузка шрифтов
  list.forEach((h, i) => { const span = Math.min(190, 860 / Math.max(1, n)); if (h) put(h, W / 2 - 150 + (i - (n - 1) / 2) * span, H - 176 + (i % 2) * 16, Math.min(230, 200 * h.height / Math.max(h.height, h.width * .8))); });
  if (alb) { g.save(); g.beginPath(); g.roundRect(64, 64, W - 128, H - 128, 34); g.clip(); put(alb, W - 200, H + 150, 640); put(lara, W - 372, H + 130, 520); g.restore(); }
  g.textAlign = 'left'; g.fillStyle = c; g.font = '700 30px "Unbounded Alba"'; g.fillText(t.sign, 110, H - 112); g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '500 26px "Onest Alba"'; g.fillText(new Date().toLocaleDateString({ tr: 'tr-TR', en: 'en-GB', ru: 'ru-RU' }[lang]), g.measureText('').width + 110, H - 78);
}
