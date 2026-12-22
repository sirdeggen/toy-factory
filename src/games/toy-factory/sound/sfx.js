// The cues of DESIGN.md section 7: a wooden marimba, a kantele and soft cog ticks, all through the shared mixer.
// Nothing here is louder than gain .07, a cue is ignored if the same kind played less than 90 ms ago (gear ticks
// excepted), and with no mixer every cue simply returns false.
import { withMix } from '../../../sound.js';

export const MAX_GAIN = 0.07;
const DEBOUNCE = 90;

function noiseBuf(ctx) {
  if (ctx.__tfNoise) return ctx.__tfNoise;
  const n = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 0.6));
  const b = ctx.createBuffer(1, n, ctx.sampleRate || 44100);
  const d = b.getChannelData(0); let s = 12345;
  for (let i = 0; i < n; i += 1) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
  ctx.__tfNoise = b;
  return b;
}
function env(g, t, peak, dur, attack = 0.004) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(Math.min(MAX_GAIN, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tone(ctx, dest, t, { f0, f1 = null, dur = 0.1, type = 'sine', gain = 0.03, delay = 0 }) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t + delay);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + delay + dur);
  env(g, t + delay, gain, dur);
  o.connect(g); g.connect(dest); o.start(t + delay); o.stop(t + delay + dur + 0.05);
}
function noise(ctx, dest, t, { dur = 0.1, type = 'bandpass', f0 = 1200, f1 = null, q = 1.2, gain = 0.02, delay = 0 }) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t + delay); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + delay + dur); f.Q.value = q;
  const g = ctx.createGain(); env(g, t + delay, gain, dur, 0.01);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t + delay); s.stop(t + delay + dur + 0.05);
}
const marimba = (ctx, dest, t, f, delay = 0) => { tone(ctx, dest, t, { f0: f, dur: 0.22, gain: 0.045, delay }); tone(ctx, dest, t, { f0: f * 4, dur: 0.05, gain: 0.015, delay }); };

export const CUES = {
  tock: (c, d, t) => { tone(c, d, t, { f0: 220, f1: 165, dur: 0.07, type: 'triangle', gain: 0.045 }); noise(c, d, t, { dur: 0.018, f0: 1200, gain: 0.02 }); },
  lift: (c, d, t) => tone(c, d, t, { f0: 880, f1: 1180, dur: 0.03, gain: 0.02 }),
  drop: (c, d, t) => { tone(c, d, t, { f0: 196, dur: 0.09, type: 'triangle', gain: 0.05 }); noise(c, d, t, { dur: 0.01, f0: 1800, gain: 0.02 }); },
  knock: (c, d, t) => tone(c, d, t, { f0: 130, f1: 98, dur: 0.11, type: 'triangle', gain: 0.05 }),
  paint: (c, d, t) => { noise(c, d, t, { dur: 0.28, f0: 900, f1: 2200, gain: 0.025 }); tone(c, d, t, { f0: 440, dur: 0.12, gain: 0.03 }); },
  dab: (c, d, t) => marimba(c, d, t, 523),
  flower: (c, d, t) => { marimba(c, d, t, 659); marimba(c, d, t, 784, 0.06); },
  next: (c, d, t) => { tone(c, d, t, { f0: 330, dur: 0.04, type: 'triangle', gain: 0.04 }); tone(c, d, t, { f0: 880, dur: 0.025, type: 'triangle', gain: 0.04 }); tone(c, d, t, { f0: 1800, dur: 0.01, gain: 0.02, delay: 0.05 }); tone(c, d, t, { f0: 1800, dur: 0.01, gain: 0.02, delay: 0.1 }); },
  lap: (c, d, t) => tone(c, d, t, { f0: 300, f1: 450, dur: 0.12, gain: 0.02 }),
  askYes: (c, d, t) => { tone(c, d, t, { f0: 392, dur: 0.09, gain: 0.03 }); tone(c, d, t, { f0: 494, dur: 0.09, gain: 0.03, delay: 0.09 }); },
  askNo: (c, d, t) => { tone(c, d, t, { f0: 494, dur: 0.09, gain: 0.03 }); tone(c, d, t, { f0: 392, dur: 0.09, gain: 0.03, delay: 0.09 }); },
  cloth: (c, d, t) => noise(c, d, t, { dur: 0.26, type: 'lowpass', f0: 500, gain: 0.025 }),
  match: (c, d, t) => {
    [[293.7, 0], [349.2, 0.09], [440, 0.18], [587.3, 0.3]].forEach(([f, dl]) => { tone(c, d, t, { f0: f, type: 'triangle', dur: 0.9, gain: 0.05, delay: dl }); tone(c, d, t, { f0: f * 2, dur: 0.9, gain: 0.0175, delay: dl }); });
    tone(c, d, t, { f0: 2349, dur: 0.4, gain: 0.01, delay: 0.3 });
  },
  ring: (c, d, t, n = 0) => tone(c, d, t, { f0: 1568 * 2 ** (n / 12), dur: 0.06, gain: 0.018 }),
  tie: (c, d, t) => noise(c, d, t, { dur: 0.5, f0: 3000, gain: 0.018 }),
  seal: (c, d, t) => { tone(c, d, t, { f0: 1318, dur: 0.6, gain: 0.02 }); tone(c, d, t, { f0: 1976, dur: 0.6, gain: 0.02 }); },
  door: (c, d, t) => tone(c, d, t, { f0: 90, dur: 0.16, type: 'triangle', gain: 0.06 }),
  hint: (c, d, t) => tone(c, d, t, { f0: 1046, dur: 0.06, gain: 0.02 }),
  jam: (c, d, t) => [0, 0.06, 0.12].forEach((dl) => tone(c, d, t, { f0: 110, dur: 0.06, type: 'triangle', gain: 0.04, delay: dl })),
  tick: (c, d, t, teeth = 16) => tone(c, d, t, { f0: (teeth <= 8 ? 1400 : teeth <= 16 ? 900 : 600) * (0.97 + Math.random() * 0.06), dur: 0.008, type: 'triangle', gain: 0.008 }),
  hum: (c, d, t) => tone(c, d, t, { f0: 70, dur: 0.3, gain: 0.01 }),
};

export function createSfx(audio, isOn = () => true, now = () => performance.now()) {
  const last = new Map();
  return {
    /** Play a cue. Returns true if it was sent to the mixer. */
    cue(name, arg) {
      const fn = CUES[name];
      if (!fn || !audio || !isOn()) return false;
      const gearTick = name === 'tick' || name === 'hum';
      const t = now();
      if (!gearTick && t - (last.get(name) ?? -1e9) < DEBOUNCE) return false;
      last.set(name, t);
      withMix(audio, (ctx, dest, time) => { try { fn(ctx, dest, time, arg); } catch { /* a sound must not break a tap */ } });
      return true;
    },
    names: () => Object.keys(CUES),
  };
}
