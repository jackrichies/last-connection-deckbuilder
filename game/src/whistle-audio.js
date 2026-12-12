// whistle-audio.js — tiny procedural WebAudio: a two-tone train whistle for
// connections, a paper punch for cards, a low thud for breaks. No files, no
// network. Sound starts only after a user gesture and can be muted.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.08) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

export const sound = {
  toggle() { muted = !muted; return muted; },
  get muted() { return muted; },
  punch() { tone(180, 0, 0.09, 'square', 0.05); tone(90, 0.02, 0.12, 'triangle', 0.07); },
  connect(multiplier) {
    const base = 520 + multiplier * 70;
    tone(base, 0, 0.16, 'sine', 0.07);
    tone(base * 1.335, 0.05, 0.22, 'sine', 0.07);
  },
  breakCombo() { tone(140, 0, 0.25, 'sawtooth', 0.05); tone(98, 0.08, 0.3, 'triangle', 0.08); },
  hurt() { tone(110, 0, 0.18, 'triangle', 0.09); },
  reward() { [660, 880, 990].forEach((f, i) => tone(f, i * 0.09, 0.2, 'sine', 0.06)); },
  whistle() { tone(740, 0, 0.35, 'sine', 0.06); tone(988, 0, 0.35, 'sine', 0.05); },
};
