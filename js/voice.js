// Türkçe sesli yönlendirme ve ekranı açık tutma.
import { S } from './store.js';

let voice = null;
const ok = 'speechSynthesis' in window;
// Geliştirilmiş/premium sesler öne alınır; kullanıcı Ayarlar'dan başka ses seçebilir.
const rank = (v) => (/premium|enhanced|geliştirilmiş|yüksek/i.test(v.name) ? 0 : /siri/i.test(v.name) ? 1 : /compact|eloquence/i.test(v.name + v.voiceURI) ? 3 : 2);
export function voices() {
  if (!ok) return [];
  return speechSynthesis.getVoices().filter((v) => (v.lang || '').toLowerCase().startsWith('tr')).sort((a, b) => rank(a) - rank(b));
}
function pick() { const vs = voices(); voice = vs.find((v) => v.name === S.settings.voiceName) || vs[0] || null; }
if (ok) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }
export const voiceName = () => { pick(); return voice?.name || ''; };
export function nextVoice() {
  const vs = voices(); if (!vs.length) return;
  pick(); voice = vs[(vs.indexOf(voice) + 1) % vs.length]; S.settings.voiceName = voice.name;
}

export function say(text, force) {
  if (!ok || (!S.settings.voice && !force)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'tr-TR'; if (voice) u.voice = voice; u.rate = 1.02;
  speechSynthesis.speak(u);
}
export const hush = () => ok && speechSynthesis.cancel();

let lock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen');
    else if (!on && lock) { await lock.release(); lock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (lock && document.visibilityState === 'visible') keepAwake(true); });
