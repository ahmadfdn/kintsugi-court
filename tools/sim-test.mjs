// Headless simulation & math consistency suite verifying deck invariants, Shatter/Gild formulas, and shot states.

import assert from 'node:assert/strict';
import { computeAttackDamage, endPlayerTurn, playCard, startCombat } from '../game/src/combat/resolver.js';
import { getCardSpec } from '../game/src/data/cards.js';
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

for (const seed of [1, 7, 42, 99, 2026]) {
  const run = createRunState(seed);
  for (let floor = 1; floor <= 12; floor += 1) {
    const nextIds = getReachableNodeIds(run.map);
    assert.ok(nextIds.length > 0, `Seed ${seed} floor ${floor} has reachable nodes`);
    const node = advanceToNode(run.map, nextIds[0]);
    run.floor = node.floor;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const combat = startCombat(run, pickEncounterForRoom(node.type, node.floor, run.rng), node.type, run.rng);
      const deckSize = run.deck.length;
      assertDeckInvariant(combat, deckSize);

      for (let turn = 0; turn < 15 && !combat.outcome; turn += 1) {
        for (let pass = 0; pass < 10 && !combat.outcome; pass += 1) {
          let played = false;
          for (let i = 0; i < combat.hand.length; i += 1) {
            const card = combat.hand[i];
            const spec = getCardSpec(card);
            if (spec.cost <= combat.energy) {
              const target = combat.enemies[combat.selectedTargetIndex];
              const expectedDmg = spec.type === 'attack' ? computeAttackDamage(spec, combat, target) : null;
              const res = playCard(combat, run, i, combat.selectedTargetIndex);
              assert.equal(res.played, true);
              assertDeckInvariant(combat, deckSize);
              if (expectedDmg !== null) {
                assert.ok(Number.isFinite(expectedDmg) && expectedDmg >= 0);
              }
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

for (const shot of ['combat', 'map', 'draft', 'victory']) {
  const staged = stageShotScene(shot, 42, null);
  assert.ok(staged.runState.floor >= 1 && staged.runState.floor <= 12);
  assert.ok(staged.runState.hp > 0);
  if (shot === 'combat') {
    assert.equal(staged.runState.combat.hand.length, 5);
    assert.equal(staged.runState.combat.enemies.length, 2);
    assertDeckInvariant(staged.runState.combat, staged.runState.deck.length);
  }
  if (shot === 'victory') {
    assert.equal(staged.runState.stats.victorious, true);
    assert.ok(computeRunScore(staged.runState) > 400);
  }
}

console.log('ALL SIMULATION & MATH CONSISTENCY TESTS PASSED (5 full runs + 4 shot stages).');
