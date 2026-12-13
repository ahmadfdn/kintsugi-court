// Single source of truth for expedition state, 3 heroes, Ascension 0-5, relics, potions, and score.

import { createCardInstance, SEAL_CATALOG } from '../data/cards.js';
import { getHeroById } from '../data/heroes.js';
import { POTION_CATALOG } from '../data/potions.js';
import { RELIC_CATALOG } from '../data/relics.js';
import { generateExpeditionMap, TOTAL_FLOORS } from '../map/generator.js';
import { createSeededRng } from './rng.js';

export const MAX_POTIONS = 3;

export function createRunState(seed = 42, heroId = 'mender', ascension = 0) {
  const rng = createSeededRng(seed);
  const hero = getHeroById(heroId);
  let uidSeq = 1;
  const nextUid = () => `c-${uidSeq++}`;

  const deck = hero.starterDeck.map((cardId) => createCardInstance(cardId, nextUid(), false));
  const map = generateExpeditionMap(rng);
  const cleanAsc = Math.max(0, Math.min(5, Number(ascension) || 0));

  return {
    seed,
    heroId: hero.id,
    ascension: cleanAsc,
    rng,
    nextUid,
    screen: 'title',
    hp: hero.maxHp,
    maxHp: hero.maxHp,
    gold: 95,
    floor: 0,
    totalFloors: TOTAL_FLOORS,
    deck,
    relics: [hero.starterRelic],
    potions: ['molten-tonic', 'fracture-vial', null],
    map,
    combat: null,
    reward: null,
    market: null,
    activeEvent: null,
    lastNodeType: null,
    stats: {
      enemiesDefeated: 0,
      elitesSlain: 0,
      bossesSlain: 0,
      cardsPlayed: 0,
      shattersTriggered: 0,
      intentsSevered: 0,
      seamsGilded: 0,
      surgesTriggered: 0,
      potionsUsed: 0,
      totalDamageDealt: 0,
      totalBlockGained: 0,
      goldEarned: 95,
      turnsTaken: 0,
      victorious: false,
    },
  };
}

export function hydrateRunState(snapshot) {
  const base = createRunState(snapshot.seed, snapshot.heroId, snapshot.ascension);
  return {
    ...base,
    ...snapshot,
    rng: createSeededRng((snapshot.seed || 42) + (snapshot.floor || 0) * 17),
  };
}

export function addCardToDeck(runState, cardId, upgraded = false, seal = null) {
  const card = createCardInstance(cardId, runState.nextUid(), upgraded, seal);
  runState.deck.push(card);
  return card;
}

export function removeCardFromDeck(runState, uid) {
  const idx = runState.deck.findIndex((c) => c.uid === uid);
  if (idx === -1) return false;
  runState.deck.splice(idx, 1);
  return true;
}

export function upgradeCardInDeck(runState, uid) {
  const card = runState.deck.find((c) => c.uid === uid);
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  return true;
}

export function inlayCardInDeck(runState, uid, sealId) {
  const card = runState.deck.find((c) => c.uid === uid);
  if (!card || card.seal || !SEAL_CATALOG[sealId]) return false;
  card.seal = sealId;
  return true;
}

export function grantRelic(runState, relicId) {
  if (!RELIC_CATALOG[relicId] || runState.relics.includes(relicId)) return false;
  runState.relics.push(relicId);
  if (relicId === 'velvet-cushion') {
    runState.maxHp += 7;
    runState.hp = Math.min(runState.maxHp, runState.hp + 7);
  }
  return true;
}

export function addPotion(runState, potionId) {
  if (!POTION_CATALOG[potionId]) return false;
  const emptyIdx = runState.potions.findIndex((p) => p === null);
  if (emptyIdx === -1) return false;
  runState.potions[emptyIdx] = potionId;
  return true;
}

export function healPlayer(runState, amount) {
  const before = runState.hp;
  runState.hp = Math.min(runState.maxHp, runState.hp + Math.max(0, amount));
  return runState.hp - before;
}

export function gainGold(runState, amount) {
  const clean = Math.max(0, Math.round(amount));
  runState.gold += clean;
  runState.stats.goldEarned += clean;
  return clean;
}

export function computeRunScore(runState) {
  const s = runState.stats;
  const upgradedCount = runState.deck.filter((c) => c.upgraded).length;
  const inlaidCount = runState.deck.filter((c) => c.seal).length;
  return (
    runState.floor * 35 +
    s.enemiesDefeated * 25 +
    s.elitesSlain * 60 +
    s.bossesSlain * 180 +
    s.shattersTriggered * 18 +
    (s.intentsSevered || 0) * 16 +
    (s.surgesTriggered || 0) * 20 +
    upgradedCount * 15 +
    inlaidCount * 20 +
    runState.relics.length * 30 +
    runState.ascension * (s.victorious ? 45 : 15) +
    (s.victorious ? 220 + runState.hp * 2 : 0)
  );
}
