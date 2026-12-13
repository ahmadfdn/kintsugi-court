// Deterministic seeded screenshot staging running the v4 engine through 3 Acts (15 floors).

import { endPlayerTurn, playCard, startCombat, triggerKilnSurge } from './combat/resolver.js';
import { createCardInstance, getRewardPoolIds } from './data/cards.js';
import { createEnemyInstance, selectNextIntent } from './data/enemies.js';
import { getRandomPotionId } from './data/potions.js';
import { getObtainableRelicIds } from './data/relics.js';
import { pickOne, shuffleInPlace } from './engine/rng.js';
import { addCardToDeck, addPotion, createRunState, gainGold, grantRelic, inlayCardInDeck, upgradeCardInDeck } from './engine/state.js';
import { advanceToNode, getReachableNodeIds, pickEncounterForRoom } from './map/generator.js';

const ci = createCardInstance;

export function buildRewardOffer(runState, isElite) {
  const rng = runState.rng, goldBase = isElite ? 44 : 26;
  const gold = goldBase + (runState.relics.includes('gilded-abacus') ? Math.round(goldBase * 0.2) : 0);
  gainGold(runState, gold);
  const commons = getRewardPoolIds('common'), uncommons = getRewardPoolIds('uncommon'), rares = getRewardPoolIds('rare');
  const chosenIds = [], poolOrder = isElite ? [uncommons, rares, uncommons] : [commons, uncommons, commons];
  for (const pool of poolOrder) {
    const candidates = pool.filter((id) => !chosenIds.includes(id));
    chosenIds.push(pickOne(rng, candidates.length > 0 ? candidates : pool));
  }
  let relicId = null;
  if (isElite) {
    const avail = getObtainableRelicIds(runState.relics);
    if (avail.length > 0) { relicId = pickOne(rng, avail); grantRelic(runState, relicId); }
  }
  let potionId = null;
  if ((isElite || rng() < 0.35) && runState.potions.some((p) => p === null)) {
    potionId = getRandomPotionId(rng); addPotion(runState, potionId);
  }
  return { gold, relicId, potionId, picked: false, cards: chosenIds.map((id, i) => ci(id, `reward-${runState.floor}-${i}`, isElite && i === 1)) };
}

function autoPlayCombat(runState) {
  const combat = runState.combat;
  for (let safety = 0; safety < 32 && !combat.outcome; safety += 1) {
    if (combat.surge >= 100) triggerKilnSurge(combat, runState);
    for (let pass = 0; pass < 10 && !combat.outcome; pass += 1) {
      let playedOne = false;
      for (let i = 0; i < combat.hand.length; i += 1) {
        if (playCard(combat, runState, i, 0).played) { playedOne = true; break; }
      }
      if (!playedOne) break;
    }
    if (!combat.outcome) {
      endPlayerTurn(combat, runState);
      if (combat.outcome === 'defeat' && runState.screen !== 'victory') { runState.hp = Math.round(runState.maxHp * 0.55); combat.outcome = null; }
    }
  }
}

function partitionShowcasePiles(runState, combat, hand, discard, exhaust) {
  combat.hand = hand;
  combat.discardPile = shuffleInPlace(runState.rng, discard);
  combat.exhaustPile = exhaust;
  const remaining = Math.max(0, runState.deck.length - hand.length - discard.length - exhaust.length);
  combat.drawPile = runState.deck.slice(0, remaining).map((c) => ({ ...c }));
}

export function stageShotScene(shotName, seed = 42, stageRenderer = null) {
  const runState = createRunState(seed, 'mender', 3);
  const rng = runState.rng;
  const midPicks = ['kiln-hammer', 'molten-aegis', 'kiln-stance', 'gold-vein-lash', 'celadon-stroke', 'seam-burst', 'faultline-cut', 'ember-polish'];

  for (let f = 1; f <= 6; f += 1) {
    const options = getReachableNodeIds(runState.map);
    const node = advanceToNode(runState.map, options[f % options.length]);
    runState.floor = node.floor;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      startCombat(runState, pickEncounterForRoom(node.type, node.floor), node.type, rng);
      autoPlayCombat(runState);
      runState.hp = Math.max(runState.hp, 46);
      gainGold(runState, node.type === 'combat' ? 26 : 42);
    }
    if (f === 2) grantRelic(runState, 'golden-brush');
    if (f === 4) grantRelic(runState, 'cracked-bell');
    if (f === 6) grantRelic(runState, 'porcelain-mask');
    addCardToDeck(runState, midPicks[f - 1], f % 2 === 0);
  }
  addCardToDeck(runState, midPicks[6], true);
  addCardToDeck(runState, midPicks[7], false);
  upgradeCardInDeck(runState, runState.deck[0].uid);
  const findCard = (id) => runState.deck.find((c) => c.id === id);
  if (findCard('kiln-hammer')) inlayCardInDeck(runState, findCard('kiln-hammer').uid, 'fracture');
  if (findCard('gold-vein-lash')) inlayCardInDeck(runState, findCard('gold-vein-lash').uid, 'sun');
  if (findCard('celadon-stroke')) inlayCardInDeck(runState, findCard('celadon-stroke').uid, 'flow');

  const f7Node = advanceToNode(runState.map, getReachableNodeIds(runState.map)[0]);
  runState.floor = f7Node.floor;
  grantRelic(runState, 'kiln-bellows');
  runState.potions = ['molten-tonic', 'fracture-vial', 'gold-resin'];
  runState.hp = 62;

  if (shotName === 'map') {
    runState.screen = 'map';
    return { runState, selectedCardIndex: -1 };
  }

  if (shotName === 'combat') {
    runState.floor = 8;
    const combat = startCombat(runState, 'act2', 'combat', rng);
    combat.enemies = [
      createEnemyInstance('shard-stalker', 'sc-1', 1.24),
      createEnemyInstance('cinnabar-hound', 'sc-2', 1.24),
      createEnemyInstance('kiln-apprentice', 'sc-3', 1.24),
    ];
    for (const enemy of combat.enemies) selectNextIntent(enemy, 1, runState.ascension);
    combat.enemies[0].crack = 3; combat.enemies[1].crack = 2; combat.enemies[2].crack = 2;
    combat.enemies[0].intent = { ...combat.enemies[0].intent, origDamage: 12, origHits: 1, effectiveDamage: 6, severed: true };
    combat.slots = ['gilded', 'gilded', 'cracked', 'raw', 'raw'];
    combat.playerGild = 8; combat.playerBlock = 10; combat.playerTemper = 2;
    combat.energy = 2; combat.surge = 75; combat.cardsPlayedThisTurn = 2; combat.attacksPlayedInBattle = 3;
    runState.stats.intentsSevered = Math.max(4, runState.stats.intentsSevered || 0);
    partitionShowcasePiles(runState, combat,
      [ci('kiln-hammer', 'sh-1', true, 'fracture'), ci('gold-vein-lash', 'sh-2', false, 'sun'), ci('molten-aegis', 'sh-3', false), ci('kiln-stance', 'sh-4', false), ci('celadon-stroke', 'sh-5', true, 'flow')],
      [ci('brush-strike', 'sh-d1', true), ci('hairline-split', 'sh-d2', false), ci('lacquer-ward', 'sh-d3', false), ci('gold-dusting', 'sh-d4', false)],
      [ci('ember-polish', 'sh-ex1', false)]
    );
    runState.stats.shattersTriggered = Math.max(3, runState.stats.shattersTriggered);
    runState.screen = 'combat';
    if (stageRenderer) stageRenderer.seedShowcaseFx(0, 3);
    return { runState, selectedCardIndex: 0 };
  }

  for (let f = 8; f <= 15; f += 1) {
    const pick = advanceToNode(runState.map, getReachableNodeIds(runState.map)[0]);
    runState.floor = pick.floor;
    if (f === 9) grantRelic(runState, 'velvet-cushion');
    if (f === 12) grantRelic(runState, 'ember-tongs');
    if (f < 15 && (pick.type === 'combat' || pick.type === 'elite' || pick.type === 'boss')) {
      startCombat(runState, pickEncounterForRoom(pick.type, pick.floor), pick.type, rng);
      autoPlayCombat(runState);
      runState.hp = Math.max(runState.hp, 42);
      gainGold(runState, 26);
    }
  }
  addCardToDeck(runState, 'sovereign-phoenix', true, 'flow');
  addCardToDeck(runState, 'imperial-sever', true);
  if (findCard('seam-burst')) inlayCardInDeck(runState, findCard('seam-burst').uid, 'fracture');
  runState.hp = Math.min(runState.maxHp, 58);

  if (shotName === 'boss') {
    const bossCombat = startCombat(runState, 'boss', 'boss', rng);
    bossCombat.enemies[0].hp = 82; bossCombat.enemies[0].phase = 2; bossCombat.enemies[0].crack = 4;
    bossCombat.turn = 4;
    selectNextIntent(bossCombat.enemies[0], 4, runState.ascension);
    bossCombat.slots = ['cracked', 'gilded', 'gilded', 'gilded', 'raw'];
    bossCombat.playerGild = 12; bossCombat.playerBlock = 16; bossCombat.playerTemper = 3;
    bossCombat.energy = 3; bossCombat.maxEnergy = 3; bossCombat.surge = 100;
    bossCombat.cardsPlayedThisTurn = 2; bossCombat.attacksPlayedInBattle = 2;
    partitionShowcasePiles(runState, bossCombat,
      [ci('imperial-seal', 'bs-1', false), ci('imperial-sever', 'bs-2', true, 'sun'), ci('thousand-seams', 'bs-3', false, 'fracture'), ci('golden-brazier', 'bs-4', false, 'flow'), ci('kintsugi-rebuke', 'bs-5', true)],
      [ci('faultline-cut', 'bs-d1', true), ci('molten-aegis', 'bs-d2', false), ci('brush-strike', 'bs-d3', true), ci('seam-burst', 'bs-d4', false, 'fracture')],
      [ci('kiln-stance', 'bs-ex1', false), ci('ember-polish', 'bs-ex2', true)]
    );
    runState.screen = 'combat';
    if (stageRenderer) stageRenderer.seedShowcaseFx(0, 1);
    return { runState, selectedCardIndex: 1 };
  }

  const bossCombat = startCombat(runState, 'boss', 'boss', rng);
  bossCombat.playerTemper += 6; bossCombat.playerBlock += 18; bossCombat.enemies[0].crack = 4;
  bossCombat.hand.unshift(ci('faultline-cut', 'boss-shatter', true));
  playCard(bossCombat, runState, 0, 0);
  autoPlayCombat(runState);
  if (!runState.stats.victorious) {
    bossCombat.enemies[0].hp = 0; bossCombat.outcome = 'victory';
    runState.stats.enemiesDefeated += 1; runState.stats.bossesSlain += 1; runState.stats.victorious = true;
  }
  runState.stats.shattersTriggered = Math.max(4, runState.stats.shattersTriggered);
  runState.stats.intentsSevered = Math.max(7, runState.stats.intentsSevered || 0);
  runState.stats.surgesTriggered = Math.max(2, runState.stats.surgesTriggered || 0);
  runState.screen = 'victory';
  return { runState, selectedCardIndex: -1 };
}
