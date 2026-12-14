import { EX, MAIN, DAYS, WARMUP, STRETCH, AUX_SEC, MUSCLE } from './data.js';
import { S, save, replaceAll, resetAll, ymd, dayIdx, hasDb, weights, progOf, fmtTarget, applyProgress, streak, weekDone } from './store.js';
import { Viewer } from './rig.js';
import { say, hush, keepAwake } from './voice.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), tabs = $('#tabs');
let viewer = null;
const view = () => (viewer ??= new Viewer());
let route = { name: 'today' };
let selDay = dayIdx();
let W = null; // süren antrenman

const IC = {
  today: '<path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z"/>',
  lib: '<path d="M3 9v6M6.5 6.5v11M17.5 6.5v11M21 9v6M6.5 12h11"/>',
  prog: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  chev: '<path d="m9 6 6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const svg = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
const chips = (ex) => [...ex.prim.map((m) => `<span class="chip p">${MUSCLE[m]}</span>`), ...ex.sec.map((m) => `<span class="chip s">${MUSCLE[m]}</span>`)].join('');
const equipLabel = (ex) => ({ db: 'Çift dambıl', db1: 'Tek dambıl', bw: 'Vücut ağırlığı' })[ex.equip];

function estMin(day) {
  let s = 0;
  for (const id of day.items) { const ex = EX[id], p = progOf(ex); s += p.sets * ((ex.timed ? p.target : 40) + S.settings.rest); }
  if (S.settings.warmup) s += WARMUP.length * AUX_SEC;
  if (S.settings.stretch) s += STRETCH.length * AUX_SEC;
  return Math.round(s / 60);
}

// ---------- Ekranlar ----------
function today() {
  const t = dayIdx(), done = weekDone(), day = DAYS[selDay];
  const date = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `
  <header class="top"><div><p class="eyebrow">${date}</p><h1>Evde Spor</h1></div>
    <div class="streak"><b>${streak()}</b><span>gün seri</span></div></header>
  <div class="week">${DAYS.map((d, i) => `<button class="day ${i === selDay ? 'sel' : ''} ${i === t ? 'now' : ''} ${done[i] ? 'done' : ''}" data-act="day" data-i="${i}"><span>${d.short}</span><i>${done[i] ? svg('check') : ''}</i></button>`).join('')}</div>
  <section class="card hero">
    <p class="eyebrow">${selDay === t ? 'Bugünün antrenmanı' : 'Seçili gün'}</p>
    <h2>${day.title}</h2>
    <p class="meta">${day.items.length} hareket · yaklaşık ${estMin(day)} dk${S.settings.warmup ? ' · ısınma' : ''}${S.settings.stretch ? ' · esneme' : ''}</p>
    <ul class="exlist">${day.items.map((id) => { const ex = EX[id]; return `<li data-act="ex" data-id="${id}"><span class="num"></span><div><b>${ex.name}</b><span>${fmtTarget(ex)}</span></div>${svg('chev', 'dim')}</li>`; }).join('')}</ul>
    <button class="btn primary" data-act="start">Antrenmana Başla</button>
  </section>`;
}

function library() {
  const seen = new Set();
  const groups = DAYS.slice(0, 6).map((d) => ({ title: d.title, items: d.items.filter((id) => !seen.has(id) && seen.add(id)) }));
  groups.push({ title: 'Tüm Vücut', items: ['thruster'] }, { title: 'Isınma', items: WARMUP }, { title: 'Esneme', items: STRETCH });
  return `<header class="top"><div><p class="eyebrow">${MAIN.length} hareket</p><h1>Hareketler</h1></div></header>
  ${groups.map((g) => `<h3 class="sect">${g.title}</h3><section class="card"><ul class="exlist">${g.items.map((id) => { const ex = EX[id]; return `<li data-act="ex" data-id="${id}"><span class="num"></span><div><b>${ex.name}</b><span>${equipLabel(ex)} · ${ex.prim.map((m) => MUSCLE[m]).join(', ')}</span></div>${svg('chev', 'dim')}</li>`; }).join('')}</ul></section>`).join('')}`;
}

function detail(id) {
  const ex = EX[id];
  const hist = S.log.filter((l) => l.items.some((it) => it.ex === id)).slice(-5).reverse();
  return `<div class="detail">
  <div class="stagewrap"><div class="stage" id="stage"></div>
    <button class="icon float" data-act="back">${svg('back')}</button><p class="hint">Çevirmek için sürükle</p></div>
  <div class="pad">
    <p class="eyebrow">${equipLabel(ex)}</p><h2>${ex.name}</h2>
    <div class="chips">${chips(ex)}</div>
    ${ex.aux ? '' : `<div class="level"><span>Şu anki hedefin</span><b>${fmtTarget(ex)}</b></div>`}
    <h3 class="sect">Doğru form</h3>
    <ol class="tips">${ex.tips.map((t) => `<li>${t}</li>`).join('')}</ol>
    ${hist.length ? `<h3 class="sect">Son kayıtlar</h3><section class="card"><ul class="rows">${hist.map((l) => { const it = l.items.find((x) => x.ex === id); return `<li><span>${fmtDate(l.date)}</span><b>${it.sets.map((s) => (ex.timed ? s.sec + ' sn' : s.r + (s.w ? '×' + s.w : ''))).join(' · ')}</b></li>`; }).join('')}</ul></section>` : ''}
  </div></div>`;
}
const fmtDate = (d) => new Date(d + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

function progress() {
  const wk = weekDone().filter(Boolean).length, mins = Math.round(S.log.reduce((a, l) => a + (l.dur || 0), 0) / 60);
  return `<header class="top"><div><p class="eyebrow">Gelişim</p><h1>İlerleme</h1></div></header>
  <div class="tiles"><div class="tile"><b>${S.log.length}</b><span>antrenman</span></div><div class="tile"><b>${wk}/7</b><span>bu hafta</span></div><div class="tile"><b>${mins}</b><span>dakika</span></div></div>
  <h3 class="sect">Hareket hedefleri</h3>
  <section class="card"><ul class="rows">${MAIN.map((ex) => `<li data-act="ex" data-id="${ex.id}"><span>${ex.name}</span><b>${fmtTarget(ex)}</b></li>`).join('')}</ul></section>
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
    ${tog('voice', 'Sesli yönlendirme', 'Türkçe komutlar')}${tog('warmup', 'Isınma', 'Başta 3 hareket')}${tog('stretch', 'Esneme', 'Sonda 3 hareket')}
  </ul></section>
  <h3 class="sect">Veri</h3>
  <section class="card"><ul class="rows opts">
    <li data-act="export"><div><b>Yedek al</b><span>Kayıtları dosyaya indir</span></div>${svg('chev', 'dim')}</li>
    <li data-act="import"><div><b>Yedekten yükle</b><span>Mevcut kayıtların yerine geçer</span></div>${svg('chev', 'dim')}</li>
    <li data-act="reset"><div><b class="danger">Tüm kayıtları sil</b><span>Geri alınamaz</span></div>${svg('chev', 'dim')}</li>
  </ul></section>
  <input type="file" id="imp" accept="application/json,.json" hidden>
  <p class="note center">Kayıtlar yalnız bu telefonda tutulur.</p>`;
}

function doneScreen(r) {
  return `<div class="donewrap"><div class="badge">${svg('check')}</div><h1>Eline sağlık</h1>
  <p class="meta">${r.title} · ${Math.max(1, Math.round(r.dur / 60))} dk</p>
  <h3 class="sect">Bir sonraki sefer</h3>
  <section class="card"><ul class="rows">${r.notes.map((n) => `<li><span>${n.name}</span><b>${n.note}</b></li>`).join('')}</ul></section>
  <button class="btn primary" data-act="home">Tamam</button></div>`;
}

// ---------- Antrenman ----------
function startWorkout(di) {
  const day = DAYS[di], steps = [];
  if (S.settings.warmup) for (const id of WARMUP) steps.push({ kind: 'aux', ex: EX[id], sec: AUX_SEC, sect: 'Isınma' });
  for (const id of day.items) { const ex = EX[id], p = progOf(ex); for (let s = 1; s <= p.sets; s++) steps.push({ kind: 'set', ex, set: s, of: p.sets, target: p.target, w: p.w, sect: day.title }); }
  if (S.settings.stretch) for (const id of STRETCH) steps.push({ kind: 'aux', ex: EX[id], sec: AUX_SEC, sect: 'Esneme' });
  W = { di, steps, i: 0, phase: 'work', res: {}, t0: Date.now(), val: 0, w: 0, left: 0, end: 0, running: false, iv: null, warned: false };
  keepAwake(true); route = { name: 'play' }; render(); enterStep();
}
const cur = () => W.steps[W.i];
const isTimed = (st) => st.kind === 'aux' || st.ex.timed;

function enterStep() {
  const st = cur(); stopTimer();
  W.phase = 'work'; W.val = st.target; W.w = W.res[st.ex.id]?.at(-1)?.w ?? st.w; W.running = false;
  if (st.kind === 'aux') { say(`${st.sect}. ${st.ex.name}. ${st.sec} saniye.`); W.left = st.sec; startTimer(); }
  else if (st.ex.timed) { W.left = st.target; say(st.set === 1 ? `${st.ex.name}. ${st.of} set, ${st.target} saniye. Hazır olunca başlat.` : `Set ${st.set}. Hazır olunca başlat.`); }
  else say(st.set === 1 ? `${st.ex.name}. ${st.of} set, ${st.target} tekrar${st.ex.each ? ', her bacak' : ''}${hasDb(st.ex) ? `, ${W.w} kilo` : ''}.` : `Set ${st.set}. ${st.target} tekrar.`);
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
  }
  if (left <= 0) timerDone();
}
function timerDone() {
  const st = cur(); stopTimer();
  if (W.phase === 'rest') return next();
  if (st.kind === 'aux') return next();
  record({ sec: st.target }); afterSet();
}
function record(r) { (W.res[cur().ex.id] ??= []).push(r); }
function afterSet() {
  const nx = W.steps[W.i + 1];
  if (!nx) return finish();
  if (nx.kind === 'aux') return next();
  W.phase = 'rest'; W.left = S.settings.rest;
  say(`Dinlen. ${W.left} saniye. Sıradaki: ${nx.ex.id === cur().ex.id ? `set ${nx.set}` : nx.ex.name}.`);
  startTimer(); renderPlay();
}
function next() { stopTimer(); W.i++; if (W.i >= W.steps.length) return finish(); enterStep(); }
function finish() {
  stopTimer();
  const day = DAYS[W.di], notes = [], items = [];
  for (const [id, sets] of Object.entries(W.res)) { const ex = EX[id]; items.push({ ex: id, sets }); notes.push({ name: ex.name, note: applyProgress(ex, sets) }); }
  const dur = Math.round((Date.now() - W.t0) / 1000);
  if (items.length) { S.log.push({ date: ymd(), day: W.di, title: day.title, dur, items }); save(); }
  keepAwake(false); say('Antrenman tamamlandı. Eline sağlık.');
  W = null; route = { name: 'done', r: { title: day.title, dur, notes } }; render();
}
function quit() {
  if (!confirm('Antrenmandan çıkılsın mı? Bu seansın kayıtları tutulmaz.')) return;
  stopTimer(); hush(); keepAwake(false); W = null; route = { name: 'today' }; render();
}

function renderPlay() {
  const st = cur(), rest = W.phase === 'rest', shown = rest ? W.steps[W.i + 1] : st, ex = st.ex;
  $('#ptrack').style.width = `${(W.i / W.steps.length) * 100}%`;
  $('#pcount').textContent = `${W.i + 1}/${W.steps.length}`;
  view().mount($('#stage')); view().show(shown.ex, hasDb(shown.ex) ? (rest ? shown.w : W.w) : 0);
  let h;
  if (rest) {
    const nx = shown;
    h = `<p class="eyebrow">Dinlenme</p><div class="clock" id="clock">${mmss(W.left)}</div>
    <p class="nextup">Sıradaki: <b>${nx.ex.name}</b> · Set ${nx.set}/${nx.of}</p>
    <div class="row2"><button class="btn ghost" data-act="plus">+15 sn</button><button class="btn primary" data-act="skip">Geç</button></div>`;
  } else if (isTimed(st)) {
    const aux = st.kind === 'aux';
    h = `<p class="eyebrow">${st.sect}${aux ? '' : ` · Set ${st.set}/${st.of}`}</p><h2>${ex.name}</h2>
    <p class="tip1">${ex.tips[aux ? 0 : 1]}</p>
    <div class="clock" id="clock">${mmss(W.left)}</div>
    ${W.running ? `<button class="btn ghost" data-act="${aux ? 'skip' : 'early'}">${aux ? 'Geç' : 'Erken Bitir'}</button>` : '<button class="btn primary" data-act="go">Başlat</button>'}`;
  } else {
    h = `<p class="eyebrow">${st.sect} · Set ${st.set}/${st.of}</p><h2>${ex.name}</h2>
    <div class="chips">${chips(ex)}</div>
    <div class="steppers">
      <div class="stepper"><label>Tekrar${ex.each ? ' (her bacak)' : ''}</label><div class="pm"><button data-act="dec" aria-label="Azalt">−</button><b id="val">${W.val}</b><button data-act="inc" aria-label="Artır">+</button></div><small>Hedef ${st.target}</small></div>
      ${hasDb(ex) ? `<div class="stepper"><label>Ağırlık</label><div class="wchips">${weights().map((w) => `<button class="${w === W.w ? 'on' : ''}" data-act="w" data-w="${w}">${w}</button>`).join('')}</div><small>kg · ${ex.equip === 'db1' ? 'tek dambıl' : 'her dambıl'}</small></div>` : ''}
    </div>
    <button class="btn primary" data-act="doneSet">Seti Tamamladım</button>`;
  }
  $('#panel').innerHTML = h;
}

// ---------- Çizim ve olaylar ----------
const TABS = [['today', 'Bugün', 'today'], ['lib', 'Hareketler', 'lib'], ['prog', 'İlerleme', 'prog'], ['set', 'Ayarlar', 'set']];
function render() {
  const n = route.name, full = n === 'play' || n === 'done' || n === 'ex';
  if (n !== 'play' && n !== 'ex') viewer?.unmount();
  document.body.classList.toggle('full', full);
  tabs.innerHTML = TABS.map(([r, label, ic]) => `<button class="${n === r ? 'on' : ''}" data-act="tab" data-r="${r}">${svg(ic)}<span>${label}</span></button>`).join('');
  if (n === 'play') {
    app.innerHTML = `<div class="player"><div class="pbar"><button class="icon" data-act="quit" aria-label="Çık">${svg('x')}</button><div class="ptrack"><i id="ptrack"></i></div><span id="pcount"></span></div>
      <div class="stage" id="stage"></div><div class="panel" id="panel"></div></div>`;
    return;
  }
  app.innerHTML = n === 'today' ? today() : n === 'lib' ? library() : n === 'prog' ? progress() : n === 'set' ? settings() : n === 'done' ? doneScreen(route.r) : detail(route.id);
  if (n === 'ex') { const ex = EX[route.id]; view().mount($('#stage')); view().show(ex, hasDb(ex) ? progOf(ex).w : 0); }
  window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, d = el.dataset;
  switch (a) {
    case 'tab': route = { name: d.r }; return render();
    case 'day': selDay = +d.i; return render();
    case 'ex': route = { name: 'ex', id: d.id, from: route }; return render();
    case 'back': route = route.from || { name: 'lib' }; return render();
    case 'home': route = { name: 'today' }; return render();
    case 'start': return startWorkout(selDay);
    case 'quit': return quit();
    case 'inc': case 'dec': W.val = Math.max(0, W.val + (a === 'inc' ? 1 : -1)); $('#val').textContent = W.val; return;
    case 'w': W.w = +d.w; return renderPlay();
    case 'doneSet': record({ r: W.val, w: hasDb(cur().ex) ? W.w : 0 }); return afterSet();
    case 'go': say('Başla.'); startTimer(); return renderPlay();
    case 'early': { const st = cur(), sec = Math.max(0, st.target - W.left); stopTimer(); record({ sec }); return afterSet(); }
    case 'skip': return next();
    case 'plus': W.end += 15000; W.warned = false; return tick();
    case 'tog': S.settings[d.k] = !S.settings[d.k]; save(); return render();
    case 'rest': S.settings.rest = Math.min(120, Math.max(15, S.settings.rest + +d.d)); save(); return render();
    case 'sw': {
      const w = +d.w, ws = S.settings.weights;
      if (ws.includes(w)) { if (ws.length > 1) S.settings.weights = ws.filter((x) => x !== w); } else ws.push(w);
      save(); return render();
    }
    case 'export': {
      const url = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
      const l = Object.assign(document.createElement('a'), { href: url, download: `evde-spor-yedek-${ymd()}.json` });
      l.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); return;
    }
    case 'import': return $('#imp').click();
    case 'reset': if (confirm('Tüm antrenman kayıtları ve hedefler silinsin mi? Bu işlem geri alınamaz.')) { resetAll(); render(); } return;
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  try { replaceAll(JSON.parse(await e.target.files[0].text())); alert('Yedek yüklendi.'); render(); }
  catch (err) { alert('Yedek yüklenemedi: ' + err.message); }
});

window.__es = { view, EX }; // tarayıcıdan poz denetimi için
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
