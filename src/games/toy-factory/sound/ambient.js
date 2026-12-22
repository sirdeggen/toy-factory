// The ambient bed (DESIGN.md 7): wind, a low drone and sleigh bells. On only when sound is on, never before the first tap.
import { withMix } from '../../../sound.js';

export function createAmbient(audio, isOn = () => true) {
  let node = null; let running = false; let bells = 0; let duck = 1;
  function start() {
    if (running || !audio || !isOn()) return false;
    running = true;
    withMix(audio, (ctx, dest, t) => {
      if (!running) return;
      try {
        const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(1, t + 2); out.connect(dest);
        const wind = ctx.createBufferSource();
        const n = Math.floor(ctx.sampleRate * 2); const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); let s = 99;
        for (let i = 0; i < n; i += 1) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
        wind.buffer = buf; wind.loop = true;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
        const wg = ctx.createGain(); wg.gain.value = 0.014;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.006; lfo.connect(lg); lg.connect(wg.gain);
        wind.connect(lp); lp.connect(wg); wg.connect(out);
        const drones = [73.4, 110].map((f) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.008; o.connect(g); g.connect(out); o.start(t); return o; });
        wind.start(t); lfo.start(t);
        node = { ctx, dest, out, stop() { const now = ctx.currentTime; out.gain.cancelScheduledValues(now); out.gain.setValueAtTime(out.gain.value, now); out.gain.linearRampToValueAtTime(0.0001, now + 0.5); [wind, lfo, ...drones].forEach((o) => { try { o.stop(now + 0.6); } catch { /* already stopped */ } }); } };
        const ring = () => {
          if (!running || !node) return;
          const now = ctx.currentTime;
          [2637, 3136, 3951].forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now + i * 0.11); g.gain.linearRampToValueAtTime(0.006 * duck, now + i * 0.11 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.35); o.connect(g); g.connect(node.out); o.start(now + i * 0.11); o.stop(now + i * 0.11 + 0.4); });
          bells = setTimeout(ring, 8000 + Math.random() * 8000);
        };
        bells = setTimeout(ring, 6000);
      } catch { running = false; }
    });
    return true;
  }
  function stop() { running = false; clearTimeout(bells); if (node) { try { node.stop(); } catch { /* gone */ } node = null; } }
  return {
    start, stop,
    sync() { if (isOn()) start(); else stop(); },
    /** Narrator speaking: duck the bed by half over 120 ms. */
    duck(on) { duck = on ? 0.5 : 1; if (node) { const now = node.ctx.currentTime; node.out.gain.setTargetAtTime(on ? 0.5 : 1, now, 0.04); } },
    get running() { return running; },
  };
}
