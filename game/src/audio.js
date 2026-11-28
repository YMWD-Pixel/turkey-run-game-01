// All sound is synthesized with WebAudio: short oscillator blips, no audio
// files, nothing fetched. The context is created on the first user gesture;
// before that every call is a silent no-op.

let context = null;
let muted = false;

function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

/** Unlock audio from a user gesture (click or key press). */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** One note: an oscillator that slides from `fromHz` to `toHz`. */
function tone(fromHz, toHz, duration, type, volume) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(fromHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export const sounds = {
  jump() {
    tone(280, 620, 0.16, 'square', 0.08);
  },
  dash() {
    tone(500, 900, 0.1, 'sawtooth', 0.05);
  },
  pickup() {
    tone(660, 990, 0.12, 'sine', 0.12);
    setTimeout(() => tone(990, 1320, 0.12, 'sine', 0.1), 70);
  },
  pie() {
    tone(523, 784, 0.14, 'sine', 0.12);
    setTimeout(() => tone(784, 1046, 0.16, 'sine', 0.1), 90);
  },
  hide() {
    tone(400, 180, 0.2, 'triangle', 0.09);
  },
  stumble() {
    tone(220, 90, 0.3, 'sawtooth', 0.14);
  },
  spotted() {
    tone(180, 520, 0.25, 'square', 0.1);
  },
  stage() {
    tone(392, 392, 0.12, 'triangle', 0.1);
    setTimeout(() => tone(523, 523, 0.12, 'triangle', 0.1), 110);
    setTimeout(() => tone(659, 659, 0.2, 'triangle', 0.1), 220);
  },
  caught() {
    tone(392, 196, 0.5, 'sawtooth', 0.14);
    setTimeout(() => tone(330, 131, 0.6, 'sawtooth', 0.12), 300);
  },
  escaped() {
    [523, 659, 784, 1046].forEach((freq, index) => {
      setTimeout(() => tone(freq, freq, 0.22, 'triangle', 0.12), index * 130);
    });
  },
  click() {
    tone(700, 700, 0.05, 'sine', 0.08);
  },
};
