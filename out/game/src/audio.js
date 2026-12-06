// audio.js — tiny synthesised sounds, no audio files.
// Everything is an oscillator through a gain envelope, built on first user
// interaction (browsers block audio before that). M toggles mute.

let ctx = null;
let muted = false;

export function initAudio() {
  window.addEventListener('keydown', ensureAudio, { once: true });
  window.addEventListener('pointerdown', ensureAudio, { once: true });
}

function ensureAudio() {
  if (ctx !== null) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContext();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(frequency, duration, type, volume, when = 0) {
  if (ctx === null || muted) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playSurvey() {
  blip(523.25, 0.18, 'sine', 0.18);
  blip(659.25, 0.18, 'sine', 0.18, 0.09);
  blip(783.99, 0.3, 'sine', 0.2, 0.18);
}

export function playRefuel() {
  blip(329.63, 0.15, 'triangle', 0.15);
  blip(440.0, 0.25, 'triangle', 0.15, 0.1);
}

export function playDock() {
  blip(196.0, 0.2, 'triangle', 0.16);
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((frequency, i) => blip(frequency, 0.35, 'sine', 0.2, i * 0.13));
}

export function playLose() {
  blip(311.13, 0.4, 'sawtooth', 0.08);
  blip(233.08, 0.6, 'sawtooth', 0.08, 0.25);
}
