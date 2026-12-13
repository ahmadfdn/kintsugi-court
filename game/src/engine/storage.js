// Safe localStorage persistence for active runs, Ascension 0-5, and profile stats.

const RUN_KEY = 'kintsugi_court_active_run_v3';
const META_KEY = 'kintsugi_court_profile_v3';

function getStore() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadProfileMeta() {
  const store = getStore();
  const fallback = { highestAscension: 0, bestScore: 0, runsWon: 0 };
  if (!store) return fallback;
  try {
    const raw = store.getItem(META_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function saveRunToStorage(runState) {
  const store = getStore();
  if (!store || !runState || runState.screen === 'title' || runState.screen === 'victory' || runState.screen === 'defeat') return;
  try {
    const snapshot = {
      seed: runState.seed,
      heroId: runState.heroId,
      ascension: runState.ascension,
      hp: runState.hp,
      maxHp: runState.maxHp,
      gold: runState.gold,
      floor: runState.floor,
      deck: runState.deck,
      relics: runState.relics,
      potions: runState.potions,
      map: runState.map,
      stats: runState.stats,
      screen: runState.screen === 'combat' ? 'map' : runState.screen,
    };
    store.setItem(RUN_KEY, JSON.stringify(snapshot));
  } catch {}
}

export function loadRunFromStorage() {
  const store = getStore();
  if (!store) return null;
  try {
    const raw = store.getItem(RUN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSavedRun() {
  const store = getStore();
  if (!store) return;
  try { store.removeItem(RUN_KEY); } catch {}
}

export function recordRunFinish(runState, score) {
  clearSavedRun();
  const store = getStore();
  if (!store) return;
  const meta = loadProfileMeta();
  if (score > meta.bestScore) meta.bestScore = score;
  if (runState.stats.victorious) {
    meta.runsWon += 1;
    meta.highestAscension = Math.min(5, Math.max(meta.highestAscension, runState.ascension + 1));
  }
  try { store.setItem(META_KEY, JSON.stringify(meta)); } catch {}
}
