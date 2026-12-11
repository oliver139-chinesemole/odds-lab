/**
 * Small synthesized sound set (redesign §4): Web Audio only, no files, so nothing to license.
 * Callers play sounds only when the user has turned sound on. Correct decisions also give a 10 ms
 * vibration on phones that support it (part of the same setting).
 */
export type SoundName = 'flick' | 'clack' | 'chime' | 'bonk' | 'pop' | 'clear';

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null; // audio unavailable
  }
}

function tone(
  c: AudioContext,
  freq: number,
  at: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  to?: number,
) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, c.currentTime + at + dur);
  gain.gain.setValueAtTime(0.0001, c.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(vol, c.currentTime + at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(c.currentTime + at);
  osc.stop(c.currentTime + at + dur + 0.02);
}

/** A short filtered noise burst (card flick, chip clack). The noise is fixed, generated once. */
function burst(c: AudioContext, at: number, dur: number, freq: number, vol: number) {
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.1), c.sampleRate);
    const d = noise.getChannelData(0);
    // A fixed pseudo-random sequence (no Math.random): an LCG is plenty for audio noise.
    let x = 12345;
    for (let i = 0; i < d.length; i++) {
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      d[i] = (x / 0x7fffffff) * 2 - 1;
    }
  }
  const src = c.createBufferSource();
  src.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, c.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(c.currentTime + at);
  src.stop(c.currentTime + at + dur + 0.02);
}

export function playSound(name: SoundName): void {
  const c = audio();
  if (!c) return;
  try {
    switch (name) {
      case 'flick':
        burst(c, 0, 0.05, 3500, 0.12);
        break;
      case 'clack':
        burst(c, 0, 0.04, 2200, 0.18);
        burst(c, 0.05, 0.035, 2600, 0.12);
        break;
      case 'chime':
        tone(c, 880, 0, 0.18, 'triangle', 0.09);
        tone(c, 1318.5, 0.08, 0.26, 'triangle', 0.08);
        break;
      case 'bonk':
        tone(c, 260, 0, 0.22, 'triangle', 0.08, 150);
        break;
      case 'pop':
        tone(c, 620, 0, 0.12, 'sine', 0.1, 1240);
        break;
      case 'clear':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, f, i * 0.09, 0.3, 'triangle', 0.08));
        break;
    }
  } catch {
    /* audio unavailable */
  }
}

/** A short buzz for a correct decision, on phones that support it. */
export function haptic(): void {
  try {
    navigator.vibrate?.(10);
  } catch {
    /* unsupported */
  }
}

/** Feedback for a graded decision: chime and a buzz when right, a soft bonk when not. */
export function playTone(good: boolean): void {
  playSound(good ? 'chime' : 'bonk');
  if (good) haptic();
}
