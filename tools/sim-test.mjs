// Headless simulation & math consistency suite verifying 15-floor runs, 3 heroes, Ascension, Surge, and shot states.

import assert from 'node:assert/strict';
import {
  computeAttackDamage, computeIncomingForecast, endPlayerTurn,
  playCard, startCombat, triggerKilnSurge, usePotion,
} from '../game/src/combat/resolver.js';
import { CARD_CATALOG, getCardSpec } from '../game/src/data/cards.js';
import { ENEMY_CATALOG } from '../game/src/data/enemies.js';
import { HERO_ORDER } from '../game/src/data/heroes.js';
import { POTION_CATALOG } from '../game/src/data/potions.js';
import { RELIC_CATALOG } from '../game/src/data/relics.js';
import { computeRunScore, createRunState } from '../game/src/engine/state.js';
import { advanceToNode, getReachableNodeIds, pickEncounterForRoom } from '../game/src/map/generator.js';
import { stageShotScene } from '../game/src/shots.js';

function assertDeckInvariant(combat, expectedSize) {
  const total =
    combat.drawPile.length +
    combat.hand.length +
    combat.discardPile.length +
    combat.exhaustPile.length;
  assert.equal(total, expectedSize, `Pile conservation mismatch: ${total} vs ${expectedSize}`);
}

assert.ok(Object.keys(CARD_CATALOG).length >= 76, `Expected >= 76 cards, got ${Object.keys(CARD_CATALOG).length}`);
assert.ok(Object.keys(RELIC_CATALOG).length >= 24, `Expected >= 24 relics, got ${Object.keys(RELIC_CATALOG).length}`);
assert.ok(Object.keys(POTION_CATALOG).length >= 8, `Expected >= 8 potions, got ${Object.keys(POTION_CATALOG).length}`);
assert.ok(Object.keys(ENEMY_CATALOG).length >= 22, `Expected >= 22 enemies, got ${Object.keys(ENEMY_CATALOG).length}`);
assert.equal(HERO_ORDER.length, 3, 'Expected 3 playable heroes');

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
    assert.ok(nextIds.length > 0, `Seed ${cfg.seed} floor ${floor} has reachable nodes`);
    const node = advanceToNode(run.map, nextIds[0]);
    run.floor = node.floor;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const combat = startCombat(run, pickEncounterForRoom(node.type, node.floor), node.type, run.rng);
      const deckSize = run.deck.length;
      assertDeckInvariant(combat, deckSize);

      if (floor === 1 && run.potions[1]) {
        const potRes = usePotion(combat, run, 1);
        assert.equal(potRes.used, true);
        assertDeckInvariant(combat, deckSize);
      }

      if (!surgeTested && !combat.outcome) {
        combat.surge = 100;
        const surgesBefore = run.stats.surgesTriggered;
        const surgeRes = triggerKilnSurge(combat, run);
        assert.equal(surgeRes.triggered, true);
        assert.equal(run.stats.surgesTriggered, surgesBefore + 1);
        assert.ok(combat.surge >= 0 && combat.surge <= 100);
        assertDeckInvariant(combat, deckSize);
        surgeTested = true;
      }

      for (let turn = 0; turn < 16 && !combat.outcome; turn += 1) {
        for (let pass = 0; pass < 10 && !combat.outcome; pass += 1) {
          let played = false;
          for (let i = 0; i < combat.hand.length; i += 1) {
            const spec = getCardSpec(combat.hand[i]);
            if (spec.cost <= combat.energy) {
              const target = combat.enemies[combat.selectedTargetIndex];
              const expectedDmg = spec.type === 'attack' ? computeAttackDamage(spec, combat, target) : null;
              const res = playCard(combat, run, i, combat.selectedTargetIndex);
              assert.equal(res.played, true);
              assertDeckInvariant(combat, deckSize);
              if (expectedDmg !== null) assert.ok(Number.isFinite(expectedDmg) && expectedDmg >= 0);
              played = true;
              break;
            }
          }
          if (!played) break;
        }
        if (!combat.outcome) {
          const forecast = computeIncomingForecast(combat);
          const hpBefore = run.hp;
          const hadNoGild = combat.playerGild === 0;
          endPlayerTurn(combat, run);
          assertDeckInvariant(combat, deckSize);
          if (hadNoGild && combat.outcome !== 'victory') {
            assert.equal(run.hp, Math.max(0, hpBefore - forecast.netHpLoss), 'Forecast netHpLoss matches endPlayerTurn HP delta');
          }
        }
      }
      if (run.hp <= 0) break;
    }
  }
  const score = computeRunScore(run);
  assert.ok(Number.isInteger(score) && score >= 0, `Valid run score for seed ${cfg.seed}`);
}

for (const shot of ['combat', 'map', 'boss', 'victory']) {
  const staged = stageShotScene(shot, 42, null);
  assert.ok(staged.runState.floor >= 1 && staged.runState.floor <= 15);
  assert.ok(staged.runState.hp > 0);
  if (shot === 'combat') {
    assert.equal(staged.runState.deck.length, 18);
    assert.equal(staged.runState.combat.hand.length, 5);
    assert.equal(staged.runState.combat.drawPile.length, 8);
    assert.equal(staged.runState.combat.discardPile.length, 4);
    assert.equal(staged.runState.combat.exhaustPile.length, 1);
    assert.equal(staged.runState.combat.enemies.length, 3);
    assertDeckInvariant(staged.runState.combat, 18);
  }
  if (shot === 'boss') {
    assert.equal(staged.runState.deck.length, 20);
    assert.equal(staged.runState.combat.hand.length, 5);
    assert.equal(staged.runState.combat.drawPile.length, 9);
    assert.equal(staged.runState.combat.discardPile.length, 4);
    assert.equal(staged.runState.combat.exhaustPile.length, 2);
    assert.equal(staged.runState.combat.enemies.length, 1);
    assert.equal(staged.runState.combat.enemies[0].phase, 2);
    assert.equal(staged.runState.combat.surge, 100);
    assertDeckInvariant(staged.runState.combat, 20);
  }
  if (shot === 'victory') {
    assert.equal(staged.runState.stats.victorious, true);
    assert.equal(staged.runState.ascension, 3);
    assert.ok(computeRunScore(staged.runState) > 700);
  }
}

console.log('ALL V3 SIMULATION & MATH CONSISTENCY TESTS PASSED (76 cards, 24 relics, 8 potions, 22 enemies, 3 heroes, 5 runs + 4 shots).');
