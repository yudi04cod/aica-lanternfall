// Tiny WebAudio synth: no audio files, nothing loads over the network.
// Sound starts muted; the first toggle click creates the context, which
// keeps browsers (and screenshot runs) silent by default.

let context = null;
let enabled = false;

export function soundEnabled() {
  return enabled;
}

export function toggleSound() {
  enabled = !enabled;
  if (enabled && !context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (enabled && context && context.state === 'suspended') context.resume();
  return enabled;
}

function tone(freq, start, length, type = 'sine', gain = 0.08) {
  if (!enabled || !context) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  const t = context.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(context.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function playCardSound(suitId) {
  const base = { ember: 220, tide: 174, bloom: 262, star: 392 }[suitId] || 220;
  tone(base, 0, 0.16, 'triangle');
  tone(base * 1.5, 0.06, 0.18, 'triangle', 0.05);
}

export function playHitSound(big) {
  tone(big ? 82 : 110, 0, 0.22, 'sawtooth', 0.06);
  tone(55, 0.02, 0.28, 'sine', 0.1);
}

export function playTurnSound() {
  tone(330, 0, 0.1, 'sine', 0.04);
  tone(440, 0.08, 0.12, 'sine', 0.04);
}

export function playWinFlourish() {
  [262, 330, 392, 523, 659].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.07));
}

export function playLossDrone() {
  [196, 185, 147, 98].forEach((f, i) => tone(f, i * 0.16, 0.4, 'sine', 0.07));
}
