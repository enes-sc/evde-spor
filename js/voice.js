// Türkçe sesli yönlendirme ve ekranı açık tutma.
import { S } from './store.js';

let voice = null;
const ok = 'speechSynthesis' in window;
function pick() {
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'tr-TR') || vs.find((v) => (v.lang || '').toLowerCase().startsWith('tr')) || null;
}
if (ok) { pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }

export function say(text) {
  if (!ok || !S.settings.voice) return;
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
