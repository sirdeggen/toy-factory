import test from 'node:test';
import assert from 'node:assert/strict';
import { createSfx, CUES, MAX_GAIN } from '../src/games/toy-factory/sound/sfx.js';

function fakeCtx() {
  const gains = []; const made = { osc: 0, noise: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime(v) { gains.push(v); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  return {
    gains, made, sampleRate: 8000, currentTime: 0,
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
    createOscillator: () => { made.osc += 1; return { frequency: param(), connect() {}, start() {}, stop() {}, type: '' }; },
    createBufferSource: () => { made.noise += 1; return { connect() {}, start() {}, stop() {}, buffer: null, loop: false }; },
    createBiquadFilter: () => ({ frequency: param(), Q: {}, type: '', connect() {} }),
    createGain: () => ({ gain: param(), connect() {} }),
  };
}
const mixer = (ctx) => ({ play: (fn) => fn(ctx, {}, 0) });

test('with no mixer every cue returns false and nothing throws', () => {
  const sfx = createSfx(null);
  for (const name of sfx.names()) assert.equal(sfx.cue(name), false);
});
test('every cue plays through a fake mixer and none is louder than .07', () => {
  const ctx = fakeCtx(); let t = 0;
  const sfx = createSfx(mixer(ctx), () => true, () => (t += 500));
  for (const name of sfx.names()) assert.equal(sfx.cue(name, 16), true, name);
  assert.ok(ctx.gains.length > 20);
  for (const g of ctx.gains) assert.ok(g <= MAX_GAIN + 1e-9, `gain ${g}`);
  assert.ok(Object.keys(CUES).length >= 20);
});
test('a cue of one kind is ignored within 90 ms, gear ticks excepted', () => {
  const ctx = fakeCtx(); let t = 1000;
  const sfx = createSfx(mixer(ctx), () => true, () => t);
  assert.equal(sfx.cue('dab'), true);
  t += 40; assert.equal(sfx.cue('dab'), false);
  t += 60; assert.equal(sfx.cue('dab'), true);
  t += 1; assert.equal(sfx.cue('tick'), true); t += 1; assert.equal(sfx.cue('tick'), true);
});
test('the Sound toggle silences cues', () => {
  const sfx = createSfx(mixer(fakeCtx()), () => false);
  assert.equal(sfx.cue('match'), false);
});
