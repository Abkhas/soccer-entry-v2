// audio.js — original synthesised sounds only: whistle, kick, crowd swell.
// One job: WebAudio bleeps, never a file, never blocking load. Everything is
// guarded: if audio is unavailable the game plays on silently.
export function createAudio() {
  return {
    ctx: null,
    crowdGain: null,
    crowdSrc: null,
    enabled: false,
  };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    return audio.ctx;
  } catch {
    return null;
  }
}

// Call from the first user gesture; browsers block audio before one.
export function unlockAudio(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  audio.enabled = true;
  startCrowdBed(audio);
}

function startCrowdBed(audio) {
  const ctx = audio.ctx;
  if (!ctx || audio.crowdSrc) return;
  try {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.015;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    audio.crowdSrc = src;
    audio.crowdGain = gain;
  } catch {
    // Silence is fine; never let audio block the game.
  }
}

// The crowd bed follows the meter: louder when the stands roar.
export function setCrowdLevel(audio, level) {
  if (!audio.crowdGain || !audio.ctx) return;
  const target = 0.008 + (level / 100) * 0.05;
  audio.crowdGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.4);
}

export function playWhistle(audio, long = false) {
  const ctx = ensureCtx(audio);
  if (!ctx || !audio.enabled) return;
  try {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(2350, t0);
    o.frequency.setValueAtTime(2350, t0 + (long ? 0.5 : 0.18));
    o.frequency.setValueAtTime(0, t0 + (long ? 0.55 : 0.22));
    g.gain.setValueAtTime(0.06, t0);
    g.gain.setValueAtTime(0.06, t0 + (long ? 0.5 : 0.18));
    g.gain.linearRampToValueAtTime(0, t0 + (long ? 0.6 : 0.26));
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + (long ? 0.65 : 0.3));
  } catch { /* silent */ }
}

export function playKick(audio, power = 0.5) {
  const ctx = ensureCtx(audio);
  if (!ctx || !audio.enabled) return;
  try {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t0);
    o.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
    g.gain.setValueAtTime(0.12 + power * 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + 0.16);
  } catch { /* silent */ }
}

export function playCheer(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx || !audio.enabled) return;
  try {
    const t0 = ctx.currentTime;
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.2);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t0);
  } catch { /* silent */ }
}
