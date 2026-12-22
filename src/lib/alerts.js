// Sound, system notifications and screen wake-lock for the admin screen.
let ctx;
let wakeLock;

export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* no audio support */ }
}
export const audioReady = () => ctx?.state === 'running';

export function chime() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [784, 1047, 1319].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const s = t + i * 0.16;
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.5, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start(s);
    o.stop(s + 0.65);
  });
}

export async function enableSystemNotifications() {
  if ('Notification' in window && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch { /* ignore */ }
  }
}

export function systemNotify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/logo.jpeg', tag: title });
  } catch { /* some mobile browsers only allow notifications via a service worker */ }
}

export async function keepScreenOn() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch { /* not supported or denied */ }
}
