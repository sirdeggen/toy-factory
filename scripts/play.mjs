// The acceptance gate's play script (docs/DESIGN.md 9.5). Real pointer input through tap and drag; positions come from
// window.__sparkleTest. It never waits on speech: every wait is a poll of state() every 100 ms, and it checks !busy first.
export async function play({ page, shot, reload, assert, tap, drag }) {
  const st = () => page.evaluate(() => window.__sparkleTest.state());
  const pt = (fn, ...args) => page.evaluate(([f, a]) => window.__sparkleTest[f](...a), [fn, args]);
  const waitFor = async (fn, ms = 8000, what = 'condition') => {
    const t0 = Date.now();
    for (;;) {
      let s = null;
      try { s = await st(); } catch { /* the page may be reloading */ }
      if (s && fn(s)) return s;
      if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what}; state ${JSON.stringify(s)?.slice(0, 300)}`);
      await page.waitForTimeout(100);
    }
  };
  const idle = (what) => waitFor((s) => !s.busy, 8000, what || 'not busy');
  const press = async (name) => {
    await idle(`before ${name}`);
    let p = await pt('button', name);
    for (let i = 0; !p && i < 50; i += 1) { await page.waitForTimeout(100); await idle(`before ${name}`); p = await pt('button', name); }
    assert(p, `no button ${name}; state ${JSON.stringify(await st()).slice(0, 240)}`);
    await tap(p.x, p.y);
  };

  // 1. the title, with no save
  await page.waitForFunction(() => window.__sparkleTest, null, { timeout: 8000 });
  let s = await waitFor((x) => x.screen === 'title', 8000, 'the title');
  assert(s.hasSave === false, 'a fresh page must have no save');
  await shot('title');

  // 2. Begin, then through the prologue and night 1's opening (11 beats)
  await press('begin');
  for (let guard = 0; guard < 40; guard += 1) {
    s = await waitFor((x) => !x.busy && (x.screen === 'talk' || x.screen === 'line'), 15000, 'a talk or the first puzzle');
    if (s.screen === 'line') break;
    const before = { line: s.line, beat: JSON.stringify(s.beat) };
    await press('talk-next');
    // wait for the press to take effect (the next line, or the doors) before reading the screen again, so that a slow
    // machine never makes the script press the same beat twice
    for (let t = 0; t < 40; t += 1) {
      await page.waitForTimeout(100);
      const n = await st();
      if (n.busy || n.screen !== 'talk' || n.line !== before.line || JSON.stringify(n.beat) !== before.beat) break;
      if (t === 20) await press('talk-next');
    }
  }
  s = await waitFor((x) => x.screen === 'line' && x.puzzleId === 'by-hand' && !x.busy, 8000, 'puzzle 1');

  // 3. puzzle 1 by hand
  await idle();
  let p = await pt('tilePoint', 'Pr'); assert(p, 'no red paint tile');
  await tap(p.x, p.y);
  s = await waitFor((x) => x.railCount === 1 && x.matched, 6000, 'the hand-painted horse to match');
  await page.waitForTimeout(500); await shot('hand');
  await press('teach');
  s = await waitFor((x) => x.solved, 15000, 'Tott to teach himself');
  let solved = 1;

  // 4. puzzle 2 by dragging each tile to the end of the rail
  await press('next');
  s = await waitFor((x) => x.screen === 'line' && x.puzzleId === 'two-horses' && !x.busy, 10000, 'puzzle 2');
  const sol2 = (await pt('solution', 0)).split(' ');
  for (let i = 0; i < sol2.length; i += 1) {
    await idle();
    const a = await pt('tilePoint', sol2[i]); const b = await pt('slotPoint', 'end');
    assert(a && b, `no points for ${sol2[i]}`);
    await drag(a.x, a.y, b.x, b.y);
    await waitFor((x) => x.railCount === i + 1, 4000, `tile ${i + 1} on the rail`);
  }
  await press('play');
  s = await waitFor((x) => x.solved, 20000, 'the two horses to be painted');
  await page.waitForTimeout(600); await shot('solved'); solved = 2;

  // 5. puzzle 3 by tap, tap: four tiles, then leave it half built
  await press('next');
  s = await waitFor((x) => x.screen === 'line' && x.puzzleId === 'paint-covers' && !x.busy, 10000, 'puzzle 3');
  const sol3 = (await pt('solution', 0)).split(' ');
  for (let i = 0; i < 4; i += 1) {
    await idle();
    const a = await pt('tilePoint', sol3[i]); assert(a, `no tile ${sol3[i]}`);
    await tap(a.x, a.y);
    await waitFor((x) => x.selected === sol3[i], 3000, 'the tile to be held');
    const b = await pt('slotPoint', 'end'); assert(b, 'no end slot');
    await tap(b.x, b.y);
    await waitFor((x) => x.railCount === i + 1, 4000, `tile ${i + 1} to land`);
  }
  s = await st(); assert(s.railCount === 4, 'four tiles on the rail');
  await shot('half');
  const keepRail = s.rail; const keepId = s.puzzleId;

  // 6. reload: Continue restores that puzzle and its rail
  await reload();
  await waitFor((x) => x.screen === 'title', 8000, 'the title again');
  s = await st(); assert(s.canContinue, 'Continue must be offered');
  await press('continue');
  s = await waitFor((x) => x.screen === 'line' && !x.busy, 10000, 'the puzzle again');
  assert(s.puzzleId === keepId, `expected ${keepId}, got ${s.puzzleId}`);
  assert(s.rail === keepRail, `expected rail "${keepRail}", got "${s.rail}"`);
  const continued = true;

  // 7. reload, New game, confirm: the story starts again
  await reload();
  await waitFor((x) => x.screen === 'title', 8000, 'the title for New game');
  await press('new');
  await waitFor((x) => x.screen === 'confirm', 4000, 'the New game question');
  await press('confirm-new');
  s = await waitFor((x) => x.screen === 'title' && x.started === false && x.done.length === 0 && !x.busy, 8000, 'a fresh title');
  await shot('end');
  return { solved, continued, reset: true };
}
