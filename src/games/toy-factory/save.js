import {
  PAINTS,
  PHASES,
  PRICES,
  TOYS,
  UPGRADES,
  HELPERS,
  VISITORS,
  emptyBox,
  emptyBench,
  emptyBenches,
  freshHelpers,
  freshProgress,
  freshToday,
  freshUpgrades,
  itemCount,
  payFor,
} from './logic.js';

export const SAVE_KEY = 'sparkle-toy-factory';

const MAX_COUNT = 9999;
const VISITOR_IDS = new Set(VISITORS);

function whole(value, fallback = 0, max = MAX_COUNT) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(0, Math.floor(value)));
}

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function cleanCounts(raw, max = MAX_COUNT) {
  const counts = emptyBox();
  const data = plain(raw) || {};
  for (const toy of TOYS) counts[toy] = whole(data[toy], 0, max);
  return counts;
}

function cleanHelpers(raw) {
  const helpers = freshHelpers();
  const data = plain(raw) || {};
  for (const item of HELPERS) {
    if (data[item.step] === item.id) helpers[item.step] = item.id;
  }
  return helpers;
}

function cleanProgress(raw) {
  const base = freshProgress();
  const data = plain(raw) || {};
  const upgrades = freshUpgrades();
  const stored = plain(data.upgrades) || {};
  for (const item of UPGRADES) upgrades[item.id] = stored[item.id] === true;
  const price = Number(data.price);
  return {
    coins: whole(data.coins),
    price: PRICES.includes(price) ? price : base.price,
    upgrades,
    helpers: cleanHelpers(data.helpers),
    days: whole(data.days),
    sold: cleanCounts(data.sold),
    spent: whole(data.spent),
  };
}

function cleanOrder(raw) {
  const data = plain(raw);
  if (!data || !VISITOR_IDS.has(data.id)) return null;
  const counts = cleanCounts(data.counts, 3);
  if (itemCount({ counts }) < 1) return null;
  return { id: data.id, counts };
}

function cleanBench(raw) {
  const data = plain(raw);
  if (!data || !TOYS.includes(data.toy) || !PHASES.includes(data.phase)) return emptyBench();
  const color = PAINTS.includes(data.color) ? data.color : null;
  if ((data.phase === 'part' || data.phase === 'box') && !color) {
    return { toy: data.toy, phase: 'paint', color: null };
  }
  if (data.phase === 'cut' || data.phase === 'paint') {
    return { toy: data.toy, phase: data.phase, color: null };
  }
  return { toy: data.toy, phase: data.phase, color };
}

function cleanShop(raw, progress) {
  const data = plain(raw);
  if (!data || data.open !== true) return null;
  const order = cleanOrder(data.order);
  const queue = [];
  if (order && Array.isArray(data.queue)) {
    for (const toy of data.queue) {
      if (TOYS.includes(toy) && queue.length < 6) queue.push(toy);
    }
  }
  const benchesRaw = Array.isArray(data.benches) ? data.benches : [];
  const today = freshToday();
  const todayRaw = plain(data.today) || {};
  for (const toy of TOYS) today[toy] = whole(todayRaw[toy]);
  today.earned = whole(todayRaw.earned);
  today.spentStart = whole(todayRaw.spentStart);
  const due = order ? whole(data.due, payFor(progress.price, order), 20) : 0;
  const taken = order ? Math.min(due, whole(data.taken, 0, 20)) : 0;
  return {
    open: true,
    seed: whole(data.seed, 1, 9999),
    wait: order ? 0 : whole(data.wait, 0, 20),
    order,
    queue,
    benches: order
      ? [cleanBench(benchesRaw[0]), cleanBench(benchesRaw[1])]
      : emptyBenches(),
    boxed: order ? cleanCounts(data.boxed, 6) : emptyBox(),
    due: order ? Math.max(1, due) : 0,
    taken,
    today,
  };
}

function cleanLedger(raw) {
  const data = plain(raw);
  if (!data) return null;
  return {
    sold: cleanCounts(data.sold),
    earned: whole(data.earned),
    spent: whole(data.spent),
    box: whole(data.box),
  };
}

export function freshSession() {
  return { progress: freshProgress(), shop: null, ledger: null };
}

/** Junk, partial, and hostile saves become a calm factory. Known coins and upgrades stay. */
export function parseSave(raw) {
  const fresh = freshSession();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return fresh;
    }
  }
  if (!plain(data)) return fresh;
  const progress = cleanProgress(data.progress && plain(data.progress) ? data.progress : data);
  const shop = cleanShop(data.shop, progress);
  return {
    progress,
    shop,
    ledger: shop ? null : cleanLedger(data.ledger),
  };
}

export function loadSession(store = globalThis.localStorage) {
  try {
    if (!store) return freshSession();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSession();
  }
}

export function saveSession(session, store = globalThis.localStorage) {
  try {
    if (!store) return;
    const clean = parseSave(session);
    store.setItem(SAVE_KEY, JSON.stringify({ v: 1, ...clean }));
  } catch {
    // Private mode and a full disk still leave the factory playable.
  }
}
