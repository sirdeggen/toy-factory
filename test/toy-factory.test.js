import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, SKIN } from '../src/cast.js';
import { personSvg } from '../src/games/toy-factory/art.js';
import { cue } from '../src/games/toy-factory/sounds.js';
import { FIT, createWorkshop, socketOf, withinFit } from '../src/games/toy-factory/workshop.js';
import { SLOP } from '../src/kit/touch.js';
import { IPAD_VIEWS, MIN_TAP, controlBox } from '../src/games/toy-factory/layout.js';
import {
  PAINTS,
  UPGRADES,
  applyHelper,
  arrivalGap,
  arrive,
  attachToy,
  benchCount,
  boxReady,
  boxToy,
  buyUpgrade,
  canLose,
  closeShop,
  collectCoin,
  cutToy,
  freshHelpers,
  freshProgress,
  freshShop,
  freshUpgrades,
  gestureAction,
  helperAction,
  hire,
  itemCount,
  neighborMarks,
  openDay,
  orderAt,
  paintToy,
  payFor,
  placeWood,
  restTick,
  setPrice,
  stepOf,
  toysOpen,
} from '../src/games/toy-factory/logic.js';
import { mountGame } from '../src/games/toy-factory/play.js';
import { games } from '../src/games/registry.js';
import { freshSession, loadSession, parseSave, saveSession } from '../src/games/toy-factory/save.js';
import { markup } from '../src/games/toy-factory/view.js';

const rootDir = new URL('../src/games/toy-factory/', import.meta.url);
const gameSource = readFileSync(new URL('./game.js', rootDir), 'utf8');
const playSource = readFileSync(new URL('./play.js', rootDir), 'utf8');
const metaSource = readFileSync(new URL('./meta.js', rootDir), 'utf8');
const cssSource = readFileSync(new URL('./game.css', rootDir), 'utf8');

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function withCoins(amount, extra = {}) {
  return {
    ...freshProgress(),
    ...extra,
    coins: amount,
    upgrades: extra.upgrades || freshUpgrades(),
    helpers: extra.helpers || freshHelpers(),
    sold: extra.sold || freshProgress().sold,
  };
}

/** Pick the wood, cut, paint, add the pieces, and box one whole order. */
function finishOrder(progress, shop) {
  let guard = 0;
  while (shop.order && guard < 80) {
    const step = stepOf(shop, progress);
    const help = helperAction(progress, shop);
    if (help) {
      const out = applyHelper(progress, shop);
      assert.notEqual(out.result, 'waiting', help);
      shop = out.shop;
    } else if (step === 'wood') {
      const out = placeWood(shop, progress);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'cut') {
      const out = cutToy(shop, progress);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'paint') {
      const out = paintToy(shop, progress, 'sky');
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'part') {
      const out = attachToy(shop, progress);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'box') {
      const out = boxToy(shop, progress);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'pay') {
      const due = shop.due;
      const before = progress.coins;
      let paid = false;
      for (let i = 0; i < due; i += 1) {
        const out = collectCoin(progress, shop);
        progress = out.progress;
        shop = out.shop;
        if (out.result === 'paid') {
          paid = true;
          assert.equal(progress.coins, before + due);
          break;
        }
        assert.equal(out.result, 'ok');
        assert.equal(progress.coins, before, 'coins wait until the last one');
      }
      assert.equal(paid, true);
    } else {
      break;
    }
    guard += 1;
  }
  assert.equal(shop.order, null);
  assert.ok(guard < 80);
  return { progress, shop };
}

test('the hub lists Toy Factory once, after Marble Run', () => {
  const hits = games.filter((game) => game.id === 'toy-factory');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].name, 'Toys');
  assert.equal(hits[0].tone, 'ochre');
  assert.match(String(hits[0].load), /toy-factory\/game\.js/);
  assert.match(metaSource, /viewBox="0 0 160 150"/);
  assert.match(metaSource, /#5E4632/);
  assert.match(metaSource, /#D4A857/);
  assert.match(metaSource, /#C98A6A/);
  assert.match(metaSource, /#E6D5B8/);
  assert.match(metaSource, /#93AAB7/);
  assert.doesNotMatch(metaSource, /sparkle|glitter|confetti|princess|pink|lego|disney|bluey/i);
  assert.match(gameSource, /import\.meta\.env\.DEV/);
  assert.match(gameSource, /factory/);
  assert.match(gameSource, /toy/);
  assert.match(playSource, /unlockFromGesture/);
  assert.match(playSource, /bindPress/);
  assert.match(playSource, /pointerId/);
  assert.match(playSource, /pointercancel/);
  assert.doesNotMatch(playSource, /streak|perfect|combo|game over|confetti|hurry/i);
  assert.match(cssSource, /min-width:\s*84px/);
  assert.match(cssSource, /min-height:\s*84px/);
  assert.match(cssSource, /safe-area-inset/);
  assert.match(cssSource, /touch-action:\s*none/);
  assert.doesNotMatch(cssSource, /pink|#ffd4ec|sparkle|confetti/i);
});

test('a lower price brings neighbors sooner, and the window only helps', () => {
  const fair = freshProgress();
  const low = setPrice(fair, 1);
  const high = setPrice(fair, 3);
  assert.equal(low.price, 1);
  assert.equal(high.price, 3);
  assert.equal(setPrice(fair, 'free').price, 2);
  assert.ok(arrivalGap(low) < arrivalGap(fair));
  assert.ok(arrivalGap(fair) < arrivalGap(high));
  assert.equal(neighborMarks(1), 4);
  assert.equal(neighborMarks(2), 3);
  assert.equal(neighborMarks(3), 2);
  const shown = { ...high, upgrades: { ...freshUpgrades(), window: true } };
  assert.ok(arrivalGap(shown) < arrivalGap(high));
  assert.ok(arrivalGap(shown) >= 1);
  assert.equal(arrivalGap({ ...low, upgrades: { ...freshUpgrades(), window: true } }), 1);
  for (const price of [1, 2, 3]) {
    const gap = arrivalGap({ ...fair, price });
    assert.ok(gap >= 1 && gap <= 5, String(gap));
  }
});

test('an order pays a few picture coins, and a new price waits for the next neighbor', () => {
  assert.equal(canLose(), false);
  assert.deepEqual(toysOpen(freshProgress()), ['car', 'boat', 'duck']);
  for (let seed = 0; seed < 12; seed += 1) {
    const order = orderAt(freshProgress(), seed);
    const count = itemCount(order);
    assert.ok(count >= 1 && count <= 3, `count ${count}`);
    assert.equal(order.counts.blocks, 0);
    assert.equal(order.counts.doll, 0);
    assert.equal(order.counts.top, 0);
    assert.notEqual(order.id, 'audrey');
    for (const price of [1, 2, 3]) {
      const due = payFor(price, order);
      assert.equal(due, price * count);
      assert.ok(due >= 1 && due <= 9);
    }
  }
  const more = { ...freshProgress(), upgrades: { ...freshUpgrades(), recipes: true } };
  const saw = [0, 1, 2, 3, 4, 5].some((seed) => {
    const counts = orderAt(more, seed).counts;
    return counts.blocks + counts.doll + counts.top > 0;
  });
  assert.equal(saw, true);

  const hired = hire(withCoins(20), 'mia').progress;
  for (let seed = 0; seed < 8; seed += 1) {
    assert.notEqual(orderAt(hired, seed).id, 'mia');
    assert.notEqual(orderAt(hired, seed).id, 'audrey');
  }

  const shop = openDay(freshProgress(), 0);
  assert.equal(shop.due, payFor(2, shop.order));
  assert.equal(itemCount(shop.order), 1);
  const later = arrive(setPrice(freshProgress(), 3), { ...freshShop(), open: true, seed: 4, today: shop.today });
  assert.equal(shop.due, 2);
  assert.equal(later.due, payFor(3, later.order));
  assert.ok(later.due > shop.due || itemCount(later.order) !== 1);
});

test('coins grow only when every coin is counted, and upgrades spend them once', () => {
  let progress = freshProgress();
  let shop = openDay(progress, 0);
  const due = shop.due;
  const early = collectCoin(progress, shop);
  assert.equal(early.result, 'waiting');
  assert.equal(early.progress.coins, 0);

  const done = finishOrder(progress, shop);
  progress = done.progress;
  shop = done.shop;
  assert.equal(progress.coins, due);
  assert.equal(progress.sold.car + progress.sold.boat + progress.sold.duck, 1);
  assert.equal(shop.today.earned, due);
  const again = collectCoin(progress, shop);
  assert.equal(again.result, 'waiting');
  assert.equal(again.progress.coins, due);

  const poor = buyUpgrade(progress, 'window');
  assert.equal(poor.result, progress.coins >= 6 ? 'bought' : 'waiting');
  const rich = withCoins(60);
  let wallet = rich;
  for (const item of UPGRADES) {
    const out = buyUpgrade(wallet, item.id);
    assert.equal(out.result, 'bought', item.id);
    assert.equal(out.progress.coins, wallet.coins - item.cost);
    assert.equal(out.progress.upgrades[item.id], true);
    const twice = buyUpgrade(out.progress, item.id);
    assert.equal(twice.result, 'owned');
    assert.equal(twice.progress.coins, out.progress.coins);
    wallet = out.progress;
  }
  assert.equal(wallet.upgrades.work, true);
  assert.equal(benchCount(wallet), 2);
  assert.ok(wallet.coins >= 0);
  assert.equal(wallet.spent, 6 + 8 + 10 + 12 + 14);

  const broke = buyUpgrade(freshProgress(), 'bench');
  assert.equal(broke.result, 'waiting');
  assert.equal(broke.progress.coins, 0);
  assert.equal(broke.progress.upgrades.bench, false);
  const nobody = hire(freshProgress(), 'luke');
  assert.equal(nobody.result, 'waiting');
  assert.equal(nobody.progress.helpers.box, null);
  let crew = withCoins(50);
  for (const id of ['mia', 'daddy', 'mommy', 'luke']) {
    const out = hire(crew, id);
    assert.equal(out.result, 'hired', id);
    crew = out.progress;
  }
  assert.equal(hire(crew, 'mia').result, 'owned');
  assert.equal(hire(crew, 'mia').progress.coins, crew.coins);
  assert.equal(hire(crew, 'nope').result, 'waiting');
  assert.equal(crew.helpers.cut, 'mia');
  assert.equal(crew.helpers.paint, 'daddy');
  assert.equal(crew.helpers.part, 'mommy');
  assert.equal(crew.helpers.box, 'luke');
  for (const name of [poor.result, broke.result, nobody.result, 'bought', 'hired', 'owned', 'paid', 'ok']) {
    assert.doesNotMatch(name, /fail|burn|lost|miss|gameover|streak/);
  }
});

test('a wrong step waits, any color is fine, a second bench holds two, and helpers leave the coins to her', () => {
  let shop = openDay(freshProgress(), 0);
  assert.equal(cutToy(shop, freshProgress()).result, 'waiting');
  assert.equal(paintToy(shop, freshProgress(), 'ochre').result, 'waiting');
  assert.equal(attachToy(shop, freshProgress()).result, 'waiting');
  assert.equal(boxToy(shop, freshProgress()).result, 'waiting');
  shop = placeWood(shop, freshProgress()).shop;
  assert.equal(shop.benches[0].phase, 'cut');
  assert.equal(paintToy(shop, freshProgress(), 'ochre').result, 'waiting');
  shop = cutToy(shop, freshProgress()).shop;
  assert.equal(paintToy(shop, freshProgress(), 'pink').result, 'waiting');
  assert.equal(shop.benches[0].phase, 'paint');
  for (const color of PAINTS) {
    const painted = paintToy(shop, freshProgress(), color);
    assert.equal(painted.result, 'ok', color);
    assert.equal(painted.shop.benches[0].color, color);
    assert.equal(painted.shop.benches[0].phase, 'part');
  }
  shop = paintToy(shop, freshProgress(), 'clay').shop;
  assert.equal(attachToy(shop, freshProgress()).result, 'ok');
  shop = attachToy(shop, freshProgress()).shop;
  assert.equal(shop.benches[0].phase, 'box');
  assert.equal(cutToy(shop, freshProgress()).result, 'waiting');
  shop = boxToy(shop, freshProgress()).shop;
  assert.equal(shop.benches[0].toy, null);
  assert.equal(shop.boxed.car, 1);

  const two = { ...freshProgress(), upgrades: { ...freshUpgrades(), work: true } };
  let twin = openDay(two, 2);
  assert.ok(twin.queue.length >= 2);
  twin = placeWood(twin, two).shop;
  twin = cutToy(twin, two).shop;
  assert.equal(twin.benches[0].phase, 'paint');
  twin = placeWood(twin, two).shop;
  assert.ok(twin.benches[0].toy);
  assert.ok(twin.benches[1].toy);
  const one = freshProgress();
  let single = openDay(one, 2);
  single = placeWood(single, one).shop;
  assert.equal(placeWood(single, one).result, 'waiting');
  assert.equal(benchCount(one), 1);

  let crew = withCoins(0);
  crew = {
    ...crew,
    helpers: { cut: 'mia', paint: 'daddy', part: 'mommy', box: 'luke' },
  };
  let helped = openDay(crew, 0);
  const before = crew.coins;
  let steps = 0;
  while (helped.order && steps < 40) {
    if (stepOf(helped, crew) === 'wood') {
      const out = placeWood(helped, crew);
      assert.equal(out.result, 'ok');
      helped = out.shop;
    } else if (helperAction(crew, helped)) {
      const out = applyHelper(crew, helped);
      helped = out.shop;
    } else if (stepOf(helped, crew) === 'pay') {
      break;
    } else {
      break;
    }
    steps += 1;
  }
  assert.equal(stepOf(helped, crew), 'pay');
  assert.equal(boxReady(helped, crew), true);
  assert.equal(crew.coins, before);
  assert.equal(helped.benches[0].toy, null);
  let paid = collectCoin(crew, helped);
  while (paid.result === 'ok') paid = collectCoin(paid.progress, paid.shop);
  assert.equal(paid.result, 'paid');
  assert.ok(paid.progress.coins > before);
});

test('closing writes a quiet ledger, and the next neighbor uses the gap', () => {
  let progress = freshProgress();
  let shop = openDay(progress, 0);
  const unfinished = closeShop(progress, shop);
  assert.equal(unfinished.ledger.earned, 0);
  assert.equal(unfinished.ledger.sold.car + unfinished.ledger.sold.boat + unfinished.ledger.sold.duck, 0);
  assert.equal(unfinished.progress.coins, 0);
  assert.equal(unfinished.progress.days, 1);
  assert.equal(unfinished.shop.open, false);

  const made = finishOrder(freshProgress(), openDay(freshProgress(), 0));
  progress = { ...made.progress, coins: 8, spent: 0 };
  shop = made.shop;
  const bought = buyUpgrade(progress, 'window');
  assert.equal(bought.result, 'bought');
  progress = bought.progress;
  const dayShop = { ...shop, today: { ...shop.today, spentStart: 0 } };
  const closed = closeShop(progress, dayShop);
  assert.equal(closed.ledger.earned, shop.today.earned);
  assert.equal(closed.ledger.spent, 6);
  assert.equal(closed.ledger.box, progress.coins);
  assert.equal(closed.ledger.sold.car + closed.ledger.sold.boat + closed.ledger.sold.duck, 1);
  assert.equal(closed.progress.days, 1);

  const quiet = { ...openDay(freshProgress(), 1), order: null, queue: [], due: 0, wait: 0 };
  const gap = arrivalGap(freshProgress());
  let walked = quiet;
  for (let i = 0; i < gap - 1; i += 1) {
    walked = restTick(freshProgress(), walked);
    assert.equal(walked.order, null);
  }
  walked = restTick(freshProgress(), walked);
  assert.ok(walked.order);
  assert.equal(walked.due, payFor(2, walked.order));
});

test('save and load keep the cash box, the benches, and the price, and junk cannot invent a day', () => {
  assert.equal(parseSave('nope').progress.coins, 0);
  assert.equal(parseSave('nope').shop, null);
  assert.equal(parseSave(null).ledger, null);
  assert.deepEqual(parseSave('[]'), freshSession());
  const junk = parseSave(JSON.stringify({
    coins: -4,
    price: 'free',
    upgrades: { window: true, nope: true, work: 'yes' },
    helpers: { cut: 'daddy', paint: 'daddy', box: 'luke' },
    days: 2.9,
    sold: { car: 3, top: 'no' },
    shop: { open: true, order: { id: 'audrey', counts: { car: 9 } }, benches: [{ toy: 'car', phase: 'explode' }] },
  }));
  assert.equal(junk.progress.coins, 0);
  assert.equal(junk.progress.price, 2);
  assert.equal(junk.progress.upgrades.window, true);
  assert.equal(junk.progress.upgrades.work, false);
  assert.equal(junk.progress.upgrades.nope, undefined);
  assert.equal(junk.progress.helpers.cut, null);
  assert.equal(junk.progress.helpers.paint, 'daddy');
  assert.equal(junk.progress.helpers.box, 'luke');
  assert.equal(junk.progress.days, 2);
  assert.equal(junk.progress.sold.car, 3);
  assert.equal(junk.progress.sold.top, 0);
  assert.equal(junk.shop.order, null);
  assert.equal(junk.shop.benches[0].toy, null);

  const messy = parseSave({
    progress: { coins: 4, price: 3 },
    shop: {
      open: true,
      seed: 2,
      order: { id: 'olivia', counts: { car: 1, boat: 0 } },
      queue: ['boat', 'lego', 'car'],
      benches: [
        { toy: 'car', phase: 'explode', color: 'pink' },
        { toy: 'boat', phase: 'part', color: 'pink' },
      ],
      boxed: { car: 1 },
      due: 3,
      taken: 9,
    },
  });
  assert.equal(messy.progress.coins, 4);
  assert.equal(messy.progress.price, 3);
  assert.equal(messy.shop.order.id, 'olivia');
  assert.deepEqual(messy.shop.queue, ['boat', 'car']);
  assert.equal(messy.shop.benches[0].toy, null);
  assert.equal(messy.shop.benches[1].phase, 'paint');
  assert.equal(messy.shop.benches[1].color, null);
  assert.equal(messy.shop.boxed.car, 1);
  assert.equal(messy.shop.due, 3);
  assert.equal(messy.shop.taken, 3);

  const progress = {
    ...freshProgress(),
    coins: 11,
    price: 1,
    upgrades: { ...freshUpgrades(), window: true },
    helpers: { ...freshHelpers(), cut: 'mia' },
    sold: { car: 2, boat: 0, duck: 0, blocks: 0, doll: 0, top: 0 },
    spent: 6,
  };
  const shop = {
    ...openDay(progress, 4),
    queue: ['boat'],
    benches: [
      { toy: 'car', phase: 'paint', color: null },
      { toy: null, phase: null, color: null },
    ],
  };
  const store = memory();
  saveSession({ progress, shop, ledger: null }, store);
  const loaded = loadSession(store);
  assert.equal(loaded.progress.coins, 11);
  assert.equal(loaded.progress.price, 1);
  assert.equal(loaded.progress.upgrades.window, true);
  assert.equal(loaded.progress.helpers.cut, 'mia');
  assert.equal(loaded.progress.sold.car, 2);
  assert.equal(loaded.shop.benches[0].toy, 'car');
  assert.equal(loaded.shop.benches[0].phase, 'paint');
  assert.equal(loaded.shop.queue[0], 'boat');
  assert.equal(loaded.ledger, null);

  const book = { sold: { car: 2, boat: 1, duck: 0, blocks: 0, doll: 0, top: 0 }, earned: 8, spent: 6, box: 9 };
  saveSession({ progress, shop: null, ledger: book }, store);
  const evening = loadSession(store);
  assert.equal(evening.shop, null);
  assert.equal(evening.ledger.earned, 8);
  assert.equal(evening.ledger.box, 9);
  assert.equal(evening.ledger.sold.boat, 1);
});

test('the chalkboard, the shop, and the ledger are pictures', () => {
  const price = markup({
    view: 'price',
    progress: freshProgress(),
    shop: freshShop(),
    line: '',
    ledger: null,
  });
  const one = price.split('data-price="1"')[1].split('data-price="2"')[0];
  const three = price.split('data-price="3"')[1];
  assert.equal(one.match(/class="tf-neighbor"/g).length, 4);
  assert.equal(three.match(/class="tf-neighbor"/g).length, 2);
  assert.match(price, /tf-choice is-on" type="button" data-price="2"/);

  const shop = openDay(withCoins(7), 0);
  const room = markup({ view: 'shop', progress: withCoins(7), shop, line: '', ledger: null });
  assert.match(room, /Wood/);
  assert.match(room, /Close shop/);
  assert.match(room, /data-view="shop"/);

  const growing = markup({
    view: 'grow',
    progress: withCoins(7),
    shop,
    line: '',
    ledger: null,
  });
  for (const name of ['Window', 'Bench', 'Shelf', 'Toys', 'Work']) {
    assert.match(growing, new RegExp(`class="tf-buy-name">${name}<`), name);
  }
  assert.match(growing, /tf-buy is-can" type="button" data-upgrade="window"/);
  assert.match(growing, /tf-buy is-wait" type="button" data-upgrade="bench"/);

  const crew = markup({
    view: 'hire',
    progress: withCoins(12, { helpers: { ...freshHelpers(), cut: 'mia' } }),
    shop,
    line: '',
    ledger: null,
  });
  for (const name of ['Mia', 'Daddy', 'Mommy', 'Luke']) assert.ok(crew.includes(name), name);
  assert.match(crew, /data-hire="mia"[\s\S]*?<b>Yours<\/b>/);

  const grown = {
    ...withCoins(12),
    upgrades: { window: true, bench: true, shelf: true, recipes: true, work: true },
  };
  const scene = markup({
    view: 'shop',
    progress: grown,
    shop: {
      ...openDay(grown, 1),
      benches: [
        { toy: 'car', phase: 'paint', color: null },
        { toy: null, phase: null, color: null },
      ],
      queue: [],
    },
    line: '',
    ledger: null,
  });
  assert.match(scene, /data-benches="2"/);
  assert.match(scene, /tf-seat/);
  assert.match(scene, /tf-window is-full/);
  assert.match(scene, /tf-shelf/);
  assert.match(scene, /data-phase="paint"/);

  const book = markup({
    view: 'ledger',
    progress: withCoins(9),
    shop: freshShop(),
    line: '',
    ledger: { sold: { car: 2, boat: 1, duck: 0, blocks: 0, doll: 0, top: 0 }, earned: 8, spent: 6, box: 9 },
  });
  assert.match(book, /Open the shop/);
  assert.match(book, /Supertonic 3/);
  assert.match(book, /tf-box-count">9</);
});

test('a drag onto the bench counts, a cancelled finger does not, and taps stay large', () => {
  assert.equal(gestureAction({ cancelled: true, over: true, moved: 0 }), 'none');
  assert.equal(gestureAction({ moved: 8 }), 'use');
  assert.equal(gestureAction({ moved: 80, over: true }), 'use');
  assert.equal(gestureAction({ moved: 80, over: false }), 'none');
  for (const [width, height, insets] of IPAD_VIEWS) {
    const box = controlBox(width, height, insets);
    assert.ok(box.coin >= MIN_TAP, `coin ${width}x${height} ${box.coin}`);
    assert.ok(box.price >= MIN_TAP, `price ${width}x${height} ${box.price}`);
    assert.ok(box.step >= MIN_TAP, `step ${width}x${height} ${box.step}`);
    assert.ok(box.play >= 160, `play ${width}x${height}`);
    assert.ok(box.bar >= MIN_TAP);
  }
});

test('everyone keeps their own hair, and grown-ups stand taller', () => {
  for (const id of Object.keys(CAST)) {
    const svg = personSvg(id);
    assert.match(svg, new RegExp(CAST[id].hair), id);
    assert.match(svg, new RegExp(SKIN), id);
    assert.doesNotMatch(svg, /#8D5524|#C68642|#FFDBAC|#E0AC69|#F1C27D/i, id);
  }
  const height = (id) => Number(personSvg(id).match(/viewBox="0 0 80 (\d+)"/)[1]);
  assert.ok(height('mommy') > height('audrey'));
  assert.ok(height('daddy') > height('mia'));
});

test('the belt carries a blank, the saw swings home, and a part seats in its socket', () => {
  const belt = createWorkshop();
  belt.spawnBlank();
  const start = belt.pose('blank');
  for (let i = 0; i < 8; i += 1) belt.step(16);
  const early = belt.pose('blank');
  assert.ok(early.y > start.y + 4, `fell ${early.y - start.y}`);
  assert.ok(Math.abs(early.x - start.x) < 12, `x drift ${early.x - start.x}`);
  let maxJump = 0;
  let prev = early;
  let ready = false;
  for (let i = 0; i < 180; i += 1) {
    belt.step(16);
    const pose = belt.pose('blank');
    maxJump = Math.max(maxJump, Math.hypot(pose.x - prev.x, pose.y - prev.y));
    prev = pose;
    if (belt.blankReady()) ready = true;
  }
  const end = belt.pose('blank');
  assert.ok(maxJump < 14, `jump ${maxJump}`);
  assert.equal(ready, true);
  assert.ok(end.x > start.x + 200, `travel ${end.x - start.x}`);
  assert.ok(Math.abs(end.angle) < 0.4, `angle ${end.angle}`);
  belt.destroy();

  const saw = createWorkshop();
  saw.spawnSaw();
  saw.nudgeSaw();
  const angles = [];
  for (let i = 0; i < 140; i += 1) {
    saw.step(16);
    angles.push(saw.sawAngle());
  }
  const peak = Math.max(...angles.map((angle) => Math.abs(angle)));
  assert.ok(Math.abs(angles[5]) < peak * 0.7, `early ${angles[5]} peak ${peak}`);
  assert.ok(peak > 0.35, `peak ${peak}`);
  assert.ok(Math.abs(angles.at(-1)) < 0.12, `home ${angles.at(-1)}`);
  saw.destroy();

  const fit = createWorkshop();
  fit.spawnToy('car');
  fit.spawnPart('car');
  assert.equal(fit.seated(), false);
  let seated = false;
  for (let i = 0; i < 90; i += 1) {
    fit.step(16);
    if (fit.trySeat()) seated = true;
  }
  assert.equal(seated, true);
  assert.ok(fit.gap() < 8, `gap ${fit.gap()}`);
  fit.destroy();

  const miss = createWorkshop();
  miss.spawnToy('boat');
  miss.spawnPart('boat');
  miss.hold('part', 40, 40);
  assert.equal(miss.trySeat(), false);
  const toy = miss.pose('toy');
  const socket = socketOf('boat');
  miss.hold('part', toy.x + socket.x + FIT + SLOP + 12, toy.y + socket.y);
  assert.equal(miss.trySeat(), false);
  miss.hold('part', toy.x + socket.x + 10, toy.y + socket.y - 8);
  assert.equal(miss.trySeat(), true);
  miss.destroy();

  const till = createWorkshop();
  till.openTill();
  const first = till.spawnCoin(0);
  const second = till.spawnCoin(1);
  for (let i = 0; i < 280; i += 1) till.step(16);
  const top = till.pose(first);
  const bottom = till.pose(second);
  assert.ok(Math.abs(top.y - bottom.y) > 20, `dy ${top.y - bottom.y}`);
  assert.ok(Math.abs(top.x - bottom.x) < 14, `dx ${top.x - bottom.x}`);
  till.destroy();

  const crate = createWorkshop();
  crate.spawnDrop();
  const dropped = crate.pose('drop');
  let rested = null;
  for (let i = 0; i < 100; i += 1) {
    crate.step(16);
    const pose = crate.pose('drop');
    if (pose.y > dropped.y + 80 && Math.abs(pose.vy) < 0.12) rested = pose;
  }
  assert.ok(rested, 'the boxed toy lands in the crate');
  assert.ok(Math.abs(rested.x - 588) < 40, `x ${rested.x}`);
  crate.destroy();

  const host = { x: 200, y: 120 };
  const pin = { x: 0, y: 18 };
  assert.equal(withinFit({ x: 200, y: 138 }, host, pin), true);
  assert.equal(withinFit({ x: 200 + FIT + SLOP + 4, y: 138 }, host, pin), false);

  const floor = markup({
    view: 'shop',
    progress: freshProgress(),
    shop: openDay(freshProgress(), 0),
    line: '',
    ledger: null,
  });
  assert.match(floor, /tf-belt/);
  assert.match(floor, /tf-stage/);
  assert.match(floor, /tf-saw-blade/);
});

test('wooden notes stay quiet and do not stack', () => {
  const tones = [];
  const audio = {
    tone(note) { tones.push(note); },
  };
  assert.equal(cue(null, 'wood', { now: 0 }), false);
  assert.equal(cue({}, 'wood', { now: 0 }), false);
  assert.equal(cue(audio, 'spark', { now: 5000 }), false);
  assert.equal(cue(audio, 'wood', { now: 5000 }), true);
  assert.equal(cue(audio, 'wood', { now: 5040 }), false);
  assert.equal(cue(audio, 'saw', { now: 5060 }), true);
  assert.equal(cue(audio, 'coin', { now: 5200, index: 2 }), true);
  assert.ok(tones.length >= 4);
  assert.ok(tones.every((note) => note.gain <= 0.045 && note.type !== 'sawtooth'));
});

function createEl(tag = 'div') {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    className: '',
    attrs: {},
    dataset: {},
    style: {},
    text: '',
    hidden: false,
    isConnected: true,
    listeners: {},
  };
  const names = () => el.className.split(/\s+/).filter(Boolean);
  el.classList = {
    contains: (name) => names().includes(name),
    add(...list) {
      const set = new Set(names());
      for (const name of list) set.add(name);
      el.className = [...set].join(' ');
    },
    remove(...list) {
      const drop = new Set(list);
      el.className = names().filter((name) => !drop.has(name)).join(' ');
    },
  };
  el.addEventListener = (type, fn) => {
    (el.listeners[type] ||= []).push(fn);
  };
  el.removeEventListener = (type, fn) => {
    el.listeners[type] = (el.listeners[type] || []).filter((item) => item !== fn);
  };
  el.setPointerCapture = () => {};
  el.releasePointerCapture = () => {};
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 120, right: 120, bottom: 120 });
  el.focus = () => {};
  el.appendChild = (child) => {
    child.parent = el;
    child.isConnected = true;
    el.children.push(child);
    return child;
  };
  el.remove = () => {
    if (el.parent) el.parent.children = el.parent.children.filter((child) => child !== el);
    el.parent = null;
    el.isConnected = false;
  };
  el.replaceChildren = (...nodes) => {
    el.children = [];
    el.text = '';
    for (const node of nodes) el.appendChild(node);
  };
  Object.defineProperty(el, 'textContent', {
    get() {
      return `${el.text}${el.children.map((child) => child.textContent).join('')}`.trim();
    },
    set(value) {
      el.text = String(value);
      el.children = [];
    },
  });
  Object.defineProperty(el, 'innerHTML', {
    set(html) {
      el.children = parseChildren(String(html));
      for (const child of el.children) child.parent = el;
      el.text = '';
    },
  });
  el.querySelector = (selector) => queryAll(el, selector)[0] || null;
  el.querySelectorAll = (selector) => queryAll(el, selector);
  return el;
}

function applyAttrs(el, raw) {
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
  let match;
  while ((match = re.exec(raw))) {
    const key = match[1];
    if (key === '/') continue;
    const value = match[2] ?? '';
    el.attrs[key] = value;
    if (key === 'class') el.className = value;
    else if (key === 'hidden') el.hidden = true;
    else if (key.startsWith('data-')) {
      const name = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      el.dataset[name] = value;
    }
  }
}

function parseChildren(html) {
  const holder = createEl('div');
  const stack = [holder];
  const re = /<\/([a-zA-Z0-9]+)>|<([a-zA-Z0-9]+)([^>]*?)>|([^<]+)/g;
  let match;
  while ((match = re.exec(html))) {
    if (match[1]) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tagName === match[1].toUpperCase()) {
          stack.length = i;
          break;
        }
      }
    } else if (match[2]) {
      const el = createEl(match[2]);
      applyAttrs(el, match[3] || '');
      stack[stack.length - 1].children.push(el);
      el.parent = stack[stack.length - 1];
      if (!/\/\s*$/.test(match[3] || '')) stack.push(el);
    } else if (match[4] && match[4].trim()) {
      stack[stack.length - 1].text += match[4].trim();
    }
  }
  return holder.children;
}

function selectorMatches(el, selector) {
  let rest = selector;
  const tag = /^[a-zA-Z0-9]+/.exec(rest);
  if (tag) {
    if (el.tagName !== tag[0].toUpperCase()) return false;
    rest = rest.slice(tag[0].length);
  }
  const classes = [...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((item) => item[1]);
  for (const name of classes) {
    if (!el.classList.contains(name)) return false;
  }
  const attrs = [...rest.matchAll(/\[([A-Za-z0-9_-]+)="([^"]*)"\]/g)];
  for (const [, key, value] of attrs) {
    const have = key.startsWith('data-')
      ? el.dataset[key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())]
      : el.attrs[key];
    if (String(have ?? '') !== value) return false;
  }
  return Boolean(tag || classes.length || attrs.length);
}

function queryAll(el, selector) {
  const parts = selector.trim().split(/\s+/);
  let layer = [el];
  for (const part of parts) {
    const next = [];
    const visit = (node) => {
      for (const child of node.children || []) {
        if (selectorMatches(child, part)) next.push(child);
        visit(child);
      }
    };
    for (const node of layer) visit(node);
    layer = next;
  }
  return layer;
}

function hostCount(type) {
  return (globalThis.listeners?.get(type) || []).length;
}

function installHost() {
  const listeners = new Map();
  globalThis.listeners = listeners;
  const add = (type, fn) => {
    const list = listeners.get(type) || [];
    list.push(fn);
    listeners.set(type, list);
  };
  const remove = (type, fn) => {
    listeners.set(type, (listeners.get(type) || []).filter((item) => item !== fn));
  };
  globalThis.addEventListener = add;
  globalThis.removeEventListener = remove;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.document = { createElement: (tag) => createEl(tag) };
  globalThis.localStorage = memory();
}

function fire(el, type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    target: el,
    currentTarget: el,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(el.listeners[type] || [])]) fn(event);
}

function fireHost(type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(globalThis.listeners?.get(type) || [])]) fn(event);
}

function audioStub() {
  return {
    calls: [],
    unlockFromGesture() { this.calls.push('unlock'); },
    tone() {},
    chime() { this.calls.push('chime'); },
    golden() {},
    ready() { this.calls.push('ready'); },
    celebrate() {},
    pop() {},
  };
}

function speechStub() {
  return {
    said: [],
    dead: false,
    speak(text, who = 'narrator') {
      this.said.push({ text, who });
      return Promise.resolve({ how: 'none', done: true });
    },
    prepare() {},
    cancel() {},
    destroy() { this.dead = true; },
  };
}

test('mount opens the factory from one tap and destroy drops its listeners', () => {
  installHost();
  const audio = audioStub();
  const speech = speechStub();
  let homes = 0;
  const moveBefore = hostCount('pointermove');
  const cancelBefore = hostCount('pointercancel');
  const root = createEl('div');
  const game = mountGame(root, {
    audio,
    onHome() { homes += 1; },
    speech,
  });
  assert.equal(root.querySelector('.tf').dataset.view, 'gate');
  assert.ok(root.querySelector('.tf-play'));
  assert.equal(hostCount('pointermove'), moveBefore + 1);
  assert.ok(hostCount('pointercancel') > cancelBefore);

  fire(root.querySelector('.tf-play'), 'pointerdown');
  assert.ok(audio.calls.includes('unlock'));
  assert.ok(audio.calls.includes('ready'));
  assert.equal(root.querySelector('.tf').dataset.view, 'shop');
  assert.ok(root.querySelector('.tf-customer'));
  assert.match(speech.said.at(-1).text, /picture|open|shop|factory/i);
  assert.equal(root.querySelector('.tf-box-count').textContent, '0');

  const wood = root.querySelector('[data-act="wood"]');
  fire(wood, 'pointerdown', { pointerId: 4, clientX: 8, clientY: 8 });
  fireHost('pointercancel', { pointerId: 4, clientX: 8, clientY: 8 });
  assert.equal(root.querySelector('[data-act="wood"]').dataset.have, '0');

  const woodAgain = root.querySelector('[data-act="wood"]');
  fire(woodAgain, 'pointerdown', { pointerId: 5, clientX: 8, clientY: 8 });
  fireHost('pointerup', { pointerId: 5, clientX: 12, clientY: 10 });
  assert.equal(root.querySelector('.tf-workbench').dataset.phase, 'cut');

  fire(root.querySelector('.home-btn'), 'pointerdown');
  assert.equal(homes, 1);

  game.destroy();
  assert.equal(speech.dead, true);
  assert.equal(root.querySelector('.tf'), null);
  assert.equal(hostCount('pointermove'), moveBefore);
  assert.doesNotThrow(() => game.destroy());
});

test('dev shortcuts open the coins, the ledger, and the price board without a lose screen', () => {
  installHost();
  const audio = audioStub();
  const speech = speechStub();

  const paying = createEl('div');
  const payGame = mountGame(paying, { audio, onHome() {}, dev: 'pay', speech });
  assert.ok(paying.querySelectorAll('.tf-coin').length >= 1);
  assert.equal(paying.querySelector('.tf-box-count').textContent, '0');
  const first = paying.querySelector('.tf-coin');
  fire(first, 'pointerdown', { pointerId: 3, clientX: 4, clientY: 4 });
  fireHost('pointerup', { pointerId: 3, clientX: 6, clientY: 5 });
  assert.equal(paying.querySelector('.tf-play'), null);
  payGame.destroy();

  const evening = createEl('div');
  const ledgerGame = mountGame(evening, { audio, onHome() {}, dev: 'ledger', speech });
  assert.equal(evening.querySelector('.tf').dataset.view, 'ledger');
  assert.ok(evening.querySelector('.tf-open'));
  assert.equal(evening.querySelector('.tf-play'), null);
  ledgerGame.destroy();

  const board = createEl('div');
  const priceGame = mountGame(board, { audio, onHome() {}, dev: 'price', speech });
  assert.equal(board.querySelector('.tf').dataset.view, 'price');
  assert.equal(board.querySelectorAll('.tf-choice').length, 3);
  priceGame.destroy();

  const room = createEl('div');
  const sceneGame = mountGame(room, { audio, onHome() {}, dev: 'scene', speech });
  assert.equal(room.querySelector('.tf').dataset.view, 'shop');
  assert.equal(room.querySelector('.tf-workbench').dataset.phase, 'paint');
  assert.equal(room.querySelector('.tf-scene').dataset.benches, '2');
  sceneGame.destroy();
});
