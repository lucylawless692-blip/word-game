// WebAudio synth: every sound is built from oscillators and noise, no files,
// no network. Created lazily on the first user gesture.

let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function clink(when = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + when;
  const dur = 0.08;
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000;
  const g = c.createGain(); g.gain.value = 0.15;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  pick() { tone(660, 0.06, 'triangle', 0.08); },
  place() { tone(440, 0.07, 'triangle', 0.09); clink(); },
  bad() { tone(140, 0.18, 'sawtooth', 0.07, 0, -60); },
  forge(big) {
    clink(0); clink(0.09);
    tone(196, 0.35, 'sine', 0.16, 0, 60);
    tone(392, 0.3, 'triangle', 0.1, 0.05);
    if (big) { tone(587, 0.4, 'triangle', 0.1, 0.12); tone(784, 0.5, 'sine', 0.08, 0.2); }
  },
  slag() { tone(90, 0.3, 'square', 0.05, 0, -30); },
  roundEnd() { tone(523, 0.15, 'triangle', 0.1); tone(392, 0.25, 'triangle', 0.1, 0.14); },
  gameOver() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.13)); },
};
