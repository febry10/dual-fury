// audio.js — every sound in DUAL FURY is synthesised with WebAudio: no audio
// files, no network. A short oscillator/noise burst per event, plus a quiet
// bass pulse that keeps the fight moving. Audio starts only after a gesture.

export function createAudio() {
  return { ctx: null, muted: false, musicTimer: 0, musicOn: false };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new AC();
  } catch {
    audio.ctx = null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(audio.ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(audio, dur, vol, filterFreq) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const len = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
  const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buf;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(audio.ctx.destination);
  src.start(t);
}

export function playSwing(audio) { noise(audio, 0.09, 0.12, 1800); }
export function playHit(audio, big) {
  noise(audio, big ? 0.16 : 0.1, big ? 0.5 : 0.32, big ? 900 : 1400);
  tone(audio, big ? 160 : 220, 0.12, 'square', 0.16, 60);
}
export function playBlock(audio) { tone(audio, 420, 0.08, 'square', 0.14, 300); noise(audio, 0.06, 0.12, 2600); }
export function playJump(audio) { tone(audio, 300, 0.14, 'sine', 0.1, 620); }
export function playProjectile(audio) { tone(audio, 700, 0.22, 'sawtooth', 0.12, 180); noise(audio, 0.18, 0.08, 900); }
export function playKo(audio) {
  tone(audio, 90, 0.6, 'sawtooth', 0.3, 40);
  noise(audio, 0.5, 0.4, 500);
  tone(audio, 520, 0.3, 'square', 0.1, 780);
}
export function playRoundStart(audio) { tone(audio, 440, 0.12, 'square', 0.14); tone(audio, 660, 0.2, 'square', 0.14); }
export function playSelect(audio) { tone(audio, 520, 0.07, 'square', 0.12, 700); }
export function playDash(audio) { noise(audio, 0.08, 0.1, 1200); }

/** A two-note bass pulse called once a second while a fight is running. */
export function tickMusic(audio, frame) {
  if (!audio.ctx || audio.muted || !audio.musicOn) return;
  if (frame % 60 !== 0) return;
  const root = 55;
  tone(audio, root, 0.5, 'triangle', 0.09);
  tone(audio, root * 1.5, 0.3, 'triangle', 0.05);
}
