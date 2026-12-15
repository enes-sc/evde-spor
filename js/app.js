import { EX, MAIN, REGIONS, WEEKDAYS, WARMUP, STRETCH, FINISHER, AUX_SEC, MUSCLE } from './data.js';
import { S, save, replaceAll, resetAll, ymd, dayIdx, hasDb, weights, progOf, fmtTarget, applyProgress, streak, weekDone,
  techLabel, tempoFor, setXP, better, fmtSet, replay, levelOf, weekGoal, badges, nextIdx, promoteDay, gapDays, doneToday,
  deloadActive, deloadDue, startDeload, snoozeDeload, setsFor, historyOf, forecast,
  planDays, setStars, reshuffle, allocate, defStars, isBanned, alternatives, swapInDay, banEx, unbanEx } from './store.js';
import { Viewer } from './rig.js';
import { say, hush, keepAwake, voices, voiceName, nextVoice } from './voice.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), tabs = $('#tabs');
let viewer = null;
if (S.settings.human == null) S.settings.human = true;
if (S.settings.lock == null) S.settings.lock = true;
if (S.settings.spin == null) S.settings.spin = true;
const view = () => { viewer ??= new Viewer(); viewer.figure.setHuman(!!S.settings.human); viewer.setSpin(!!S.settings.spin); return viewer; };
let route = { name: S.stars ? 'today' : 'goals' };
let selDay = nextIdx();
let draft = { ...defStars(), ...(S.stars ? { yan: S.stars.karin ?? 3, bel: S.stars.yan ?? S.stars.karin ?? 3 } : {}), ...(S.stars || {}) };
let lastRoute = '';
let W = null; // süren antrenman

const IC = {
  today: '<path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z"/>',
  lib: '<path d="M3 9v6M6.5 6.5v11M17.5 6.5v11M21 9v6M6.5 12h11"/>',
  prog: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  chev: '<path d="m9 6 6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>',
};
const svg = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
const chips = (ex) => [...ex.prim.map((m) => `<span class="chip p">${MUSCLE[m]}</span>`), ...ex.sec.map((m) => `<span class="chip s">${MUSCLE[m]}</span>`)].join('');
const equipLabel = (ex) => ({ db: 'Çift dambıl', db1: 'Tek dambıl', bw: 'Vücut ağırlığı' })[ex.equip];
const fmtDate = (d) => new Date(d + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const planOf = (ex) => ({ ...progOf(ex), sets: setsFor(ex) });
const exRow = (ex, sub, di = '') => `<li data-act="ex" data-id="${ex.id}" data-di="${di}"><span class="num"></span><div><b>${ex.name}</b><span>${sub}</span></div>${svg('chev', 'dim')}</li>`;
const bar = (pct, cls = '') => `<div class="meter ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%"></i></div>`;

const ago = (d) => Math.round((new Date(ymd() + 'T12:00') - new Date(d + 'T12:00')) / 864e5);
const sideName = (i) => (i ? 'Sağ' : 'Sol');
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return n > 0 ? Math.round(n * 10) / 10 : null; };
const tr1 = (n) => String(n).replace('.', ',');
// Kilo ya da bel için küçük çizgi grafik ve ilk ölçüme göre değişim.
function spark(key, label, unit) {
  const pts = (S.body || []).filter((b) => b[key] != null);
  if (!pts.length) return `<div class="spark"><div><b>${label}</b><span>Henüz ölçü yok</span></div></div>`;
  const last = pts.at(-1), first = pts[0], df = Math.round((last[key] - first[key]) * 10) / 10;
  const vs = pts.slice(-12), lo = Math.min(...vs.map((p) => p[key])), hi = Math.max(...vs.map((p) => p[key])), sp = hi - lo || 1;
  const xy = vs.map((p, i) => `${(vs.length > 1 ? (i / (vs.length - 1)) * 116 : 58) + 2},${30 - ((p[key] - lo) / sp) * 24}`);
  return `<div class="spark"><div><b>${label}: ${tr1(last[key])} ${unit}</b><span>${pts.length > 1 ? `${df > 0 ? '+' : df < 0 ? '−' : ''}${tr1(Math.abs(df))} ${unit} · ${fmtDate(first.date)} tarihinden beri` : fmtDate(last.date) + ' · ilk ölçü'}</span></div>
    <svg viewBox="0 0 120 36" aria-hidden="true">${vs.length > 1 ? `<polyline points="${xy.join(' ')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<circle cx="${xy.at(-1).split(',')[0]}" cy="${xy.at(-1).split(',')[1]}" r="3" fill="currentColor"/></svg></div>`;
}
async function exportData() {
  S.lastBackup = ymd(); save();
  const name = `evde-spor-yedek-${ymd()}.json`, text = JSON.stringify(S, null, 1);
  try { const f = new File([text], name, { type: 'application/json' }); if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return render(); } } catch (e) { if (e.name === 'AbortError') return render(); }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000); render();
}
// Hareketin türüne göre eklem güvenliği uyarıları (bilek, diz, bel, omuz, boyun).
const FLOORHAND = ['sinav', 'wide_pushup', 'diamond_pushup', 'pike_pushup', 'mountain_climber', 'bird_dog', 'donkey_kick', 'cobra'];
const HINGE = ['good_morning', 'row', 'one_arm_row', 'reverse_fly', 'kickback', 'rdl', 'single_leg_rdl'];
const OVERHEAD = ['shoulder_press', 'arnold_press', 'one_arm_press', 'thruster', 'triceps_ext'];
const KNEE = ['squat', 'sumo_squat', 'front_squat', 'bw_squat', 'thruster', 'reverse_lunge', 'split_squat', 'side_lunge'];
const NECK = ['swimmer', 'prone_leg_raise', 'crunch', 'bicycle_crunch', 'heel_touch', 'russian_twist', 'superman', 'prone_y'];
const LOWBACK = ['leg_raise', 'reverse_crunch', 'dead_bug', 'plank', 'sinav', 'wide_pushup', 'diamond_pushup', 'mountain_climber', 'renegade_row'];
function safety(ex) {
  const a = [], id = ex.id;
  if (['superman', 'swimmer', 'prone_leg_raise', 'cobra'].includes(id)) a.push(['Bel', 'Yükseğe değil uzağa uzan: beli sıkıştıracak kadar kaldırma, kalçayı sık. Belde batma ya da bacağa vuran ağrı olursa bırak.']);
  if (ex.equip !== 'bw' && id !== 'renegade_row') a.push(['Bilek', 'Bileği düz tut: elin üstü ön kolunla aynı çizgide kalsın, dambıl bileği geriye ya da öne kırmasın. Dambılı parmak ucunda değil avucun ortasında sık.']);
  if (FLOORHAND.includes(id)) a.push(['Bilek', 'Eller omuzların altında, parmaklar açık ve ileri baksın; yük avucun tamamına yayılsın. Bilek ağrırsa dambılları yere koyup saplarından tutarak yap, bilek düz kalır.']);
  if (id === 'renegade_row') a.push(['Bilek', 'Dambılların sapını sıkı kavra, bilek düz kalsın; yerdeki dambıl yuvarlanmasın diye altıgen başlı dambıl ya da düz zemin şart.']);
  if (KNEE.includes(id)) a.push(['Diz', 'Diz, ayak ucuyla aynı yöne baksın; içe çökmesin. Topuklar yerden kalkmasın, ağırlık ayağın ortasında olsun.']);
  if (HINGE.includes(id)) a.push(['Bel', 'Kalçadan menteşelen, bel düz kalsın; sırt yuvarlanırsa ağırlığı azalt ya da daha az eğil. Boyun omurganın devamı, yere bak.']);
  if (OVERHEAD.includes(id)) a.push(['Omuz ve bel', 'Dambıllar yukarıdayken bel aşırı çukurlaşmasın: karnı ve kalçayı sık. Dirsekler tam kilitlenmeden dur; omuzda sıkışma hissedersen dirsekleri biraz öne al.']);
  if (LOWBACK.includes(id)) a.push(['Bel', 'Bel çukurlaşıp yerden kalkıyor ya da kalça düşüyorsa hareketi kısalt. Karın sıkı, kaburgalar aşağıda.']);
  if (NECK.includes(id)) a.push(['Boyun', 'Çeneyi göğse bastırma, başı ellerle çekme; bakış hafif ileride, boyun uzun.']);
  if (['lateral_raise', 'front_raise'].includes(id)) a.push(['Omuz', 'Dambılı omuz hizasından yukarı kaldırma, sallanarak hız alma; omuzlar kulaklara çıkmasın.']);
  if (['floor_press', 'floor_fly', 'squeeze_press', 'one_arm_floor_press', 'skullcrusher', 'pullover'].includes(id)) a.push(['Omuz ve dirsek', 'Dirsekleri yere çarpmadan, kontrollü indir. Dambıl yüzün üstündeyken tutuşu gevşetme.']);
  if (['side_plank', 'side_plank_dip', 'plank'].includes(id)) a.push(['Omuz', 'Dirsek tam omzun altında olsun; omuz kulağa çökmesin, yeri it.']);
  return a.length ? `<h3 class="sect">Eklem güvenliği</h3><ul class="safe">${a.map(([k, t]) => `<li><b>${k}</b><span>${t}</span></li>`).join('')}</ul>` : '';
}
function estMin(day) {
  let s = 0;
  for (const id of day.items) { const ex = EX[id], p = planOf(ex); s += p.sets * ((ex.timed ? p.target * (ex.side ? 2 : 1) : ex.side ? 60 : 40) + S.settings.rest); }
  if (S.settings.warmup) s += WARMUP.length * AUX_SEC;
  if (S.settings.stretch) s += STRETCH.length * AUX_SEC;
  if (S.settings.finisher) s += FINISHER.length * AUX_SEC;
  return Math.round(s / 60);
}

// ---------- Ekranlar ----------
function today() {
  const t = dayIdx(), done = weekDone(), day = planDays()[selDay], nx = nextIdx(), R = replay(), lv = levelOf(R.xp), g = weekGoal(R), gap = gapDays();
  const date = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  let banner = '';
  if (deloadDue()) banner = `<section class="card padc notice"><b>Hafif hafta zamanı</b><p>Yaklaşık 5 haftadır düzenli çalışıyorsun. Bir hafta boyunca her hareketten bir set azaltıp hedefleri sabit tutmanı öneririm; kaslar toparlanır, sonra daha rahat ilerlersin.</p>
    <div class="row2"><button class="btn ghost sm" data-act="snooze">Şimdi değil</button><button class="btn primary sm" data-act="deload">Hafif haftayı başlat</button></div></section>`;
  else if (deloadActive()) banner = `<section class="card padc notice"><b>Hafif hafta</b><p>${fmtDate(S.deloadUntil)} tarihine kadar her hareket bir set eksik, hedefler sabit.</p></section>`;
  else if (gap >= 1 && !doneToday()) banner = `<section class="card padc notice"><b>Program kaydırıldı</b><p>${gap} gün boş geçti. Sıra bozulmadı; kaldığın antrenmandan devam ediyorsun.</p></section>`;
  if (activeOk()) banner = `<section class="card padc notice"><b>Yarım kalan antrenman</b><p>${planDays()[S.active.di]?.title || 'Antrenman'} · ${S.active.i}/${S.active.steps.length} adım tamamlandı. Kaldığın yerden sürdürebilirsin.</p>
    <div class="row2"><button class="btn ghost sm" data-act="dropActive">Sil</button><button class="btn primary sm" data-act="resume">Devam et</button></div></section>` + banner;
  const body = S.body || [], lastB = body.at(-1);
  const hadBanner = !!banner;
  if (S.log.length >= 3 && ago(S.lastBackup || S.log[0].date) >= 14 && !(S.backupSnooze && ymd() < S.backupSnooze)) banner += `<section class="card padc notice"><b>Yedek alma zamanı</b><p>Kayıtların yalnız bu telefonda duruyor${S.lastBackup ? `; son yedek ${fmtDate(S.lastBackup)}` : ' ve hiç yedek alınmadı'}. Dosyalar'a ya da iCloud'a bir kopya kaydet.</p>
    <div class="row2"><button class="btn ghost sm" data-act="backupLater">Sonra</button><button class="btn primary sm" data-act="export">Yedek al</button></div></section>`;
  else if (!hadBanner && S.log.length >= 1 && (!lastB || ago(lastB.date) >= 7)) banner = `<section class="card padc notice" data-act="tab" data-r="prog"><b>Haftalık ölçü</b><p>${lastB ? 'Son ölçünün üstünden bir hafta geçti.' : 'Bel yağını izlemenin en iyi yolu bel çevresi.'} Kilo ve bel ölçünü İlerleme sekmesinden gir.</p></section>`;
  return `
  <header class="top"><div><p class="eyebrow">${date}</p><h1>Evde Spor</h1></div>
    <div class="streak"><b>${streak()}</b><span>gün seri</span></div></header>
  <div class="week">${WEEKDAYS.map((d, i) => `<div class="day ${i === t ? 'now' : ''} ${done[i] ? 'done' : ''}"><span>${d}</span><i>${done[i] ? svg('check') : ''}</i></div>`).join('')}</div>
  <section class="card padc lvl" data-act="tab" data-r="prog">
    <div class="lvlrow"><span class="lvlno">${lv.lvl}</span><div><b>Seviye ${lv.lvl}</b><span>${R.xp} puan · sonraki seviye ${lv.hi}</span>${bar(lv.pct)}</div></div>
    <div class="goal"><div><b>Haftalık hedef</b><span>${deloadActive() ? 'Hafif haftada hedef yok' : `${g.cur} / ${g.target} puan${g.last ? ' · geçen hafta ' + g.last : ''}`}</span></div>${deloadActive() ? '' : bar(g.pct, g.pct >= 1 ? 'ok' : 'alt')}</div>
  </section>
  ${banner}
  <section class="card hero">
    <p class="eyebrow">${selDay === nx ? (doneToday() ? 'Bugün tamam · sıradaki' : 'Sıradaki antrenman') : 'Seçtiğin antrenman'}</p>
    <h2>${day.title}</h2>
    <p class="meta">${day.items.length} hareket · yaklaşık ${estMin(day)} dk${S.settings.warmup ? ' · ısınma' : ''}${S.settings.finisher ? ' · yağ yakım' : ''}${S.settings.stretch ? ' · esneme' : ''}</p>
    ${selDay === nx ? '' : `<p class="sub" style="margin:6px 0 0">Bunu yaparsan program buna göre güncellenir: “${planDays()[nx].title}” ve sonrakiler sırasını koruyup birer gün kayar, hiçbiri atlanmaz.</p>`}
    <ul class="exlist">${day.items.map((id) => { const ex = EX[id], tl = techLabel(ex); return exRow(ex, fmtTarget(ex, planOf(ex)) + (tl ? ` · ${tl}` : ''), selDay); }).join('')}</ul>
    <p class="note">Bir hareketi değiştirmek ya da programdan çıkarmak için üstüne dokun.</p>
    <button class="btn primary" data-act="start">Antrenmana Başla</button>
  </section>
  <h3 class="sect">Başka antrenman seç</h3>
  <div class="picker">${planDays().map((d, i) => `<button class="${i === selDay ? 'on' : ''}" data-act="day" data-i="${i}">${i + 1}. ${d.title}${i === nx ? '<em>sıradaki</em>' : ''}</button>`).join('')}</div>`;
}

function library() {
  const groups = [...REGIONS.map((r) => ({ title: r.name, items: r.pool })), { title: 'Isınma', items: WARMUP }, { title: 'Esneme', items: STRETCH }];
  return `<header class="top"><div><p class="eyebrow">${MAIN.length} hareket</p><h1>Hareketler</h1></div></header>
  ${groups.map((g) => `<h3 class="sect">${g.title}</h3><section class="card"><ul class="exlist">${g.items.map((id) => { const ex = EX[id]; return exRow(ex, `${isBanned(id) ? 'Programdan çıkarıldı · ' : ''}${equipLabel(ex)} · ${ex.prim.map((m) => MUSCLE[m]).join(', ')}`); }).join('')}</ul></section>`).join('')}`;
}

// Bölgelere yıldız verilen hedef ekranı; program buna göre kurulur.
function goals() {
  const n = allocate(draft);
  return `<div class="goals"><p class="eyebrow">Programını kuralım</p><h1>Hedeflerin</h1>
  <p class="meta">Her bölgeye ne kadar geliştirmek istediğine göre yıldız ver. 1 yıldız korur, 3 yıldız dengeli çalışır, 5 yıldız o bölgeyi öne alır.</p>
  <section class="card"><ul class="rows stars">${REGIONS.map((r) => `<li><div><span>${r.name}</span><small>haftada ${n[r.id]} hareket</small></div>
    <div class="starrow" role="group" aria-label="${r.name}">${[1, 2, 3, 4, 5].map((k) => `<button class="${k <= draft[r.id] ? 'on' : ''}" data-act="star" data-r="${r.id}" data-n="${k}" aria-label="${k} yıldız">${svg('star')}</button>`).join('')}</div></li>`).join('')}</ul></section>
  <p class="note">Haftada 7 antrenman, her biri 4 hareket. ${S.stars ? 'Program yeniden kurulur; kayıtların ve hareket hedeflerin korunur.' : 'Yıldızları sonra Ayarlar\'dan değiştirebilirsin.'}</p>
  <button class="btn primary" data-act="saveGoals">Programı Hazırla</button>
  ${S.stars ? '<button class="btn ghost" data-act="home">Vazgeç</button>' : ''}</div>`;
}

// Tek serili çubuk grafik: son 10 seansın puanı. Çubuğa dokununca ayrıntı görünür.
function chart(ex, hist) {
  const h = hist.slice(-10), max = Math.max(...h.map((x) => x.score), 1), Wd = 320, Ht = 118, base = 96, top = 18;
  const slot = Wd / Math.max(h.length, 6), bw = Math.min(26, slot - 6), iMax = h.findIndex((x) => x.score === max), iLast = h.length - 1;
  const bars = h.map((x, i) => {
    const bh = Math.max(3, ((base - top) * x.score) / max), cx = slot * i + slot / 2;
    const lab = i === iLast || i === iMax ? `<text x="${cx}" y="${base - bh - 5}" class="cv">${x.score}</text>` : '';
    return `<g data-act="bar" data-i="${i}"><rect x="${slot * i}" y="0" width="${slot}" height="${Ht}" fill="transparent"/>
      <rect class="cb" x="${cx - bw / 2}" y="${base - bh}" width="${bw}" height="${bh + 6}" rx="4"/>${lab}</g>`;
  }).join('');
  return `<section class="card padc"><svg class="chart" viewBox="0 0 ${Wd} ${Ht}" role="img" aria-label="Son seansların puanı">
    <defs><clipPath id="cp"><rect x="0" y="0" width="${Wd}" height="${base}"/></clipPath></defs>
    <g clip-path="url(#cp)">${bars}</g>
    <line x1="0" x2="${Wd}" y1="${base}" y2="${base}" class="cl"/>
    ${h.map((x, i) => `<text x="${slot * i + slot / 2}" y="${Ht - 6}" class="cx">${fmtDate(x.date).split(' ')[0]}</text>`).join('')}</svg>
    <p class="tipline" id="chartTip">Seans puanı (tekrar × yük). Ayrıntı için bir çubuğa dokun.</p></section>`;
}

function detail(id) {
  const ex = EX[id], hist = ex.aux ? [] : historyOf(id), pr = replay().pr[id], tl = techLabel(ex), fc = ex.aux ? null : forecast(ex);
  const di = route.di, inDay = di != null && planDays()[di].items.includes(id);
  const alts = ex.aux ? [] : alternatives(id, inDay ? planDays()[di].items : []).slice(0, 5);
  const altHtml = ex.aux ? '' : `<h3 class="sect">${inDay ? 'Bununla değiştir' : 'Aynı işlevde alternatifler'}</h3>
    ${alts.length ? `<section class="card"><ul class="rows alts">${alts.map((a) => `<li><div data-act="ex" data-id="${a}"><span>${EX[a].name}</span><small>${equipLabel(EX[a])} · ${EX[a].prim.map((m) => MUSCLE[m]).join(', ')}</small></div>${inDay ? `<button class="mbtn" data-act="swap" data-alt="${a}">Değiştir</button>` : svg('chev', 'dim')}</li>`).join('')}</ul></section>` : '<p class="empty">Bu bölgede başka hareket kalmadı.</p>'}
    ${inDay ? '<p class="note">Değiştir, yalnız bu antrenmandaki yerini değiştirir.</p>' : ''}
    <button class="btn ghost ${isBanned(id) ? '' : 'dangerb'}" data-act="${isBanned(id) ? 'unban' : 'ban'}">${isBanned(id) ? 'Programa geri al' : 'Sevmedim, programdan çıkar'}</button>
    <p class="note">${isBanned(id) ? 'Geri alınca bir sonraki program yenilemesinde yeniden gelir.' : 'Çıkarılan hareket programın her yerinde aynı işlevdeki başka bir hareketle değişir ve bir daha önerilmez.'}</p>`;
  return `<div class="detail">
  <div class="stagewrap"><div class="stage" id="stage"></div>
    <button class="icon float" data-act="back" aria-label="Geri">${svg('back')}</button><p class="hint">Çevirmek için sürükle</p></div>
  <div class="pad">
    <p class="eyebrow">${equipLabel(ex)}</p><h2>${ex.name}</h2>
    <div class="chips">${chips(ex)}</div>
    ${ex.aux ? '' : `<div class="level"><span>Şu anki hedefin</span><b>${fmtTarget(ex)}</b></div>
      ${tl ? `<div class="level"><span>Teknik</span><b>${tl}</b></div>` : ''}
      ${pr ? `<div class="level"><span>Rekorun</span><b>${fmtSet(ex, pr)}</b></div>` : ''}
      <p class="note">${fc.ready ? fc.text : `Tahmin için en az 3 kayıt ve 10 günlük geçmiş gerekiyor (şu an ${fc.n} kayıt).`}</p>`}
    <h3 class="sect">Doğru form</h3>
    <ol class="tips">${ex.tips.map((t) => `<li>${t}</li>`).join('')}</ol>
    ${safety(ex)}
    ${hist.length ? `<h3 class="sect">Gelişim</h3>${chart(ex, hist)}` : ''}
    ${altHtml}
  </div></div>`;
}

function progress() {
  const R = replay(), lv = levelOf(R.xp), g = weekGoal(R), B = badges(), mins = Math.round(S.log.reduce((a, l) => a + (l.dur || 0), 0) / 60);
  return `<header class="top"><div><p class="eyebrow">Gelişim</p><h1>İlerleme</h1></div></header>
  <section class="card padc lvl">
    <div class="lvlrow"><span class="lvlno">${lv.lvl}</span><div><b>Seviye ${lv.lvl}</b><span>${R.xp} / ${lv.hi} puan</span>${bar(lv.pct)}</div></div>
    <div class="goal"><div><b>Haftalık hedef</b><span>${g.cur} / ${g.target} puan${g.last ? ' · geçen hafta ' + g.last : ' · ilk hafta hedefi'}</span></div>${bar(g.pct, g.pct >= 1 ? 'ok' : 'alt')}</div>
  </section>
  <div class="tiles"><div class="tile"><b>${S.log.length}</b><span>antrenman</span></div><div class="tile"><b>${R.prCount}</b><span>rekor</span></div><div class="tile"><b>${mins}</b><span>dakika</span></div></div>
  <h3 class="sect">Kilo ve bel</h3>
  <section class="card padc bodyc">
    ${spark('bel', 'Bel', 'cm')}${spark('kg', 'Kilo', 'kg')}
    <div class="brow"><label>Bel (cm)<input id="bbel" inputmode="decimal" autocomplete="off"></label><label>Kilo (kg)<input id="bkg" inputmode="decimal" autocomplete="off"></label><button class="mbtn" data-act="saveBody">Kaydet</button></div>
    <p class="note">Haftada bir, sabah aç karnına ölç. Bel ölçüsünü göbek deliği hizasından, nefes verdikten sonra al.${(S.body || []).length ? ' <button class="inl" data-act="delBody">Son ölçüyü sil</button>' : ''}</p>
  </section>
  <h3 class="sect">Rozetler · ${B.filter((b) => b.on).length}/${B.length}</h3>
  <div class="badges">${B.map((b) => `<div class="bdg ${b.on ? 'on' : ''}">${svg(b.on ? 'star' : 'star', 'bi')}<b>${b.name}</b><span>${b.desc}</span></div>`).join('')}</div>
  <h3 class="sect">Hedefler ve rekorlar</h3>
  <section class="card"><ul class="rows two">${MAIN.map((ex) => `<li data-act="ex" data-id="${ex.id}"><div><span>${ex.name}</span><small>${R.pr[ex.id] ? 'Rekor: ' + fmtSet(ex, R.pr[ex.id]) : 'Henüz kayıt yok'}</small></div><b>${fmtTarget(ex)}</b></li>`).join('')}</ul></section>
  <h3 class="sect">Son antrenmanlar</h3>
  ${S.log.length ? `<section class="card"><ul class="rows">${S.log.slice(-12).reverse().map((l) => `<li><span>${fmtDate(l.date)} · ${l.title}</span><b>${Math.round((l.dur || 0) / 60)} dk</b></li>`).join('')}</ul></section>` : '<p class="empty">Henüz kayıt yok. İlk antrenmanını tamamlayınca burada görünür.</p>'}`;
}

function settings() {
  const st = S.settings, all = [3, 5, 7, 8, 10, 12, 15];
  const tog = (k, label, sub) => `<li><div><b>${label}</b><span>${sub}</span></div><button class="switch ${st[k] ? 'on' : ''}" data-act="tog" data-k="${k}" aria-pressed="${st[k]}"><i></i></button></li>`;
  return `<header class="top"><div><p class="eyebrow">Tercihler</p><h1>Ayarlar</h1></div></header>
  <h3 class="sect">Dambıl ağırlıkları (kg, tek dambıl)</h3>
  <section class="card padc"><div class="wchips big">${all.map((w) => `<button class="${st.weights.includes(w) ? 'on' : ''}" data-act="sw" data-w="${w}">${w}</button>`).join('')}</div>
  <p class="note">Bir dambıla takabildiğin ağırlıkları seç. Plakaları birleştirebiliyorsan 8, 10, 12 ve 15'i de aç; uygulama sıradaki ağırlığa bunlara göre geçer.</p></section>
  <h3 class="sect">Antrenman</h3>
  <section class="card"><ul class="rows opts">
    <li><div><b>Dinlenme süresi</b><span>Setler arasında</span></div><div class="mini"><button data-act="rest" data-d="-15">−</button><b>${st.rest} sn</b><button data-act="rest" data-d="15">+</button></div></li>
    ${tog('voice', 'Sesli yönlendirme', 'Türkçe komutlar')}
    <li data-act="voiceNext"><div><b>Ses</b><span>${voiceName() || 'Türkçe ses bulunamadı'}${voices().length > 1 ? ` · ${voices().length} ses var, değiştirmek için dokun` : ''}</span></div><button class="mbtn" data-act="voiceTest">Dene</button></li>${tog('lock', 'Tuşlu giriş', "Açılışta tuş takımı çıkar; 5'e üç kez basınca açılır")}${tog('human', 'Gerçekçi gövde', 'Kapalıyken sade manken')}${tog('spin', 'Kamera kendiliğinden dönsün', 'Dokunmadığında hareketin çevresinde yavaşça döner')}${tog('warmup', 'Isınma', 'Başta 3 hareket')}${tog('finisher', 'Yağ yakım bitirişi', 'Sonda 4 dakika yüksek tempo')}${tog('stretch', 'Esneme', 'Sonda 3 hareket')}
    <li data-act="goals"><div><b>Hedeflerimi düzenle</b><span>Bölge yıldızları ve program</span></div>${svg('chev', 'dim')}</li>
    <li data-act="shuffle"><div><b>Hareketleri yenile</b><span>Aynı yıldızlarla farklı hareketler; 4 haftada bir kendiliğinden yenilenir</span></div>${svg('chev', 'dim')}</li>
    ${deloadActive() ? '<li data-act="endDeload"><div><b>Hafif haftayı bitir</b><span>Normal set sayısına dön</span></div></li>' : '<li data-act="deload"><div><b>Hafif hafta başlat</b><span>7 gün boyunca birer set eksik</span></div></li>'}
  </ul></section>
  ${(S.banned || []).length ? `<h3 class="sect">Çıkarılan hareketler</h3><section class="card"><ul class="rows alts">${S.banned.map((id) => `<li><div><span>${EX[id].name}</span></div><button class="mbtn" data-act="unban" data-id="${id}">Geri al</button></li>`).join('')}</ul></section>` : ''}
  <h3 class="sect">Veri</h3>
  <section class="card"><ul class="rows opts">
    <li data-act="export"><div><b>Yedek al</b><span>${S.lastBackup ? 'Son yedek: ' + fmtDate(S.lastBackup) : 'Henüz yedek alınmadı'}</span></div>${svg('chev', 'dim')}</li>
    <li data-act="import"><div><b>Yedekten yükle</b><span>Mevcut kayıtların yerine geçer</span></div>${svg('chev', 'dim')}</li>
    <li data-act="reset"><div><b class="danger">Tüm kayıtları sil</b><span>Geri alınamaz</span></div>${svg('chev', 'dim')}</li>
  </ul></section>
  <input type="file" id="imp" accept="application/json,.json" hidden>
  <p class="note center">Kayıtlar yalnız bu telefonda tutulur. Daha doğal bir ses için iPhone'da Ayarlar, Erişilebilirlik, Seslendirilen İçerik, Sesler, Türkçe yolundan geliştirilmiş bir ses indirebilirsin; indirince burada görünür.</p>`;
}

function doneScreen(r) {
  const lv = levelOf(r.xp);
  return `<div class="donewrap"><div class="badge">${svg('check')}</div><h1>Eline sağlık</h1>
  <p class="meta">${r.title} · ${Math.max(1, Math.round(r.dur / 60))} dk · +${r.gain} puan</p>
  <section class="card padc lvl left"><div class="lvlrow"><span class="lvlno">${lv.lvl}</span><div><b>Seviye ${lv.lvl}${r.lvlUp ? ' · seviye atladın' : ''}</b><span>${r.xp} / ${lv.hi} puan</span>${bar(lv.pct)}</div></div></section>
  ${r.prs.length ? `<h3 class="sect">Yeni rekorlar</h3><section class="card"><ul class="rows">${r.prs.map((p) => `<li><span>${p.name}</span><b>${p.text}</b></li>`).join('')}</ul></section>` : ''}
  ${r.badges.length ? `<h3 class="sect">Yeni rozetler</h3><div class="badges">${r.badges.map((b) => `<div class="bdg on">${svg('star', 'bi')}<b>${b.name}</b><span>${b.desc}</span></div>`).join('')}</div>` : ''}
  <h3 class="sect">Bir sonraki sefer</h3>
  <section class="card"><ul class="rows">${r.notes.map((n) => `<li><span>${n.name}</span><b>${n.note}</b></li>`).join('')}</ul></section>
  <button class="btn primary" data-act="home">Tamam</button></div>`;
}

// ---------- Antrenman ----------
function startWorkout(di) {
  const day = planDays()[di], steps = [];
  if (S.settings.warmup) for (const id of WARMUP) steps.push({ kind: 'aux', ex: EX[id], sec: AUX_SEC, sect: 'Isınma' });
  for (const id of day.items) { const ex = EX[id], p = planOf(ex); for (let s = 1; s <= p.sets; s++) steps.push({ kind: 'set', ex, set: s, of: p.sets, target: p.target, w: p.w, sect: day.title }); }
  if (S.settings.finisher) for (const id of FINISHER) steps.push({ kind: 'aux', ex: EX[id], sec: AUX_SEC, sect: 'Yağ yakım' });
  if (S.settings.stretch) for (const id of STRETCH) steps.push({ kind: 'aux', ex: EX[id], sec: AUX_SEC, sect: 'Esneme' });
  const pr0 = replay().pr;
  W = { di, steps, i: 0, phase: 'work', res: {}, eff: {}, tg: {}, best: { ...pr0 }, pr0, newPR: {}, flash: '', tried: [], deload: deloadActive(),
    t0: Date.now(), val: 0, w: 0, left: 0, end: 0, running: false, iv: null, warned: false };
  keepAwake(true); route = { name: 'play' }; render(); enterStep();
}
const cur = () => W.steps[W.i];
const isTimed = (st) => st.kind === 'aux' || st.ex.timed;

function enterStep() {
  const st = cur(), ex = st.ex; stopTimer();
  W.side = 0;
  W.phase = 'work'; W.val = st.target; W.w = W.res[ex.id]?.at(-1)?.w ?? st.w; W.running = false; W.flash = '';
  if (st.kind === 'aux') {
    const fin = st.sect === 'Yağ yakım', first = W.steps[W.i - 1]?.sect !== st.sect;
    say(fin ? (first ? `Yağ yakım bitirişi. ${FINISHER.length} bölüm, ${st.sec} saniye, aralıksız. İlk hareket: ${ex.name}.` : `${ex.name}.`) : `${first ? st.sect + '. ' : ''}${ex.name}. ${st.sec} saniye.`);
    W.left = st.sec; startTimer();
  }
  else {
    W.tg[ex.id] = st.target;
    const tl = techLabel(ex), tech = tl ? ` Teknik: ${tl.replace(/sn/g, 'saniye')}.` : '';
    if (ex.timed) { W.left = st.target; say(st.set === 1 ? `${ex.name}. ${st.of} set, ${ex.side ? 'her yan ' : ''}${st.target} saniye.${ex.side ? ' Önce sol yan.' : ''} Hazır olunca başlat.` : `Set ${st.set}. Hazır olunca başlat.`); }
    else say(st.set === 1 ? `${ex.name}. ${st.of} set, ${st.target} tekrar${ex.each ? ', her taraf' : ''}${hasDb(ex) ? `, ${W.w} kilo` : ''}.${ex.side ? ' Önce sol taraf.' : ''}${tech}` : `Set ${st.set}. ${st.target} tekrar.${ex.side ? ' Sol taraf.' : ''}`);
  }
  renderPlay();
}
function startTimer() {
  W.running = true; W.warned = false; W.end = Date.now() + W.left * 1000;
  W.iv = setInterval(tick, 200);
}
function stopTimer() { if (W?.iv) clearInterval(W.iv); if (W) { W.iv = null; W.running = false; } }
function tick() {
  const left = Math.ceil((W.end - Date.now()) / 1000);
  if (left !== W.left) {
    W.left = left; const c = $('#clock'); if (c) c.textContent = mmss(left);
    if (W.phase === 'rest' && left === 5 && !W.warned) { W.warned = true; say('Hazırlan.'); }
    if (W.phase === 'work' && W.running) {
      const nx = W.steps[W.i + 1];
      if (left === 8 && cur().sect === 'Yağ yakım' && nx?.sect === 'Yağ yakım') say(`Sıradaki: ${nx.ex.name}.`);
      else if (left >= 1 && left <= 3) say(String(left));
    }
  }
  if (left <= 0) timerDone();
}
function timerDone() {
  const st = cur(); stopTimer();
  if (W.phase === 'rest' || st.kind === 'aux') return next();
  if (st.ex.side && W.side === 0) { W.side = 1; W.left = st.target; say('Yan değiştir. Sağ yan. Hazır olunca başlat.'); return renderPlay(); }
  setDone({ sec: st.target });
}
// Seti kaydeder, rekoru denetler; hareketin son setiyse zorluğu sorar.
function setDone(r) {
  const st = cur(), ex = st.ex;
  (W.res[ex.id] ??= []).push(r);
  if (better(ex, r, W.best[ex.id])) { if (W.pr0[ex.id]) { W.newPR[ex.id] = r; W.flash = `Yeni rekor: ${fmtSet(ex, r)}`; } W.best[ex.id] = r; }
  if (st.set === st.of) { W.phase = 'ask'; say(`${W.flash ? 'Yeni rekor! ' : ''}Bu hareket nasıldı?`); return renderPlay(); }
  afterSet();
}
function afterSet() {
  const nx = W.steps[W.i + 1], st = cur();
  if (!nx) return finish();
  if (nx.kind === 'aux') return next();
  const rec = W.flash && W.phase !== 'ask' ? 'Yeni rekor! ' : '';
  W.phase = 'rest'; W.left = S.settings.rest;
  say(`${rec}Dinlen. ${W.left} saniye. Sıradaki: ${nx.ex.id === st.ex.id ? `set ${nx.set}` : nx.ex.name}.`);
  startTimer(); renderPlay();
}
// Antrenman sırasında kalan setleri aynı işlevde başka hareketle değiştirir.
function swapNow() {
  const st = cur(), old = st.ex, day = planDays()[W.di];
  W.tried.push(old.id);
  let alts = alternatives(old.id, [...day.items, ...W.tried]);
  if (!alts.length) { W.tried = [old.id]; alts = alternatives(old.id, day.items); }
  if (!alts.length) return say('Bu bölgede başka hareket yok.');
  const ex = EX[alts[0]], p = planOf(ex);
  for (let k = W.i; k < W.steps.length; k++) if (W.steps[k].ex.id === old.id) Object.assign(W.steps[k], { ex, target: p.target, w: p.w });
  swapInDay(W.di, old.id, ex.id);
  enterStep();
}
function next() { stopTimer(); W.i++; if (W.i >= W.steps.length) return finish(); enterStep(); }
function finish() {
  stopTimer(); S.active = null;
  const day = planDays()[W.di], notes = [], items = [], prs = [], had = new Set(badges().filter((b) => b.on).map((b) => b.id));
  const lvl0 = levelOf(replay().xp).lvl;
  let gain = 0;
  for (const [id, sets] of Object.entries(W.res)) {
    const ex = EX[id]; items.push({ ex: id, sets, target: W.tg[id], eff: W.eff[id] || null });
    gain += sets.reduce((a, s) => a + setXP(ex, s), 0);
    notes.push({ name: ex.name, note: W.deload ? 'Hafif hafta: hedef değişmedi' : applyProgress(ex, sets, W.eff[id]) });
    if (W.newPR[id]) prs.push({ name: ex.name, text: fmtSet(ex, W.newPR[id]) });
  }
  const dur = Math.round((Date.now() - W.t0) / 1000);
  if (items.length) { const at = promoteDay(W.di); S.log.push({ date: ymd(), day: at, title: day.title, dur, items }); S.ptr = (at + 1) % 7; if (!W.deload) S.since += 1; save(); }
  const xp = replay().xp, lvlUp = levelOf(xp).lvl > lvl0, nb = badges().filter((b) => b.on && !had.has(b.id));
  keepAwake(false);
  say(`Antrenman tamamlandı. Eline sağlık.${lvlUp ? ` Seviye ${levelOf(xp).lvl} oldun.` : ''}${nb.length ? ` Yeni rozet: ${nb[0].name}.` : ''}`);
  W = null; selDay = nextIdx();
  route = { name: 'done', r: { title: day.title, dur, notes, prs, badges: nb, gain: Math.round(gain), xp, lvlUp } }; render();
}
function quit() {
  if (!confirm('Antrenmandan çıkılsın mı? Bu seansın kayıtları tutulmaz.')) return;
  stopTimer(); hush(); keepAwake(false); W = null; S.active = null; save(); route = { name: 'today' }; render();
}

function renderPlay() {
  const st = cur(), rest = W.phase === 'rest', shown = rest ? W.steps[W.i + 1] : st, ex = st.ex;
  $('#ptrack').style.width = `${(W.i / W.steps.length) * 100}%`;
  $('#pcount').textContent = `${W.i + 1}/${W.steps.length}`;
  view().mount($('#stage'));
  const sideOn = !rest && st.kind === 'set' && ex.side, sideChip = sideOn ? `<span class="chip sd">${sideName(W.side)} taraf · ${W.side + 1}/2</span>` : '';
  view().show({ ...shown.ex, tempo: shown.kind === 'aux' ? shown.ex.tempo : tempoFor(shown.ex), ...(shown.ex.side && shown.kind === 'set' ? { flip: (sideOn && W.side === 1) !== (shown.ex.side === 'R') } : {}) }, hasDb(shown.ex) ? (rest ? shown.w : W.w) : 0);
  const flash = W.flash ? `<p class="pill">${svg('star')}${W.flash}</p>` : '';
  let h;
  if (W.phase === 'ask') {
    h = `<p class="eyebrow">${ex.name} bitti</p><h2>Bu hareket nasıldı?</h2>${flash}
    <div class="effs"><button data-act="eff" data-e="kolay"><b>Kolay</b><span>Birkaç tekrar daha yapardım</span></button>
    <button data-act="eff" data-e="tam"><b>Tam kararında</b><span>Son tekrarlar zorladı</span></button>
    <button data-act="eff" data-e="zor"><b>Zor</b><span>Güçlükle bitirdim</span></button></div>`;
  } else if (rest) {
    h = `<p class="eyebrow">Dinlenme</p><div class="clock" id="clock">${mmss(W.left)}</div>${flash}
    <p class="nextup">Sıradaki: <b>${shown.ex.name}</b> · Set ${shown.set}/${shown.of}</p>
    <div class="row2"><button class="btn ghost" data-act="plus">+15 sn</button><button class="btn primary" data-act="skip">Geç</button></div>`;
  } else if (isTimed(st)) {
    const aux = st.kind === 'aux';
    h = `<p class="eyebrow">${st.sect}${aux ? '' : ` · Set ${st.set}/${st.of}`}</p><h2>${ex.name}</h2>
    ${sideChip ? `<div class="chips">${sideChip}</div>` : ''}<p class="tip1">${ex.tips[aux ? 0 : 1]}</p>
    <div class="clock" id="clock">${mmss(W.left)}</div>
    ${W.running ? `<button class="btn ghost" data-act="${aux ? 'skip' : 'early'}">${aux ? 'Geç' : 'Erken Bitir'}</button>` : '<button class="btn primary" data-act="go">Başlat</button>'}
    ${aux || W.running ? '' : '<button class="linkbtn" data-act="swapNow">Bu hareketi değiştir</button>'}`;
  } else {
    const tl = techLabel(ex);
    h = `<p class="eyebrow">${st.sect} · Set ${st.set}/${st.of}${W.deload ? ' · hafif hafta' : ''}</p><h2>${ex.name}</h2>
    <div class="chips">${sideChip}${tl ? `<span class="chip t">Teknik: ${tl}</span>` : ''}${chips(ex)}</div>
    <div class="steppers">
      <div class="stepper"><label>Tekrar${ex.each ? ' (her taraf)' : ''}</label><div class="pm"><button data-act="dec" aria-label="Azalt">−</button><b id="val">${W.val}</b><button data-act="inc" aria-label="Artır">+</button></div><small>Hedef ${st.target}</small></div>
      ${hasDb(ex) ? `<div class="stepper"><label>Ağırlık</label><div class="wchips">${weights().map((w) => `<button class="${w === W.w ? 'on' : ''}" data-act="w" data-w="${w}">${w}</button>`).join('')}</div><small>kg · ${ex.equip === 'db1' ? 'tek dambıl' : 'her dambıl'}</small></div>` : ''}
    </div>
    ${sideOn && W.side === 0 ? '<button class="btn primary" data-act="sideDone">Sol Taraf Tamam</button>' : '<button class="btn primary" data-act="doneSet">Seti Tamamladım</button>'}
    <button class="linkbtn" data-act="swapNow">Bu hareketi değiştir</button>`;
  }
  $('#panel').innerHTML = h;
  persistW();
}
// Süren antrenmanı saklar: sayfa kapanırsa kaldığı yerden sürer.
function persistW() {
  const done = W.phase !== 'work';
  S.active = { at: Date.now(), di: W.di, i: W.i + (done ? 1 : 0), elapsed: Math.round((Date.now() - W.t0) / 1000), res: W.res, eff: W.eff, tg: W.tg, newPR: W.newPR, deload: W.deload,
    steps: W.steps.map(({ ex, ...r }) => ({ ...r, id: ex.id })) };
  save();
}
function resumeWorkout() {
  const A = S.active, pr0 = replay().pr, best = { ...pr0 };
  for (const [id, sets] of Object.entries(A.res)) for (const r of sets) if (better(EX[id], r, best[id])) best[id] = r;
  W = { di: A.di, steps: A.steps.filter((s) => EX[s.id]).map(({ id, ...r }) => ({ ...r, ex: EX[id] })), i: A.i, phase: 'work', res: A.res, eff: A.eff, tg: A.tg, best, pr0, newPR: A.newPR || {}, flash: '', tried: [], deload: A.deload,
    t0: Date.now() - A.elapsed * 1000, val: 0, w: 0, left: 0, end: 0, running: false, iv: null, warned: false };
  keepAwake(true); route = { name: 'play' }; render();
  if (W.i >= W.steps.length) return finish();
  enterStep();
}
const activeOk = () => S.active && Date.now() - S.active.at < 12 * 3600e3 && Object.keys(S.active.res || {}).length + S.active.i > 0;

// ---------- Çizim ve olaylar ----------
const TABS = [['today', 'Bugün', 'today'], ['lib', 'Hareketler', 'lib'], ['prog', 'İlerleme', 'prog'], ['set', 'Ayarlar', 'set']];
function render() {
  const n = route.name, full = n === 'play' || n === 'done' || n === 'ex' || n === 'goals';
  if (n !== 'play' && n !== 'ex') viewer?.unmount();
  document.body.classList.toggle('full', full);
  tabs.innerHTML = TABS.map(([r, label, ic]) => `<button class="${n === r ? 'on' : ''}" data-act="tab" data-r="${r}">${svg(ic)}<span>${label}</span></button>`).join('');
  if (n === 'play') {
    app.innerHTML = `<div class="player"><div class="pbar"><button class="icon" data-act="quit" aria-label="Çık">${svg('x')}</button><div class="ptrack"><i id="ptrack"></i></div><span id="pcount"></span></div>
      <div class="stagewrap"><div class="stage" id="stage"></div></div><div class="panel" id="panel"></div></div>`;
    return;
  }
  app.innerHTML = n === 'today' ? today() : n === 'lib' ? library() : n === 'prog' ? progress() : n === 'set' ? settings() : n === 'done' ? doneScreen(route.r) : n === 'goals' ? goals() : detail(route.id);
  if (n === 'ex') { const ex = EX[route.id]; view().mount($('#stage')); view().show({ ...ex, tempo: ex.aux ? ex.tempo : tempoFor(ex) }, hasDb(ex) ? progOf(ex).w : 0); }
  if (lastRoute !== n + (route.id || '')) window.scrollTo(0, 0);
  lastRoute = n + (route.id || '');
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, d = el.dataset;
  switch (a) {
    case 'tab': route = { name: d.r }; return render();
    case 'day': selDay = +d.i; return render();
    case 'ex': route = { name: 'ex', id: d.id, di: d.di ? +d.di : route.name === 'ex' ? route.di : null, from: route.name === 'ex' ? route.from : route }; return render();
    case 'swap': swapInDay(route.di, route.id, d.alt); route = { name: 'today' }; return render();
    case 'swapNow': return swapNow();
    case 'ban': if (!banEx(route.id)) { alert('Bu bölgede başka hareket kalmadığı için çıkarılamıyor.'); return; } route = route.from || { name: 'today' }; return render();
    case 'unban': unbanEx(d.id || route.id); return render();
    case 'back': route = route.from || { name: 'lib' }; return render();
    case 'home': route = { name: 'today' }; return render();
    case 'start': return startWorkout(selDay);
    case 'goals': draft = { ...defStars(), ...(S.stars ? { yan: S.stars.karin ?? 3, bel: S.stars.yan ?? S.stars.karin ?? 3 } : {}), ...(S.stars || {}) }; route = { name: 'goals' }; return render();
    case 'star': draft[d.r] = +d.n; return render();
    case 'saveGoals': setStars(draft); selDay = 0; route = { name: 'today' }; return render();
    case 'shuffle': reshuffle(); selDay = nextIdx(); route = { name: 'today' }; return render();
    case 'quit': return quit();
    case 'inc': case 'dec': W.val = Math.max(0, W.val + (a === 'inc' ? 1 : -1)); $('#val').textContent = W.val; return;
    case 'w': W.w = +d.w; return renderPlay();
    case 'sideDone': W.side = 1; say(`Şimdi sağ taraf. ${W.val} tekrar.`); return renderPlay();
    case 'saveBody': {
      const kg = num($('#bkg').value), bel = num($('#bbel').value);
      if (kg == null && bel == null) return alert('Kilo ya da bel ölçüsünden en az birini gir.');
      S.body = (S.body || []).filter((b) => b.date !== ymd()); S.body.push({ date: ymd(), ...(kg != null ? { kg } : {}), ...(bel != null ? { bel } : {}) }); save(); return render();
    }
    case 'delBody': if (confirm('Son ölçü silinsin mi?')) { S.body.pop(); save(); render(); } return;
    case 'backupLater': { const t = new Date(Date.now() + 7 * 864e5); S.backupSnooze = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; save(); return render(); }
    case 'voiceTest': return say('Merhaba. Set bir. On iki tekrar, yedi kilo.', true);
    case 'voiceNext': nextVoice(); save(); say('Merhaba. Bu ses seçildi.', true); return render();
    case 'resume': return resumeWorkout();
    case 'dropActive': S.active = null; save(); return render();
    case 'key': return lockKey(d.n);
    case 'doneSet': return setDone({ r: W.val, w: hasDb(cur().ex) ? W.w : 0 });
    case 'go': say('Başla.'); startTimer(); return renderPlay();
    case 'early': { const st = cur(), sec = Math.max(0, st.target - W.left); stopTimer(); return setDone({ sec }); }
    case 'eff': W.eff[cur().ex.id] = d.e; return afterSet();
    case 'skip': return next();
    case 'plus': W.end += 15000; W.warned = false; return tick();
    case 'deload': startDeload(); return render();
    case 'endDeload': S.deloadUntil = null; save(); return render();
    case 'snooze': snoozeDeload(); return render();
    case 'bar': {
      const ex = EX[route.id], x = historyOf(route.id).slice(-10)[+d.i];
      $('#chartTip').textContent = `${fmtDate(x.date)}: ${x.score} puan · ${x.sets.map((s) => fmtSet(ex, s).replace(' tekrar', '')).join(' · ')}`;
      document.querySelectorAll('.chart .cb').forEach((b, i) => b.classList.toggle('sel', i === +d.i)); return;
    }
    case 'tog': S.settings[d.k] = !S.settings[d.k]; save(); return render();
    case 'rest': S.settings.rest = Math.min(120, Math.max(15, S.settings.rest + +d.d)); save(); return render();
    case 'sw': {
      const w = +d.w, ws = S.settings.weights;
      if (ws.includes(w)) { if (ws.length > 1) S.settings.weights = ws.filter((x) => x !== w); } else ws.push(w);
      save(); return render();
    }
    case 'export': return exportData();
    case 'import': return $('#imp').click();
    case 'reset': if (confirm('Tüm antrenman kayıtları ve hedefler silinsin mi? Bu işlem geri alınamaz.')) { resetAll(); selDay = 0; draft = defStars(); route = { name: 'goals' }; render(); } return;
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  try { replaceAll(JSON.parse(await e.target.files[0].text())); selDay = nextIdx(); alert('Yedek yüklendi.'); render(); }
  catch (err) { alert('Yedek yüklenemedi: ' + err.message); }
});

// ---------- Tuşlu hızlı giriş ----------
const PIN = '555';
let lockBuf = '';
function showLock() {
  if (!S.settings.lock || sessionStorage.getItem('es.ok')) return;
  const el = document.createElement('div'); el.id = 'lock';
  el.innerHTML = `<div class="lockin"><p class="eyebrow">Evde Spor</p><h1>Hoş geldin</h1><div class="dots"><i></i><i></i><i></i></div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'sil'].map((n) => (n === '' ? '<span></span>' : `<button data-act="key" data-n="${n}">${n === 'sil' ? '⌫' : n}</button>`)).join('')}</div></div>`;
  document.body.appendChild(el);
}
function lockKey(n) {
  const el = $('#lock'); if (!el) return;
  lockBuf = n === 'sil' ? lockBuf.slice(0, -1) : (lockBuf + n).slice(-PIN.length);
  el.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < lockBuf.length));
  if (lockBuf === PIN) { sessionStorage.setItem('es.ok', '1'); el.classList.add('out'); setTimeout(() => el.remove(), 220); }
  else if (lockBuf.length === PIN.length) { el.classList.add('no'); setTimeout(() => { lockBuf = ''; el.classList.remove('no'); el.querySelectorAll('.dots i').forEach((d) => d.classList.remove('on')); }, 380); }
}
showLock();
navigator.storage?.persist?.().catch(() => {}); // tarayıcı kayıtları kendiliğinden silmesin

window.__es = { view, EX }; // tarayıcıdan poz denetimi için
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
