// Headless simulation & math suite verifying 15-floor runs, Gold-Seam Slots, Intent-Break, Artisan Seals & shots.

import assert from 'node:assert/strict';
import {
  computeAttackDamage, computeCardCost, computeIncomingForecast, endPlayerTurn,
  getMaxSeamChain, getSlotBonus, playCard, startCombat, triggerKilnSurge, usePotion,
} from '../game/src/combat/resolver.js';
import { CARD_CATALOG, createCardInstance, getCardSpec, SEAL_CATALOG } from '../game/src/data/cards.js';
import { ENEMY_CATALOG } from '../game/src/data/enemies.js';
import { HERO_ORDER } from '../game/src/data/heroes.js';
import { POTION_CATALOG } from '../game/src/data/potions.js';
import { RELIC_CATALOG } from '../game/src/data/relics.js';
import { computeRunScore, createRunState, inlayCardInDeck } from '../game/src/engine/state.js';
import { advanceToNode, getReachableNodeIds, pickEncounterForRoom } from '../game/src/map/generator.js';
import { stageShotScene } from '../game/src/shots.js';

function assertDeckInvariant(combat, expectedSize) {
  const total = combat.drawPile.length + combat.hand.length + combat.discardPile.length + combat.exhaustPile.length;
  assert.equal(total, expectedSize, `Pile conservation mismatch: ${total} vs ${expectedSize}`);
}

assert.ok(Object.keys(CARD_CATALOG).length >= 76, 'Expected >= 76 cards');
assert.ok(Object.keys(RELIC_CATALOG).length >= 24, 'Expected >= 24 relics');
assert.ok(Object.keys(POTION_CATALOG).length >= 8, 'Expected >= 8 potions');
assert.ok(Object.keys(ENEMY_CATALOG).length >= 22, 'Expected >= 22 enemies');
assert.equal(HERO_ORDER.length, 3, 'Expected 3 playable heroes');
assert.equal(Object.keys(SEAL_CATALOG).length, 3, 'Expected 3 Gold-Inlay Seals');

// Focused v4 mechanic unit tests: Seam Slots, Chain, Power discount, Shatter Intent-Break, Seals
{
  const run = createRunState(77, 'mender', 0);
  inlayCardInDeck(run, run.deck[0].uid, 'sun');
  assert.equal(run.deck[0].seal, 'sun');
  const combat = startCombat(run, 'act1', 'combat', run.rng);
  combat.energy = 10;
  combat.hand = [
    createCardInstance('brush-strike', 't-1', false, 'sun'),
    createCardInstance('kiln-stance', 't-2', false),
    createCardInstance('hairline-split', 't-3', false, 'fracture'),
    createCardInstance('lacquer-ward', 't-4', false, 'flow'),
  ];
  // 1) Sun seal promotes slot 0 directly from raw -> gilded and adds +3 dmg
  const sunDmg = computeAttackDamage(getCardSpec(combat.hand[0]), combat, combat.enemies[0], 0);
  assert.equal(sunDmg, 9);
  playCard(combat, run, 0, 0);
  assert.equal(combat.slots[0], 'gilded');
  // 2) Now card at index 0 sits in gilded slot 0 -> Power cost discounted 1 -> 0
  assert.equal(computeCardCost(getCardSpec(combat.hand[0]), combat, 0), 0);
  // 3) Force chain on slots 0 & 1 and test Chain x2 bonuses
  combat.slots[1] = 'gilded';
  assert.equal(getMaxSeamChain(combat), 2);
  assert.deepEqual(
    { dmg: getSlotBonus(combat, 1).dmgBonus, blk: getSlotBonus(combat, 1).blockBonus, surge: getSlotBonus(combat, 1).surgeBonus },
    { dmg: 6, blk: 5, surge: 15 }
  );
  // 4) Fracture seal + Shatter Intent-Break check
  const e0 = combat.enemies[0];
  e0.hp = 100; e0.maxHp = 100; e0.crack = 2;
  e0.intent = { kind: 'attack', damage: 12, effectiveDamage: 12, label: 'Test Slash' };
  const idxFrac = combat.hand.findIndex((c) => c.uid === 't-3');
  playCard(combat, run, idxFrac, 0); // 2 existing + 2 card + 2 fracture (+1 slot/mirror) >= 4 -> Shatter!
  assert.equal(e0.intent.severed, true);
  assert.equal(e0.intent.effectiveDamage, 6);
  assert.ok(run.stats.intentsSevered >= 1);
  // 5) Flow seal draws +1 and adds +15% Surge
  const surgeBefore = combat.surge;
  const handBefore = combat.hand.length;
  const idxFlow = combat.hand.findIndex((c) => c.uid === 't-4');
  playCard(combat, run, idxFlow, 0);
  assert.ok(combat.surge >= Math.min(100, surgeBefore + 30));
  assert.equal(combat.hand.length, handBefore); // -1 played + 1 drawn
}

const runConfigs = [
  { seed: 1, heroId: 'mender', asc: 0 },
  { seed: 7, heroId: 'breaker', asc: 2 },
  { seed: 42, heroId: 'weaver', asc: 3 },
  { seed: 99, heroId: 'mender', asc: 4 },
  { seed: 2026, heroId: 'breaker', asc: 5 },
];

for (const cfg of runConfigs) {
  const run = createRunState(cfg.seed, cfg.heroId, cfg.asc);
  let surgeTested = false;
  for (let floor = 1; floor <= 15; floor += 1) {
    const nextIds = getReachableNodeIds(run.map);
    assert.ok(nextIds.length > 0);
    const node = advanceToNode(run.map, nextIds[0]);
    run.floor = node.floor;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const combat = startCombat(run, pickEncounterForRoom(node.type, node.floor), node.type, run.rng);
      const deckSize = run.deck.length;
      assertDeckInvariant(combat, deckSize);
      if (floor === 1 && run.potions[1]) {
        assert.equal(usePotion(combat, run, 1).used, true);
        assertDeckInvariant(combat, deckSize);
      }
      if (!surgeTested && !combat.outcome) {
        combat.surge = 100;
        const surgesBefore = run.stats.surgesTriggered;
        assert.equal(triggerKilnSurge(combat, run).triggered, true);
        assert.equal(run.stats.surgesTriggered, surgesBefore + 1);
        assertDeckInvariant(combat, deckSize);
        surgeTested = true;
      }
      for (let turn = 0; turn < 16 && !combat.outcome; turn += 1) {
        for (let pass = 0; pass < 10 && !combat.outcome; pass += 1) {
          let played = false;
          for (let i = 0; i < combat.hand.length; i += 1) {
            const spec = getCardSpec(combat.hand[i]);
            if (computeCardCost(spec, combat, i) <= combat.energy) {
              const target = combat.enemies[combat.selectedTargetIndex];
              const expectedDmg = spec.type === 'attack' ? computeAttackDamage(spec, combat, target, i) : null;
              assert.equal(playCard(combat, run, i, combat.selectedTargetIndex).played, true);
              assertDeckInvariant(combat, deckSize);
              if (expectedDmg !== null) assert.ok(Number.isFinite(expectedDmg) && expectedDmg >= 0);
              played = true; break;
            }
          }
          if (!played) break;
        }
        if (!combat.outcome) {
          const forecast = computeIncomingForecast(combat), hpBefore = run.hp, hadNoGild = combat.playerGild === 0;
          endPlayerTurn(combat, run);
          assertDeckInvariant(combat, deckSize);
          if (hadNoGild && combat.outcome !== 'victory') {
            assert.equal(run.hp, Math.max(0, hpBefore - forecast.netHpLoss));
          }
        }
      }
      if (run.hp <= 0) break;
    }
  }
  assert.ok(Number.isInteger(computeRunScore(run)) && computeRunScore(run) >= 0);
}

for (const shot of ['combat', 'map', 'boss', 'victory']) {
  const staged = stageShotScene(shot, 42, null);
  assert.ok(staged.runState.floor >= 1 && staged.runState.floor <= 15);
  assert.ok(staged.runState.hp > 0);
  if (shot === 'combat') {
    assert.equal(staged.runState.deck.length, 18);
    assert.equal(getMaxSeamChain(staged.runState.combat), 2);
    assert.equal(staged.runState.combat.enemies[0].intent.severed, true);
    assertDeckInvariant(staged.runState.combat, 18);
  }
  if (shot === 'boss') {
    assert.equal(staged.runState.deck.length, 20);
    assert.equal(getMaxSeamChain(staged.runState.combat), 3);
    assert.equal(staged.runState.combat.surge, 100);
    assertDeckInvariant(staged.runState.combat, 20);
  }
  if (shot === 'victory') {
    assert.equal(staged.runState.stats.victorious, true);
    assert.ok(staged.runState.stats.intentsSevered >= 7);
    assert.ok(computeRunScore(staged.runState) > 900);
  }
}

console.log('ALL V4 SIMULATION, SEAM SLOT, INTENT-BREAK & SEAL TESTS PASSED.');
