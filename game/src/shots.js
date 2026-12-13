// Deterministic seeded screenshot staging running the real engine through 3 Acts (15 floors).

import { endPlayerTurn, playCard, startCombat } from './combat/resolver.js';
import { createCardInstance, getRewardPoolIds } from './data/cards.js';
import { createEnemyInstance, selectNextIntent } from './data/enemies.js';
import { getRandomPotionId } from './data/potions.js';
import { getObtainableRelicIds } from './data/relics.js';
import { pickOne, shuffleInPlace } from './engine/rng.js';
import { addCardToDeck, addPotion, createRunState, gainGold, grantRelic, upgradeCardInDeck } from './engine/state.js';
import { advanceToNode, getReachableNodeIds, pickEncounterForRoom } from './map/generator.js';

export function buildRewardOffer(runState, isElite) {
  const rng = runState.rng;
  const goldBase = isElite ? 44 : 26;
  const goldBonus = runState.relics.includes('gilded-abacus') ? Math.round(goldBase * 0.2) : 0;
  const gold = goldBase + goldBonus;
  gainGold(runState, gold);

  const commons = getRewardPoolIds('common');
  const uncommons = getRewardPoolIds('uncommon');
  const rares = getRewardPoolIds('rare');
  const chosenIds = [];
  const poolOrder = isElite ? [uncommons, rares, uncommons] : [commons, uncommons, commons];

  for (const pool of poolOrder) {
    const candidates = pool.filter((id) => !chosenIds.includes(id));
    chosenIds.push(pickOne(rng, candidates.length > 0 ? candidates : pool));
  }

  let relicId = null;
  if (isElite) {
    const avail = getObtainableRelicIds(runState.relics);
    if (avail.length > 0) {
      relicId = pickOne(rng, avail);
      grantRelic(runState, relicId);
    }
  }

  let potionId = null;
  if ((isElite || rng() < 0.35) && runState.potions.some((p) => p === null)) {
    potionId = getRandomPotionId(rng);
    addPotion(runState, potionId);
  }

  return {
    gold,
    relicId,
    potionId,
    cards: chosenIds.map((id, i) => createCardInstance(id, `reward-${runState.floor}-${i}`, isElite && i === 1)),
    picked: false,
  };
}

function autoPlayCombat(runState) {
  const combat = runState.combat;
  for (let safety = 0; safety < 24 && !combat.outcome; safety += 1) {
    for (let pass = 0; pass < 10 && !combat.outcome; pass += 1) {
      let playedOne = false;
      for (let i = 0; i < combat.hand.length; i += 1) {
        const res = playCard(combat, runState, i, 0);
        if (res.played) { playedOne = true; break; }
      }
      if (!playedOne) break;
    }
    if (!combat.outcome) endPlayerTurn(combat, runState);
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
  const runState = createRunState(seed);
  const rng = runState.rng;

  const midPicks = ['kiln-hammer', 'molten-aegis', 'kiln-stance', 'gold-vein-lash', 'celadon-stroke', 'seam-burst'];
  for (let f = 1; f <= 6; f += 1) {
    const options = getReachableNodeIds(runState.map);
    const chosenId = options[f % options.length];
    const node = advanceToNode(runState.map, chosenId);
    runState.floor = node.floor;
    if (node.type === 'combat' || node.type === 'elite') {
      startCombat(runState, pickEncounterForRoom(node.type, node.floor, rng), node.type, rng);
      autoPlayCombat(runState);
      gainGold(runState, node.type === 'elite' ? 42 : 26);
    }
    if (f === 2) grantRelic(runState, 'golden-brush');
    if (f === 4) grantRelic(runState, 'cracked-bell');
    if (f === 6) grantRelic(runState, 'porcelain-mask');
    addCardToDeck(runState, midPicks[f - 1], f % 2 === 0);
  }
  upgradeCardInDeck(runState, runState.deck[0].uid);

  const f7Choices = getReachableNodeIds(runState.map);
  const f7Node = advanceToNode(runState.map, f7Choices[0]);
  runState.floor = f7Node.floor;
  runState.potions = ['molten-tonic', 'fracture-vial', 'aegis-lacquer'];
  runState.hp = 62;

  if (shotName === 'map') {
    runState.screen = 'map';
    return { runState, selectedCardIndex: -1 };
  }

  if (shotName === 'combat') {
    const combat = startCombat(runState, 'act2', 'combat', rng);
    combat.enemies = [
      createEnemyInstance('shard-stalker', 'sc-1', 1.24),
      createEnemyInstance('cinnabar-hound', 'sc-2', 1.24),
      createEnemyInstance('kiln-apprentice', 'sc-3', 1.24),
    ];
    for (const enemy of combat.enemies) selectNextIntent(enemy, 1);
    combat.enemies[0].crack = 3;
    combat.enemies[1].crack = 2;
    combat.enemies[2].crack = 2;
    combat.playerGild = 8;
    combat.playerBlock = 10;
    combat.playerTemper = 2;
    combat.energy = 2;
    combat.cardsPlayedThisTurn = 2;
    partitionShowcasePiles(
      runState, combat,
      [
        createCardInstance('kiln-hammer', 'sh-1', true),
        createCardInstance('gold-vein-lash', 'sh-2', false),
        createCardInstance('molten-aegis', 'sh-3', false),
        createCardInstance('kiln-stance', 'sh-4', false),
        createCardInstance('celadon-stroke', 'sh-5', true),
      ],
      [
        createCardInstance('brush-strike', 'sh-d1', true),
        createCardInstance('hairline-split', 'sh-d2', false),
        createCardInstance('lacquer-ward', 'sh-d3', false),
      ],
      [createCardInstance('ember-polish', 'sh-ex1', false)]
    );
    runState.stats.shattersTriggered = Math.max(3, runState.stats.shattersTriggered);
    runState.screen = 'combat';
    if (stageRenderer) stageRenderer.seedShowcaseFx(0, 3);
    return { runState, selectedCardIndex: 0 };
  }

  // Advance through Act II & III (Floors 8-15) for Boss and Victory scenes
  for (let f = 8; f <= 15; f += 1) {
    const next = getReachableNodeIds(runState.map);
    const pick = advanceToNode(runState.map, next[0]);
    runState.floor = pick.floor;
    if (f === 9) grantRelic(runState, 'velvet-cushion');
    if (f === 12) { grantRelic(runState, 'ember-tongs'); grantRelic(runState, 'cobalt-compass'); }
    if (f < 15 && (pick.type === 'combat' || pick.type === 'elite')) {
      startCombat(runState, pickEncounterForRoom(pick.type, pick.floor), pick.type, rng);
      autoPlayCombat(runState);
      gainGold(runState, 26);
    }
  }
  addCardToDeck(runState, 'sovereign-phoenix', true);
  addCardToDeck(runState, 'imperial-sever', true);
  runState.hp = Math.min(runState.maxHp, 58);

  if (shotName === 'boss') {
    const bossCombat = startCombat(runState, 'boss', 'boss', rng);
    bossCombat.enemies[0].hp = 82;
    bossCombat.enemies[0].phase = 2;
    bossCombat.enemies[0].crack = 4;
    bossCombat.turn = 4;
    selectNextIntent(bossCombat.enemies[0], 4);
    bossCombat.playerGild = 12;
    bossCombat.playerBlock = 16;
    bossCombat.playerTemper = 3;
    bossCombat.energy = 3;
    bossCombat.maxEnergy = 3;
    bossCombat.cardsPlayedThisTurn = 2;
    partitionShowcasePiles(
      runState, bossCombat,
      [
        createCardInstance('imperial-seal', 'bs-1', false),
        createCardInstance('imperial-sever', 'bs-2', true),
        createCardInstance('thousand-seams', 'bs-3', false),
        createCardInstance('golden-brazier', 'bs-4', false),
        createCardInstance('kintsugi-rebuke', 'bs-5', true),
      ],
      [
        createCardInstance('faultline-cut', 'bs-d1', true),
        createCardInstance('molten-aegis', 'bs-d2', false),
        createCardInstance('brush-strike', 'bs-d3', true),
      ],
      [
        createCardInstance('kiln-stance', 'bs-ex1', false),
        createCardInstance('ember-polish', 'bs-ex2', true),
      ]
    );
    runState.screen = 'combat';
    if (stageRenderer) stageRenderer.seedShowcaseFx(0, 1);
    return { runState, selectedCardIndex: 1 };
  }

  // Default / victory: complete Boss encounter
  const bossCombat = startCombat(runState, 'boss', 'boss', rng);
  bossCombat.playerTemper += 4;
  bossCombat.enemies[0].crack = 4;
  bossCombat.hand.unshift(createCardInstance('faultline-cut', 'boss-shatter', true));
  playCard(bossCombat, runState, 0, 0);
  autoPlayCombat(runState);
  if (!runState.stats.victorious) {
    bossCombat.enemies[0].hp = 0;
    bossCombat.outcome = 'victory';
    runState.stats.enemiesDefeated += 1;
    runState.stats.bossesSlain += 1;
    runState.stats.victorious = true;
  }
  runState.stats.shattersTriggered = Math.max(4, runState.stats.shattersTriggered);
  runState.screen = 'victory';
  return { runState, selectedCardIndex: -1 };
}
