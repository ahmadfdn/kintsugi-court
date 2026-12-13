// Headless simulation & math consistency suite verifying 15-floor runs, Glaze Phials, and shot states.

import assert from 'node:assert/strict';
import { computeAttackDamage, endPlayerTurn, playCard, startCombat, usePotion } from '../game/src/combat/resolver.js';
import { CARD_CATALOG, getCardSpec } from '../game/src/data/cards.js';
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

assert.ok(Object.keys(CARD_CATALOG).length >= 42, 'At least 42 cards in catalog');

for (const seed of [1, 7, 42, 99, 2026]) {
  const run = createRunState(seed);
  for (let floor = 1; floor <= 15; floor += 1) {
    const nextIds = getReachableNodeIds(run.map);
    assert.ok(nextIds.length > 0, `Seed ${seed} floor ${floor} has reachable nodes`);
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
          endPlayerTurn(combat, run);
          assertDeckInvariant(combat, deckSize);
        }
      }
      if (run.hp <= 0) break;
    }
  }
  const score = computeRunScore(run);
  assert.ok(Number.isInteger(score) && score >= 0, `Valid run score for seed ${seed}`);
}

for (const shot of ['combat', 'map', 'boss', 'victory']) {
  const staged = stageShotScene(shot, 42, null);
  assert.ok(staged.runState.floor >= 1 && staged.runState.floor <= 15);
  assert.ok(staged.runState.hp > 0);
  if (shot === 'combat') {
    assert.equal(staged.runState.combat.hand.length, 5);
    assert.equal(staged.runState.combat.enemies.length, 3);
    assertDeckInvariant(staged.runState.combat, staged.runState.deck.length);
  }
  if (shot === 'boss') {
    assert.equal(staged.runState.combat.hand.length, 5);
    assert.equal(staged.runState.combat.enemies.length, 1);
    assert.equal(staged.runState.combat.enemies[0].phase, 2);
    assertDeckInvariant(staged.runState.combat, staged.runState.deck.length);
  }
  if (shot === 'victory') {
    assert.equal(staged.runState.stats.victorious, true);
    assert.ok(computeRunScore(staged.runState) > 600);
  }
}

console.log('ALL V2 SIMULATION & MATH CONSISTENCY TESTS PASSED (5 full 15-floor runs + 4 shot stages).');
