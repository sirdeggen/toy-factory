/**
 * Audrey's toy factory. A neighbor brings a picture card of wooden toys.
 * She picks a piece of wood, cuts it, paints it any color she likes, adds
 * the wheels or the string, and sets it in the gift box. Then she counts
 * the coins into the box. Nothing breaks, nothing is late, and the factory
 * closes only when she says so.
 */

export const TOYS = ['car', 'boat', 'duck', 'blocks', 'doll', 'top'];
export const PAINTS = ['ochre', 'sky', 'sage', 'clay'];
export const PRICES = [1, 2, 3];
export const STEPS = ['wood', 'cut', 'paint', 'part', 'box', 'pay'];
export const PHASES = ['cut', 'paint', 'part', 'box'];

export const VISITORS = ['mommy', 'daddy', 'olivia', 'bella', 'hugh', 'luke', 'tristan', 'mia'];

export const HELPERS = [
  { id: 'mia', step: 'cut', cost: 6 },
  { id: 'daddy', step: 'paint', cost: 8 },
  { id: 'mommy', step: 'part', cost: 10 },
  { id: 'luke', step: 'box', cost: 12 },
];

export const UPGRADES = [
  { id: 'window', cost: 6 },
  { id: 'bench', cost: 8 },
  { id: 'shelf', cost: 10 },
  { id: 'recipes', cost: 12 },
  { id: 'work', cost: 14 },
];

export const TAP_SLOP = 24;

const PART = {
  car: 'wheels',
  boat: 'sail',
  duck: 'wheels',
  blocks: 'stack',
  doll: 'arms',
  top: 'string',
};

export function canLose() {
  return false;
}

export function patience() {
  return 'waiting';
}

export function freshUpgrades() {
  return { window: false, bench: false, shelf: false, recipes: false, work: false };
}

export function freshHelpers() {
  return { cut: null, paint: null, part: null, box: null };
}

export function emptyBox() {
  return { car: 0, boat: 0, duck: 0, blocks: 0, doll: 0, top: 0 };
}

export function emptyBench() {
  return { toy: null, phase: null, color: null };
}

export function emptyBenches() {
  return [emptyBench(), emptyBench()];
}

export function freshProgress() {
  return {
    coins: 0,
    price: 2,
    upgrades: freshUpgrades(),
    helpers: freshHelpers(),
    days: 0,
    sold: emptyBox(),
    spent: 0,
  };
}

export function freshToday(spentStart = 0) {
  return { ...emptyBox(), earned: 0, spentStart };
}

export function freshShop() {
  return {
    open: false,
    seed: 1,
    wait: 0,
    order: null,
    queue: [],
    benches: emptyBenches(),
    boxed: emptyBox(),
    due: 0,
    taken: 0,
    today: freshToday(),
  };
}

/** Car, boat, and duck from the start. The recipe card adds the rest. */
export function toysOpen(progress) {
  const list = ['car', 'boat', 'duck'];
  if (progress?.upgrades?.recipes) list.push('blocks', 'doll', 'top');
  return list;
}

export function benchCount(progress) {
  return progress?.upgrades?.work ? 2 : 1;
}

export function benchSlots(shop, progress) {
  return (shop?.benches || emptyBenches()).slice(0, benchCount(progress));
}

/** Quiet pause between neighbors. A lower price brings the next one sooner. */
export function arrivalGap(progress) {
  const price = progress?.price;
  let gap = price === 1 ? 2 : price === 3 ? 5 : 3;
  if (progress?.upgrades?.window) gap -= 1;
  return Math.max(1, gap);
}

/** Picture of the street. More neighbors at a friendly price, fewer at a high one. */
export function neighborMarks(price) {
  if (price === 1) return 4;
  if (price === 3) return 2;
  return 3;
}

export function partFor(toy) {
  return PART[toy] || 'wheels';
}

export function itemCount(order) {
  if (!order?.counts) return 0;
  return TOYS.reduce((sum, toy) => sum + (order.counts[toy] || 0), 0);
}

export function payFor(price, order) {
  const each = PRICES.includes(price) ? price : 2;
  return each * itemCount(order);
}

export function visitorPool(progress) {
  const hired = new Set(Object.values(progress?.helpers || {}).filter(Boolean));
  return VISITORS.filter((id) => !hired.has(id));
}

export function orderAt(progress, seed) {
  const n = ((Number(seed) % 3) + 3) % 3;
  const count = n + 1;
  const toys = toysOpen(progress);
  const counts = emptyBox();
  for (let i = 0; i < count; i += 1) {
    const toy = toys[(Number(seed) + i) % toys.length];
    counts[toy] += 1;
  }
  const pool = visitorPool(progress);
  const id = pool[((Number(seed) % pool.length) + pool.length) % pool.length];
  return { id, counts };
}

export function expandOrder(order) {
  const list = [];
  for (const toy of TOYS) {
    for (let i = 0; i < (order?.counts?.[toy] || 0); i += 1) list.push(toy);
  }
  return list;
}

export function cardSlots(order, boxed) {
  const slots = [];
  const seen = emptyBox();
  for (const toy of TOYS) {
    for (let i = 0; i < (order?.counts?.[toy] || 0); i += 1) {
      const on = seen[toy] < (boxed?.[toy] || 0);
      if (on) seen[toy] += 1;
      slots.push({ toy, on });
    }
  }
  return slots;
}

export function freeBench(shop, progress) {
  const slots = benchSlots(shop, progress);
  for (let i = 0; i < slots.length; i += 1) {
    if (!slots[i].toy) return i;
  }
  return -1;
}

function benchAt(shop, progress, phase, index = null) {
  const limit = benchCount(progress);
  if (index != null && index >= 0) {
    if (index >= limit) return -1;
    return shop?.benches?.[index]?.phase === phase ? index : -1;
  }
  for (let i = 0; i < limit; i += 1) {
    if (shop?.benches?.[i]?.phase === phase) return i;
  }
  return -1;
}

function withBench(shop, index, bench) {
  const benches = (shop.benches || emptyBenches()).map((item, i) => (
    i === index ? bench : { ...item }
  ));
  return { ...shop, benches };
}

export function workingToy(shop, progress) {
  const busy = benchSlots(shop, progress).find((bench) => bench.toy);
  if (busy) return busy.toy;
  if (shop?.queue?.length) return shop.queue[0];
  return 'car';
}

export function settled(shop, progress) {
  return !shop?.queue?.length && benchSlots(shop, progress).every((bench) => !bench.toy);
}

export function boxReady(shop, progress) {
  if (!shop?.order || !settled(shop, progress)) return false;
  return TOYS.every((toy) => (shop.boxed?.[toy] || 0) >= (shop.order.counts[toy] || 0));
}

/**
 * What her hands should do now. A finished toy goes in the box before the
 * next piece of wood, so the gift stays easy to see.
 */
export function stepOf(shop, progress) {
  if (!shop?.open) return 'closed';
  if (!shop.order) return 'quiet';
  const slots = benchSlots(shop, progress);
  if (slots.some((bench) => bench.phase === 'box')) return 'box';
  if (slots.some((bench) => bench.phase === 'part')) return 'part';
  if (slots.some((bench) => bench.phase === 'paint')) return 'paint';
  if (slots.some((bench) => bench.phase === 'cut')) return 'cut';
  if (shop.queue.length && freeBench(shop, progress) >= 0) return 'wood';
  if (boxReady(shop, progress)) return 'pay';
  return 'quiet';
}

/** A drag onto the right spot counts, a small tap counts, a cancelled finger does not. */
export function gestureAction({ moved = 0, over = false, cancelled = false } = {}) {
  if (cancelled) return 'none';
  if (over || moved < TAP_SLOP) return 'use';
  return 'none';
}

export function setPrice(progress, price) {
  const next = Number(price);
  if (!PRICES.includes(next)) return progress;
  return { ...progress, price: next };
}

export function arrive(progress, shop) {
  const seed = Number.isInteger(shop?.seed) ? shop.seed : 1;
  const order = orderAt(progress, seed);
  return {
    ...freshShop(),
    ...shop,
    open: true,
    order,
    queue: expandOrder(order),
    benches: emptyBenches(),
    boxed: emptyBox(),
    due: payFor(progress.price, order),
    taken: 0,
    wait: 0,
    seed: seed + 1,
    today: shop?.today || freshToday(),
  };
}

export function openDay(progress, seed) {
  const shop = freshShop();
  shop.open = true;
  shop.seed = Number.isInteger(seed) ? seed : ((progress.days || 0) * 5 + 3) % 97;
  shop.today = freshToday(progress.spent || 0);
  return arrive(progress, shop);
}

/** One quiet beat. When the pause is over, a neighbor walks up. */
export function restTick(progress, shop) {
  if (!shop?.open || shop.order) return shop;
  const wait = (shop.wait || 0) + 1;
  if (wait < arrivalGap(progress)) return { ...shop, wait };
  return arrive(progress, { ...shop, wait });
}

export function placeWood(shop, progress) {
  if (!shop?.order || !shop.queue?.length) return { shop, result: 'waiting' };
  const index = freeBench(shop, progress);
  if (index < 0) return { shop, result: 'waiting' };
  const [toy, ...queue] = shop.queue;
  return {
    shop: withBench({ ...shop, queue }, index, { toy, phase: 'cut', color: null }),
    result: 'ok',
  };
}

export function cutToy(shop, progress, index = null) {
  const at = benchAt(shop, progress, 'cut', index);
  if (at < 0) return { shop, result: 'waiting' };
  const bench = shop.benches[at];
  return { shop: withBench(shop, at, { toy: bench.toy, phase: 'paint', color: null }), result: 'ok' };
}

/** Any color she picks is a good color. A chip that is not paint simply waits. */
export function paintToy(shop, progress, color, index = null) {
  if (!PAINTS.includes(color)) return { shop, result: 'waiting' };
  const at = benchAt(shop, progress, 'paint', index);
  if (at < 0) return { shop, result: 'waiting' };
  const bench = shop.benches[at];
  return { shop: withBench(shop, at, { toy: bench.toy, phase: 'part', color }), result: 'ok' };
}

export function attachToy(shop, progress, index = null) {
  const at = benchAt(shop, progress, 'part', index);
  if (at < 0) return { shop, result: 'waiting' };
  const bench = shop.benches[at];
  return { shop: withBench(shop, at, { toy: bench.toy, phase: 'box', color: bench.color }), result: 'ok' };
}

export function boxToy(shop, progress, index = null) {
  const at = benchAt(shop, progress, 'box', index);
  if (at < 0 || !shop?.order) return { shop, result: 'waiting' };
  const toy = shop.benches[at].toy;
  const boxed = { ...emptyBox(), ...shop.boxed, [toy]: (shop.boxed?.[toy] || 0) + 1 };
  return {
    shop: withBench({ ...shop, boxed }, at, emptyBench()),
    result: 'ok',
    toy,
  };
}

export function collectCoin(progress, shop) {
  const held = { progress, shop, result: 'waiting', done: false };
  if (!boxReady(shop, progress)) return held;
  if (shop.taken >= shop.due || shop.due <= 0) return held;
  const taken = shop.taken + 1;
  if (taken < shop.due) {
    return { progress, shop: { ...shop, taken }, result: 'ok', done: false };
  }
  const counts = shop.order.counts;
  const sold = emptyBox();
  for (const toy of TOYS) sold[toy] = (progress.sold?.[toy] || 0) + (counts[toy] || 0);
  const today = freshToday(shop.today?.spentStart || 0);
  for (const toy of TOYS) today[toy] = (shop.today?.[toy] || 0) + (counts[toy] || 0);
  today.earned = (shop.today?.earned || 0) + shop.due;
  return {
    progress: { ...progress, coins: (progress.coins || 0) + shop.due, sold },
    shop: {
      ...shop,
      order: null,
      queue: [],
      benches: emptyBenches(),
      boxed: emptyBox(),
      due: 0,
      taken: 0,
      today,
      wait: 0,
    },
    result: 'paid',
    done: true,
  };
}

export function buyUpgrade(progress, id) {
  const item = UPGRADES.find((upgrade) => upgrade.id === id);
  if (!item || !progress?.upgrades) return { progress, result: 'waiting' };
  if (progress.upgrades[id]) return { progress, result: 'owned' };
  if (progress.coins < item.cost) return { progress, result: 'waiting' };
  return {
    progress: {
      ...progress,
      coins: progress.coins - item.cost,
      spent: (progress.spent || 0) + item.cost,
      upgrades: { ...progress.upgrades, [id]: true },
    },
    result: 'bought',
  };
}

export function hire(progress, id) {
  const item = HELPERS.find((helper) => helper.id === id);
  if (!item || !progress?.helpers) return { progress, result: 'waiting' };
  if (progress.helpers[item.step]) return { progress, result: 'owned' };
  if (progress.coins < item.cost) return { progress, result: 'waiting' };
  return {
    progress: {
      ...progress,
      coins: progress.coins - item.cost,
      spent: (progress.spent || 0) + item.cost,
      helpers: { ...progress.helpers, [item.step]: item.id },
    },
    result: 'hired',
  };
}

export function helperFor(progress, step) {
  return progress?.helpers?.[step] || null;
}

export function helperAction(progress, shop) {
  if (!shop?.order) return null;
  const step = stepOf(shop, progress);
  if (step === 'cut' && progress?.helpers?.cut) return 'cut';
  if (step === 'paint' && progress?.helpers?.paint) return 'paint';
  if (step === 'part' && progress?.helpers?.part) return 'part';
  if (step === 'box' && progress?.helpers?.box) return 'box';
  return null;
}

export function applyHelper(progress, shop) {
  const action = helperAction(progress, shop);
  if (action === 'cut') return cutToy(shop, progress);
  if (action === 'paint') return paintToy(shop, progress, 'ochre');
  if (action === 'part') return attachToy(shop, progress);
  if (action === 'box') return boxToy(shop, progress);
  return { shop, result: 'waiting' };
}

/**
 * The day ends when she says so. An unfinished toy is set aside.
 * The ledger is only what she already sold and spent.
 */
export function closeShop(progress, shop) {
  const today = shop?.today;
  const sold = emptyBox();
  for (const toy of TOYS) sold[toy] = today?.[toy] || 0;
  const ledger = {
    sold,
    earned: today?.earned || 0,
    spent: Math.max(0, (progress?.spent || 0) - (today?.spentStart || 0)),
    box: progress?.coins || 0,
  };
  return {
    progress: { ...progress, days: (progress?.days || 0) + 1 },
    shop: freshShop(),
    ledger,
  };
}
