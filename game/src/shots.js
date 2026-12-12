// Deterministic seeded screenshot staging running the real engine through floors 1-12.

import { endPlayerTurn, playCard, startCombat } from './combat/resolver.js';
import { createCardInstance, getRewardPoolIds } from './data/cards.js';
import { getObtainableRelicIds } from './data/relics.js';
import { pickOne, shuffleInPlace } from './engine/rng.js';
import { addCardToDeck, createRunState, gainGold, grantRelic, upgradeCardInDeck } from './engine/state.js';
import { advanceToNode, getReachableNodeIds, pickEncounterForRoom } from './map/generator.js';

export function buildRewardOffer(runState, isElite) {
  const rng = runState.rng;
  const goldBase = isElite ? 42 : 24;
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

  return {
    gold,
    relicId,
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
        if (res.played) {
          playedOne = true;
          break;
        }
      }
      if (!playedOne) break;
    }
    if (!combat.outcome) endPlayerTurn(combat, runState);
  }
}

export function stageShotScene(shotName, seed = 42, stageRenderer = null) {
  const runState = createRunState(seed);
  const rng = runState.rng;

  // Progress authentically across Floors 1-4 for rich mid-run state
  const draftPicks = ['kiln-hammer', 'molten-aegis', 'kiln-stance', 'gold-vein-lash', 'imperial-sever'];
  for (let f = 1; f <= 4; f += 1) {
    const options = getReachableNodeIds(runState.map);
    const chosenId = options[f % options.length];
    const node = advanceToNode(runState.map, chosenId);
    runState.floor = node.floor;
    if (node.type === 'combat' || node.type === 'elite') {
      startCombat(runState, pickEncounterForRoom(node.type, node.floor, rng), node.type, rng);
      autoPlayCombat(runState);
      gainGold(runState, node.type === 'elite' ? 40 : 24);
    }
    if (f === 2) grantRelic(runState, 'golden-brush');
    if (f === 3) grantRelic(runState, 'cracked-bell');
    addCardToDeck(runState, draftPicks[f - 1], f % 2 === 0);
  }
  upgradeCardInDeck(runState, runState.deck[0].uid);

  if (shotName === 'map') {
    runState.screen = 'map';
    return { runState, selectedCardIndex: -1 };
  }

  // Advance to Floor 5 for combat showcase
  const f5Choices = getReachableNodeIds(runState.map);
  const f5Node = advanceToNode(runState.map, f5Choices[Math.min(1, f5Choices.length - 1)]);
  runState.floor = f5Node.floor;

  if (shotName === 'draft') {
    runState.floor = 6;
    const f6Choices = getReachableNodeIds(runState.map);
    const f6Node = advanceToNode(runState.map, f6Choices[Math.min(1, f6Choices.length - 1)]);
    runState.floor = f6Node.floor;
    runState.stats.enemiesDefeated += 2;
    runState.stats.elitesSlain += 1;
    runState.reward = {
      gold: 48,
      relicId: 'porcelain-mask',
      cards: [
        createCardInstance('imperial-sever', 'rw-1', false),
        createCardInstance('gilded-vessel', 'rw-2', true),
        createCardInstance('kiln-stance', 'rw-3', false),
      ],
      picked: false,
    };
    grantRelic(runState, 'porcelain-mask');
    gainGold(runState, 48);
    runState.screen = 'reward';
    return { runState, selectedCardIndex: -1 };
  }

  if (shotName === 'victory') {
    // Advance path to Floor 12 Boss and resolve real Sovereign battle
    for (let f = 6; f <= 12; f += 1) {
      const next = getReachableNodeIds(runState.map);
      const pick = advanceToNode(runState.map, next[0]);
      runState.floor = pick.floor;
      if (f === 6) {
        grantRelic(runState, 'porcelain-mask');
        grantRelic(runState, 'ember-tongs');
      }
      if (f === 9) grantRelic(runState, 'cobalt-compass');
      if (f < 12 && (pick.type === 'combat' || pick.type === 'elite')) {
        startCombat(runState, pickEncounterForRoom(pick.type, pick.floor, rng), pick.type, rng);
        autoPlayCombat(runState);
        gainGold(runState, 25);
      }
    }
    addCardToDeck(runState, 'sovereign-phoenix', true);
    addCardToDeck(runState, 'thousand-seams', false);
    runState.hp = Math.min(runState.maxHp, 58);

    const bossCombat = startCombat(runState, 'boss', 'boss', rng);
    bossCombat.playerTemper += 3;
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
    runState.screen = 'victory';
    return { runState, selectedCardIndex: -1 };
  }

  // Default: 'combat' showcase (Floor 5 fight with active Shatter FX + 5 vivid cards + aiming arc)
  const combat = startCombat(runState, 'mid', 'combat', rng);
  combat.enemies[0].crack = 3;
  combat.enemies[1].crack = 2;
  combat.playerGild = 7;
  combat.playerBlock = 9;
  combat.playerTemper = 2;
  combat.energy = 2;
  combat.hand = [
    createCardInstance('kiln-hammer', 'sh-1', true),
    createCardInstance('gold-vein-lash', 'sh-2', false),
    createCardInstance('molten-aegis', 'sh-3', false),
    createCardInstance('kiln-stance', 'sh-4', false),
    createCardInstance('celadon-stroke', 'sh-5', true),
  ];
  combat.discardPile = shuffleInPlace(rng, [
    createCardInstance('brush-strike', 'sh-d1', true),
    createCardInstance('hairline-split', 'sh-d2', false),
    createCardInstance('lacquer-ward', 'sh-d3', false),
  ]);
  const drawRemaining = Math.max(
    0,
    runState.deck.length - combat.hand.length - combat.discardPile.length - combat.exhaustPile.length
  );
  combat.drawPile = combat.drawPile.slice(0, drawRemaining);
  runState.stats.shattersTriggered += 3;
  runState.screen = 'combat';
  if (stageRenderer) {
    stageRenderer.seedShowcaseFx(0);
  }
  return { runState, selectedCardIndex: 0 };
}
