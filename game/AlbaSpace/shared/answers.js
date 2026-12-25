/* Alba Space Academy: answer checking shared by the solo mission (browser) and the class backend (Worker). */
export function normalizeAnswer(value) {
  return String(value ?? "").trim().toLowerCase().replace(/ё/g, "е").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`´]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
}
const digits = text => (text.match(/\d+[a-zа-я]?/gu) || []).join(" ").replace(/а/g, "a").replace(/в/g, "b");

/* One slip = a missing, extra, wrong or swapped letter. */
function slips(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

/* Spelling slips are forgiven, a different thing is not: numbers must be exact (Türksat 5A is not Türksat 6A) and short words must be nearly exact. */
export function textMatches(value, accepted = []) {
  const given = normalizeAnswer(value);
  if (!given) return false;
  return accepted.some(answer => {
    const expected = normalizeAnswer(answer);
    if (!expected) return false;
    if (digits(given) !== digits(expected)) return false;
    const a = given.replace(/\s/g, ""), b = expected.replace(/\s/g, "");
    if (a === b) return true;
    const n = slips(a, b);
    if (b.length <= 3) return false;
    if (b.length <= 5) return n === 1 && (a.length !== b.length || [...a].sort().join("") === [...b].sort().join(""));
    return n <= (b.length <= 8 ? 1 : b.length <= 14 ? 2 : 3);
  });
}

export function shuffled(length, random = Math.random) {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}
