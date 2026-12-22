// Short wooden notes. Same kind will not stack if it is asked again at once.
// Gains stay low. A tap may decorate the picture; it never shouts.

const PENTA = [392, 440, 494, 523.25, 587.33];
const GAP = 90;

let lastKind = '';
let lastAt = -Infinity;

function tone(audio, freq, dur, gain, extra = {}) {
  audio.tone({ freq, dur, type: 'sine', gain, ...extra });
}

/**
 * Play one cue. Returns false when there is no mixer, the kind is unknown,
 * or the same cue was asked again inside a short breath.
 */
const KINDS = new Set(['wood', 'saw', 'paint', 'fit', 'box', 'coin']);

export function cue(audio, kind, { now = Date.now(), index = 0 } = {}) {
  if (!audio || typeof audio.tone !== 'function') return false;
  if (!KINDS.has(kind)) return false;
  if (kind === lastKind && now - lastAt < GAP) return false;
  lastAt = now;
  lastKind = kind;

  if (kind === 'wood') {
    tone(audio, 196, 0.12, 0.045, { type: 'triangle', slideTo: 146 });
    tone(audio, 294, 0.08, 0.02, { delay: 0.03 });
    return true;
  }
  if (kind === 'saw') {
    tone(audio, 330, 0.09, 0.034, { type: 'triangle', slideTo: 210 });
    tone(audio, 165, 0.14, 0.028, { delay: 0.04, slideTo: 110 });
    return true;
  }
  if (kind === 'paint') {
    tone(audio, 494, 0.11, 0.03);
    tone(audio, 587, 0.12, 0.02, { delay: 0.05 });
    return true;
  }
  if (kind === 'fit') {
    tone(audio, 523, 0.07, 0.04);
    tone(audio, 784, 0.1, 0.026, { delay: 0.04 });
    return true;
  }
  if (kind === 'box') {
    tone(audio, 262, 0.12, 0.04, { type: 'triangle', slideTo: 174 });
    tone(audio, 392, 0.08, 0.018, { delay: 0.06 });
    return true;
  }
  if (kind === 'coin') {
    const freq = PENTA[Math.abs(index | 0) % PENTA.length];
    tone(audio, freq, 0.1, 0.04);
    tone(audio, freq / 2, 0.12, 0.018, { delay: 0.02, type: 'triangle' });
    return true;
  }
  return false;
}
