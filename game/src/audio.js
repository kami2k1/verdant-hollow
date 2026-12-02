// Verdant Hollow — all sounds are synthesized with WebAudio, so the game
// ships no audio files and plays with no network request.

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ac.currentTime + at);
  g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

function noise(at, dur, gain = 0.08, lowpass = 1200) {
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(ac.currentTime + at);
}

export const SOUNDS = {
  plant() { tone(420, 0, 0.12, 'triangle', 0.14); tone(640, 0.06, 0.1, 'sine', 0.1); },
  water() { noise(0, 0.35, 0.09, 900); tone(300, 0.05, 0.2, 'sine', 0.05); },
  harvest() { tone(523, 0, 0.12, 'sine', 0.12); tone(659, 0.08, 0.12, 'sine', 0.12); tone(784, 0.16, 0.18, 'sine', 0.12); },
  coin() { tone(988, 0, 0.1, 'square', 0.05); tone(1319, 0.07, 0.16, 'square', 0.05); },
  weed() { noise(0, 0.15, 0.1, 500); },
  clear() { tone(220, 0, 0.12, 'triangle', 0.1); },
  error() { tone(140, 0, 0.18, 'sawtooth', 0.06); },
  day() { tone(392, 0, 0.14, 'sine', 0.1); tone(523, 0.12, 0.14, 'sine', 0.1); tone(659, 0.24, 0.2, 'sine', 0.1); },
};

export function playSound(name, muted) {
  if (muted) return;
  const fn = SOUNDS[name];
  if (fn) {
    try { fn(); } catch { /* audio is best-effort */ }
  }
}
