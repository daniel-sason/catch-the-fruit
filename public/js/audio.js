// Short synthesized sound effects (Web Audio API, no audio files).
// The AudioContext is created on the first user gesture, as browsers require.

const MUTE_KEY = 'ctf.muted';

let ctx = null;
let master = null;
let muted = localStorage.getItem(MUTE_KEY) === '1';

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Call from a user gesture (click / key / touch) to unlock audio. */
export function unlockAudio() {
  ensureContext();
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = Boolean(value);
  localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
}

export function toggleMuted() {
  setMuted(!muted);
  return muted;
}

function tone({ freq, to = freq, type = 'sine', dur = 0.12, gain = 0.3, delay = 0 }) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.5, gain = 0.5 }) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start();
}

const SOUNDS = {
  catch: () => tone({ freq: 520, to: 780, type: 'triangle', dur: 0.09, gain: 0.25 }),
  gold: () => {
    tone({ freq: 660, type: 'triangle', dur: 0.1, gain: 0.25 });
    tone({ freq: 880, type: 'triangle', dur: 0.1, gain: 0.25, delay: 0.07 });
    tone({ freq: 1320, type: 'triangle', dur: 0.18, gain: 0.22, delay: 0.14 });
  },
  miss: () => tone({ freq: 300, to: 140, type: 'sawtooth', dur: 0.25, gain: 0.12 }),
  bomb: () => {
    noise({ dur: 0.7, gain: 0.7 });
    tone({ freq: 120, to: 40, type: 'sine', dur: 0.5, gain: 0.5 });
  },
  level: () => {
    tone({ freq: 440, type: 'sine', dur: 0.1, gain: 0.18 });
    tone({ freq: 660, type: 'sine', dur: 0.16, gain: 0.18, delay: 0.09 });
  },
  over: () => {
    tone({ freq: 392, type: 'triangle', dur: 0.18, gain: 0.2 });
    tone({ freq: 294, type: 'triangle', dur: 0.32, gain: 0.2, delay: 0.16 });
  },
};

export function play(name) {
  if (muted || !SOUNDS[name]) return;
  if (!ensureContext()) return;
  try {
    SOUNDS[name]();
  } catch {
    // Audio is a nice-to-have; never let it break the game.
  }
}
