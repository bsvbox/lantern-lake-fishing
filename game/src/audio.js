// Tiny WebAudio synth: splashes, reel clicks, a catch chime, soft lake air.
// Everything is generated; no audio files, no network.
let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    lakeAir();
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.15, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, filterFreq, gain = 0.2, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A slow filtered-noise wash so the lake feels alive under everything.
function lakeAir() {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noise(0.28, 2400, 0.10); tone(620, 0.22, 'sine', 0.04, 240); },
  splash(big = false) { noise(big ? 0.5 : 0.3, big ? 900 : 1300, big ? 0.3 : 0.18); },
  plip() { tone(880, 0.12, 'sine', 0.08, 520); },
  bite() { tone(1180, 0.1, 'square', 0.05); tone(1180, 0.12, 'square', 0.05, null, 0.13); },
  reel() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.018); },
  strain() { tone(140, 0.16, 'sawtooth', 0.035, 110); },
  snap() { noise(0.12, 3600, 0.25); tone(1500, 0.2, 'sine', 0.1, 300); },
  catchJingle(rare = false) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.14, null, i * 0.09));
  },
  coin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.07); },
  buy() { tone(784, 0.12, 'triangle', 0.12); tone(1047, 0.2, 'triangle', 0.12, null, 0.08); },
  denied() { tone(220, 0.18, 'square', 0.06, 185); },
  bird() { tone(2400, 0.09, 'sine', 0.025, 2900); tone(2600, 0.08, 'sine', 0.02, 2200, 0.12); },
};
