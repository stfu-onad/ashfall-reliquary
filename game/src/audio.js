// audio.js — tiny WebAudio synth: card snaps, hits, block, embers, coins.
// No audio files; every sound is an oscillator/noise envelope made here.
let ctx = null;
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}
export const sfx = {
  card() { noise(0.09, 0.07, 2400); tone(620, 0.07, 'triangle', 0.05, 880); },
  hit(big = false) { noise(0.14, big ? 0.2 : 0.12, 500); tone(big ? 90 : 130, 0.18, 'sawtooth', 0.1, 45); },
  block() { tone(340, 0.12, 'square', 0.05, 260); noise(0.06, 0.05, 1600); },
  ember() { noise(0.3, 0.08, 700); tone(220, 0.25, 'sawtooth', 0.04, 440); },
  hurt() { tone(180, 0.2, 'sawtooth', 0.12, 80); noise(0.12, 0.1, 400); },
  coin() { tone(1320, 0.09, 'sine', 0.08); tone(1760, 0.14, 'sine', 0.08, null, 0.07); },
  heal() { tone(523, 0.2, 'sine', 0.08); tone(784, 0.28, 'sine', 0.08, null, 0.1); },
  power() { tone(392, 0.3, 'triangle', 0.1, 784); },
  turn() { tone(440, 0.1, 'triangle', 0.06, 554); },
  die() { tone(300, 0.5, 'sawtooth', 0.1, 40); noise(0.4, 0.1, 300); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)); },
  click() { tone(800, 0.05, 'triangle', 0.05); },
};
