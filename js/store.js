// Kalıcı durum (localStorage) ve ilerleme mantığı.
const KEY = 'evdespor.v1';
const def = () => ({ v: 1, settings: { weights: [3, 5, 7], rest: 45, voice: true, warmup: true, stretch: true }, prog: {}, log: [] });

function load() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && j.v === 1) return { ...def(), ...j, settings: { ...def().settings, ...j.settings } };
  } catch {}
  return def();
}
export let S = load();
export const save = () => localStorage.setItem(KEY, JSON.stringify(S));
export function replaceAll(obj) {
  if (!obj || obj.v !== 1 || !Array.isArray(obj.log)) throw new Error('Geçersiz yedek dosyası');
  S = { ...def(), ...obj, settings: { ...def().settings, ...obj.settings } }; save();
}
export function resetAll() { S = def(); save(); }

export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayIdx = (d = new Date()) => (d.getDay() + 6) % 7;
export const hasDb = (ex) => ex.equip === 'db' || ex.equip === 'db1';

export function weights() { return [...S.settings.weights].sort((a, b) => a - b); }
function nearest(w) { const ws = weights(); return [...ws].reverse().find((x) => x <= w) ?? ws[0]; }

export function progOf(ex) {
  const p = S.prog[ex.id];
  const base = { w: hasDb(ex) ? nearest(ex.startW) : 0, target: ex.range[0], sets: ex.sets };
  if (!p) return base;
  return { ...base, ...p, w: hasDb(ex) ? nearest(p.w) : 0 };
}

export function fmtTarget(ex, p = progOf(ex)) {
  const n = ex.timed ? `${p.target} sn` : `${p.target}${ex.each ? ' + ' + p.target : ''} tekrar`;
  return `${p.sets} × ${n}${hasDb(ex) ? ` · ${p.w} kg` : ''}`;
}

// Tamamlanan setlere göre bir sonraki seansın hedefini belirler. Notu döndürür.
export function applyProgress(ex, sets) {
  const p = progOf(ex), [lo, hi] = ex.range;
  const step = ex.timed ? 5 : hi - lo >= 8 ? 2 : 1;
  const vals = sets.map((s) => (ex.timed ? s.sec : s.r));
  if (hasDb(ex) && sets.length) {
    const used = sets[sets.length - 1].w;
    if (used !== p.w) { p.w = used; }
  }
  const allHit = vals.length >= p.sets && vals.every((v) => v >= p.target);
  const misses = vals.filter((v) => v < p.target - 2).length;
  const unit = ex.timed ? 'sn' : 'tekrar';
  let note;
  if (allHit) {
    if (p.target < hi) { p.target = Math.min(hi, p.target + step); note = `Hedef yükseldi: ${p.target} ${unit}`; }
    else {
      const up = hasDb(ex) ? weights().find((w) => w > p.w) : null;
      if (up) { p.w = up; p.target = lo; note = `Ağırlık yükseldi: ${up} kg, ${lo} ${unit}`; }
      else if (p.sets < 4) { p.sets += 1; p.target = Math.max(lo, hi - 4 * step); note = `Bir set eklendi: ${p.sets} set, ${p.target} ${unit}`; }
      else note = 'Üst sınırdasın: inişleri 3 saniyeye yayarak zorlaştır';
    }
  } else if (misses >= 2) { p.target = Math.max(lo, p.target - step); note = `Hedef düşürüldü: ${p.target} ${unit}`; }
  else note = `Aynı hedef: ${p.target} ${unit}`;
  S.prog[ex.id] = p;
  return note;
}

export function streak() {
  const days = new Set(S.log.map((l) => l.date));
  const d = new Date(); let n = 0;
  if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  while (days.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function weekDone() {
  const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - dayIdx(now));
  const out = [];
  for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); out.push(S.log.some((l) => l.date === ymd(d))); }
  return out;
}
