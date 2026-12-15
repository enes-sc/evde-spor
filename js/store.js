// Kalıcı durum (localStorage), ilerleme mantığı, puan, rekor, rozet ve tahmin.
import { EX, REGIONS } from './data.js';

const KEY = 'evdespor.v1';
const def = () => ({
  v: 1, settings: { weights: [3, 5, 7], rest: 45, voice: true, warmup: true, stretch: true, finisher: true },
  prog: {}, log: [], ptr: null, since: 0, snooze: 0, deloadUntil: null, stars: null, plan: null, banned: [],
});

function merge(j) { return { ...def(), ...j, settings: { ...def().settings, ...j.settings } }; }
function load() {
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1) return merge(j); } catch {}
  return def();
}
export let S = load();
export const save = () => localStorage.setItem(KEY, JSON.stringify(S));
export function replaceAll(obj) {
  if (!obj || obj.v !== 1 || !Array.isArray(obj.log)) throw new Error('Geçersiz yedek dosyası');
  S = merge(obj); save();
}
export function resetAll() { S = def(); save(); }

export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayIdx = (d = new Date()) => (d.getDay() + 6) % 7;
const toDate = (s) => new Date(s + 'T12:00');
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const monOf = (s) => { const d = toDate(s); d.setDate(d.getDate() - dayIdx(d)); return ymd(d); };
export const hasDb = (ex) => ex.equip === 'db' || ex.equip === 'db1';

export function weights() { return [...S.settings.weights].sort((a, b) => a - b); }
function nearest(w) { const ws = weights(); return [...ws].reverse().find((x) => x <= w) ?? ws[0]; }

// ---------- Hedef ve teknik ----------
export function progOf(ex) {
  const base = { w: hasDb(ex) ? nearest(ex.startW) : 0, target: ex.range[0], sets: ex.sets, stage: 0, hard: 0 };
  const p = S.prog[ex.id];
  return p ? { ...base, ...p, w: hasDb(ex) ? nearest(p.w) : 0 } : base;
}
const canTempo = (ex) => !ex.timed && !ex.noTempo;
export function techLabel(ex, stage = progOf(ex).stage) {
  if (!stage || !canTempo(ex)) return '';
  return stage === 1 ? '3 sn iniş' : `3 sn iniş, ${ex.bottom ? 'dipte' : 'tepede'} 2 sn bekle`;
}
export function tempoFor(ex, stage = progOf(ex).stage) {
  const t = [...ex.tempo];
  if (!canTempo(ex)) return t;
  if (stage >= 1) t[ex.bottom ? 0 : 2] = 3;
  if (stage >= 2) t[1] = 2;
  return t;
}
export function fmtTarget(ex, p = progOf(ex)) {
  const n = ex.timed ? `${p.target} sn${ex.side ? ' × 2 yan' : ''}` : `${p.target}${ex.each ? ' + ' + p.target : ''} tekrar`;
  return `${p.sets} × ${n}${hasDb(ex) ? ` · ${p.w} kg` : ''}`;
}

// Tamamlanan setlere ve zorluk yanıtına göre bir sonraki seansın hedefini belirler.
export function applyProgress(ex, sets, eff) {
  const p = progOf(ex), [lo, hi] = ex.range;
  const step = ex.timed ? 5 : hi - lo >= 8 ? 2 : 1;
  const unit = ex.timed ? 'sn' : 'tekrar';
  const vals = sets.map((s) => (ex.timed ? s.sec : s.r));
  if (hasDb(ex) && sets.length) p.w = sets[sets.length - 1].w;
  const allHit = vals.length >= p.sets && vals.every((v) => v >= p.target);
  const misses = vals.filter((v) => v < p.target - 2).length;
  let note;
  if (allHit && eff === 'zor' && p.hard) { p.hard = 0; note = `İki kez zor geldi: ${p.target} ${unit} hedefinde kal`; }
  else if (allHit) {
    p.hard = eff === 'zor' ? 1 : 0;
    if (p.target < hi) {
      p.target = Math.min(hi, p.target + step * (eff === 'kolay' ? 2 : 1));
      note = `${eff === 'kolay' ? 'Kolay geldi, hızlı artış' : 'Hedef yükseldi'}: ${p.target} ${unit}`;
    } else {
      const up = hasDb(ex) ? weights().find((w) => w > p.w) : null;
      if (up) { p.w = up; p.target = lo; p.stage = 0; note = `Ağırlık yükseldi: ${up} kg, ${lo} ${unit}`; }
      else if (canTempo(ex) && p.stage < 2) { p.stage += 1; p.target = lo; note = `Yeni teknik: ${techLabel(ex, p.stage)}, ${lo} ${unit}`; }
      else if (p.sets < 4) { p.sets += 1; p.target = Math.max(lo, hi - 4 * step); note = `Bir set eklendi: ${p.sets} set, ${p.target} ${unit}`; }
      else note = 'Bu hareketin zirvesindesin; aynı hedefi koru';
    }
  } else {
    p.hard = 0;
    if (misses >= 2 || (eff === 'zor' && misses >= 1)) { p.target = Math.max(lo, p.target - step); note = `Hedef düşürüldü: ${p.target} ${unit}`; }
    else note = `Aynı hedef: ${p.target} ${unit}`;
  }
  S.prog[ex.id] = p;
  return note;
}

// ---------- Puan, rekor, seviye ----------
export function setXP(ex, s) {
  if (ex.timed) return (s.sec || 0) / 4;
  const load = ex.equip === 'db' ? 2 * s.w : ex.equip === 'db1' ? s.w : 8;
  return ((s.r || 0) * (ex.each ? 2 : 1) * load) / 10;
}
export function better(ex, a, b) {
  if (!b) return true;
  if (ex.timed) return a.sec > b.sec;
  if (hasDb(ex)) return a.w > b.w || (a.w === b.w && a.r > b.r);
  return a.r > b.r;
}
export const fmtSet = (ex, s) => (ex.timed ? `${s.sec} sn` : `${s.r}${s.w ? ' × ' + s.w + ' kg' : ' tekrar'}`);

// Tüm kayıtları baştan sayar: toplam puan, haftalık puanlar, rekorlar.
export function replay(log = S.log) {
  let xp = 0, prCount = 0;
  const pr = {}, week = {}, weekN = {};
  for (const l of log) {
    const k = monOf(l.date); weekN[k] = (weekN[k] || 0) + 1;
    for (const it of l.items) {
      const ex = EX[it.ex]; if (!ex) continue;
      for (const s of it.sets) {
        const x = setXP(ex, s); xp += x; week[k] = (week[k] || 0) + x;
        if (!pr[ex.id]) pr[ex.id] = s; else if (better(ex, s, pr[ex.id])) { pr[ex.id] = s; prCount++; }
      }
    }
  }
  return { xp: Math.round(xp), pr, prCount, week, weekN };
}
export function levelOf(xp) {
  const lvl = Math.floor(Math.sqrt(xp / 150)) + 1, lo = 150 * (lvl - 1) ** 2, hi = 150 * lvl ** 2;
  return { lvl, lo, hi, pct: (xp - lo) / (hi - lo) };
}
export function weekGoal(R = replay()) {
  const now = monOf(ymd()), d = toDate(now); d.setDate(d.getDate() - 7);
  const last = Math.round(R.week[ymd(d)] || 0), cur = Math.round(R.week[now] || 0);
  const target = last > 0 ? Math.round(last * 1.05) : 700;
  return { cur, target, last, pct: Math.min(1, cur / target) };
}

export function streak() {
  const days = new Set(S.log.map((l) => l.date));
  const d = new Date(); let n = 0;
  if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  while (days.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function maxStreak() {
  const ds = [...new Set(S.log.map((l) => l.date))].sort(); let best = 0, run = 0, prev = null;
  for (const d of ds) { run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
export function weekDone() {
  const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - dayIdx(now));
  const out = [];
  for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); out.push(S.log.some((l) => l.date === ymd(d))); }
  return out;
}

// ---------- Rozetler ----------
export function badges() {
  const R = replay(), n = S.log.length, ms = maxStreak(), lvl = levelOf(R.xp).lvl, maxW = Math.max(...weights());
  const fullWeek = Object.values(R.weekN).some((c) => c >= 7);
  const wk = Object.keys(R.week).sort();
  const beat = wk.some((k, i) => i > 0 && R.week[k] > R.week[wk[i - 1]]);
  const heavy = S.log.some((l) => l.items.some((it) => it.sets.some((s) => s.w >= maxW)));
  const B = [
    ['ilk', 'İlk Adım', 'İlk antrenmanı tamamla', n >= 1],
    ['s3', '3 Gün Seri', 'Üst üste 3 gün', ms >= 3], ['s7', '7 Gün Seri', 'Üst üste 7 gün', ms >= 7],
    ['s14', '14 Gün Seri', 'Üst üste 14 gün', ms >= 14], ['s30', '30 Gün Seri', 'Üst üste 30 gün', ms >= 30],
    ['n10', '10 Antrenman', 'Toplam 10 antrenman', n >= 10], ['n25', '25 Antrenman', 'Toplam 25 antrenman', n >= 25],
    ['n50', '50 Antrenman', 'Toplam 50 antrenman', n >= 50], ['n100', '100 Antrenman', 'Toplam 100 antrenman', n >= 100],
    ['pr1', 'İlk Rekor', 'Kendi rekorunu bir kez kır', R.prCount >= 1], ['pr10', '10 Rekor', '10 rekor kır', R.prCount >= 10],
    ['pr25', '25 Rekor', '25 rekor kır', R.prCount >= 25],
    ['hafta', 'Tam Hafta', 'Bir haftada 7 antrenman', fullWeek], ['hedef', 'Hedef Avcısı', 'Bir önceki haftanın puanını geç', beat],
    ['agir', 'Tam Yük', 'En ağır dambılınla set tamamla', heavy],
    ['l5', 'Seviye 5', 'Seviye 5\'e ulaş', lvl >= 5], ['l10', 'Seviye 10', 'Seviye 10\'a ulaş', lvl >= 10],
  ];
  return B.map(([id, name, desc, on]) => ({ id, name, desc, on }));
}

// ---------- Program sırası ve hafif hafta ----------
export const nextIdx = () => (S.ptr ?? 0) % 7;
export function gapDays() { const last = S.log.at(-1)?.date; return last ? Math.max(0, daysBetween(last, ymd()) - 1) : 0; }
export const doneToday = () => S.log.some((l) => l.date === ymd());
export const deloadActive = () => !!S.deloadUntil && ymd() <= S.deloadUntil;
export const deloadDue = () => !deloadActive() && S.since >= 35 && S.since >= S.snooze;
export function startDeload() { const d = new Date(); d.setDate(d.getDate() + 6); S.deloadUntil = ymd(d); S.since = 0; S.snooze = 0; save(); }
export function snoozeDeload() { S.snooze = S.since + 7; save(); }
export const setsFor = (ex) => { const p = progOf(ex); return deloadActive() ? Math.max(2, p.sets - 1) : p.sets; };

// ---------- Hareket geçmişi ve tahmin ----------
export function historyOf(id) {
  const ex = EX[id];
  return S.log.filter((l) => l.items.some((it) => it.ex === id)).map((l) => {
    const it = l.items.find((x) => x.ex === id);
    return { date: l.date, sets: it.sets, target: it.target, score: Math.round(it.sets.reduce((a, s) => a + setXP(ex, s), 0)),
      hit: it.target != null && it.sets.every((s) => (ex.timed ? s.sec : s.r) >= it.target) };
  });
}
export function forecast(ex) {
  const h = historyOf(ex.id).filter((x) => x.target != null);
  const span = h.length ? daysBetween(h[0].date, h.at(-1).date) : 0;
  if (h.length < 3 || span < 10) return { ready: false, n: h.length };
  const p = progOf(ex), [lo, hi] = ex.range, step = ex.timed ? 5 : hi - lo >= 8 ? 2 : 1;
  const up = hasDb(ex) ? weights().find((w) => w > p.w) : null;
  const goal = up ? `${up} kg'a` : canTempo(ex) && p.stage < 2 ? 'bir sonraki tekniğe' : p.sets < 4 ? '4 sete' : null;
  if (!goal) return { ready: true, text: 'Bu hareketin zirvesindesin.' };
  const last = h.slice(-6), succ = Math.max(0.34, last.filter((x) => x.hit).length / last.length);
  const perWeek = (h.length - 1) / (span / 7), need = Math.ceil((hi - p.target) / step) + 1;
  const weeks = need / (perWeek * succ);
  return { ready: true, text: `Bu tempoyla ${goal} ${weeks < 1.5 ? 'yaklaşık 1 haftada' : `yaklaşık ${Math.round(weeks)} haftada`} geçersin.` };
}

// ---------- Yıldızlara göre program ----------
export const SLOTS = 28; // haftada 7 gün × 4 hareket
export const defStars = () => Object.fromEntries(REGIONS.map((r) => [r.id, 3]));
const capOf = (id) => (id === 'baldir' ? 3 : 8);
const ORDER = ['bacak', 'kalca', 'gogus', 'sirt', 'omuz', 'kol', 'baldir', 'bel', 'yan', 'karin'];
const PLAN_V = 3; // bölge listesi değişince eski planlar yeniden kurulur
const starOf = (stars, id) => stars[id] ?? (id === 'bel' ? stars.yan : undefined) ?? stars.karin ?? 3;

// Haftalık hareket sayısını bölgelere yıldız oranında dağıtır.
export function allocate(stars) {
  const ids = REGIONS.map((r) => r.id), tot = ids.reduce((a, id) => a + starOf(stars, id), 0);
  const raw = Object.fromEntries(ids.map((id) => [id, (SLOTS * starOf(stars, id)) / tot]));
  const n = Object.fromEntries(ids.map((id) => [id, Math.min(capOf(id), Math.max(1, Math.floor(raw[id])))]));
  const sum = () => ids.reduce((a, id) => a + n[id], 0);
  while (sum() < SLOTS) { const c = ids.filter((id) => n[id] < capOf(id)).sort((a, b) => raw[b] - n[b] - (raw[a] - n[a])); if (!c.length) break; n[c[0]]++; }
  while (sum() > SLOTS) { const c = ids.filter((id) => n[id] > 1).sort((a, b) => raw[a] - n[a] - (raw[b] - n[b])); n[c[0]]--; }
  return n;
}

export function generatePlan(stars, rot = 0) {
  const n = allocate(stars), chunks = [];
  for (const r of REGIONS) for (let left = n[r.id], k = 0; left > 0; k++) { const size = Math.min(2, left); chunks.push({ r: r.id, size, k }); left -= size; }
  chunks.sort((a, b) => a.k - b.k || b.size - a.size || starOf(stars, b.r) - starOf(stars, a.r));
  const days = Array.from({ length: 7 }, () => ({ load: 0, regs: {} }));
  const put = (r, size, strict) => {
    const c = days.map((d, i) => ({ d, i })).filter(({ d }) => d.load + size <= 4 && (!strict || !d.regs[r]));
    if (!c.length) return false;
    const adj = (i) => (days[(i + 6) % 7].regs[r] ? 1 : 0) + (days[(i + 1) % 7].regs[r] ? 1 : 0);
    c.sort((a, b) => a.d.load * 2 + adj(a.i) * 3 + a.i * 0.01 - (b.d.load * 2 + adj(b.i) * 3 + b.i * 0.01));
    const d = c[0].d; d.load += size; d.regs[r] = (d.regs[r] || 0) + size; return true;
  };
  for (const ch of chunks) {
    if (put(ch.r, ch.size, true)) continue;
    for (let i = 0; i < ch.size; i++) put(ch.r, 1, true) || put(ch.r, 1, false);
  }
  const ptr = {}, name = Object.fromEntries(REGIONS.map((r) => [r.id, r.short || r.name]));
  return days.map((d) => {
    const regs = Object.keys(d.regs).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)), items = [];
    for (const r of regs) {
      const full = REGIONS.find((x) => x.id === r).pool, ok = full.filter((x) => !isBanned(x)), pool = ok.length ? ok : full;
      for (let i = 0; i < d.regs[r]; i++) { ptr[r] ??= rot * 2; let id, g = 0; do { id = pool[ptr[r]++ % pool.length]; } while (items.includes(id) && ++g < pool.length); items.push(id); }
    }
    const top = [...regs].sort((a, b) => d.regs[b] - d.regs[a]).slice(0, 2).map((r) => name[r]);
    return { title: top.join(' ve ') + (regs.length > 2 ? ' +' : ''), items };
  });
}

function makePlan(rot) { S.plan = { v: PLAN_V, days: generatePlan(S.stars || defStars(), rot), made: ymd(), rot }; save(); }
// Güncel haftalık plan; 4 haftada bir hareketleri kendiliğinden yeniler.
export function planDays() {
  if (!S.plan || S.plan.v !== PLAN_V) makePlan(S.plan?.rot || 0);
  else if (daysBetween(S.plan.made, ymd()) >= 28) makePlan(S.plan.rot + 1);
  return S.plan.days;
}
export function setStars(stars) { S.stars = { ...stars }; S.ptr = 0; makePlan(0); }
// Sıra dışı seçilen gün öne alınır; öbür günler sırasını koruyarak birer kayar, hiçbiri atlanmaz.
export function promoteDay(di) {
  const days = planDays(), nx = nextIdx();
  if (di === nx) return di;
  const [d] = days.splice(di, 1), pos = di < nx ? nx - 1 : nx;
  days.splice(pos, 0, d); save();
  return pos;
}
export function reshuffle() { makePlan((S.plan?.rot || 0) + 1); }

// ---------- Alternatifler, değiştirme, programdan çıkarma ----------
export const isBanned = (id) => (S.banned || []).includes(id);
// Aynı bölgeden, ana kası en çok örtüşen hareketler önce gelir.
export function alternatives(id, exclude = []) {
  const ex = EX[id], pool = REGIONS.find((r) => r.id === ex.region)?.pool || [];
  const score = (x) => EX[x].prim.filter((m) => ex.prim.includes(m)).length * 2 + EX[x].sec.filter((m) => ex.prim.includes(m)).length + (EX[x].equip === ex.equip ? 0.5 : 0);
  return pool.filter((x) => x !== id && !isBanned(x) && !exclude.includes(x)).sort((a, b) => score(b) - score(a));
}
export function swapInDay(di, id, alt) {
  const d = planDays()[di], i = d.items.indexOf(id);
  if (i >= 0) { d.items[i] = alt; save(); }
}
// Hareketi kalıcı olarak çıkarır; programdaki her yerine aynı işlevde başka hareket koyar.
export function banEx(id) {
  if (!alternatives(id).length) return false;
  S.banned = [...new Set([...(S.banned || []), id])];
  for (const d of planDays()) { const i = d.items.indexOf(id); if (i >= 0) { const a = alternatives(id, d.items)[0]; if (a) d.items[i] = a; } }
  save(); return true;
}
export function unbanEx(id) { S.banned = (S.banned || []).filter((x) => x !== id); save(); }
