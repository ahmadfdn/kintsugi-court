// Deterministic combat state machine, card resolution, Crack/Shatter, Gild, and enemy turns.

import { getCardSpec } from '../data/cards.js';
import { createEnemyInstance, ENCOUNTER_POOLS, selectNextIntent } from '../data/enemies.js';
import { pickOne, shuffleInPlace } from '../engine/rng.js';

export const SHATTER_THRESHOLD = 5;
export const BASE_SHATTER_BONUS = 10;

export function hasRelic(runState, relicId) {
  return runState.relics.includes(relicId);
}

export function computeAttackDamage(spec, combat, targetEnemy) {
  if (spec.damageFromArmor) {
    const raw = (spec.damage || 0) + combat.playerBlock + combat.playerGild + combat.playerTemper;
    return combat.playerWeak > 0 ? Math.floor(raw * 0.75) : raw;
  }
  const base = spec.damage || 0;
  const crackMult = spec.crackBonusMult || 1;
  const crackBonus = targetEnemy ? targetEnemy.crack * 2 * crackMult : 0;
  const brushBonus =
    hasRelic(combat.runRef, 'golden-brush') && (combat.attacksPlayedInBattle + 1) % 4 === 0 ? 5 : 0;
  const raw = Math.max(0, base + combat.playerTemper + crackBonus + brushBonus);
  return combat.playerWeak > 0 ? Math.floor(raw * 0.75) : raw;
}

export function drawCards(combat, count) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (combat.hand.length >= 9) break;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = shuffleInPlace(combat.rng, [...combat.discardPile]);
      combat.discardPile = [];
    }
    const card = combat.drawPile.pop();
    if (card) {
      combat.hand.push(card);
      drawn.push(card);
    }
  }
  return drawn;
}

export function startCombat(runState, poolKey, roomType, rng) {
  const pool = ENCOUNTER_POOLS[poolKey] || ENCOUNTER_POOLS.early;
  const roster = pickOne(rng, pool);
  const floorScale = roomType === 'boss' ? 1.0 : 1 + Math.max(0, runState.floor - 1) * 0.045;
  let enemyUid = 1;
  const enemies = roster.map((id) => createEnemyInstance(id, `e-${enemyUid++}`, floorScale));

  const drawPile = shuffleInPlace(
    rng,
    runState.deck.map((c) => ({ ...c }))
  );

  const combat = {
    runRef: runState,
    rng,
    roomType,
    isBoss: roomType === 'boss',
    isElite: roomType === 'elite',
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    drawPile,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    playerBlock: 0,
    playerGild: 0,
    playerTemper: 0,
    playerWeak: 0,
    gildPerTurn: 0,
    crackPerTurn: 0,
    blockPerTurn: 0,
    cardsPlayedThisTurn: 0,
    attacksPlayedInBattle: 0,
    selectedTargetIndex: 0,
    enemies,
    outcome: null,
    log: ['Battle joined in the Kiln Courtyard.'],
  };

  if (hasRelic(runState, 'kiln-seal')) {
    combat.playerGild += 4;
    combat.playerBlock += 2;
  }
  if (hasRelic(runState, 'porcelain-mask')) {
    for (const enemy of combat.enemies) enemy.crack += 2;
  }
  if (hasRelic(runState, 'cinnabar-stamp')) {
    combat.playerTemper += 1;
  }
  if (hasRelic(runState, 'cobalt-compass')) {
    combat.energy += 1;
  }

  for (const enemy of combat.enemies) {
    selectNextIntent(enemy, 1);
  }

  const openingDraw = 5 + (hasRelic(runState, 'artisan-loupe') ? 1 : 0);
  drawCards(combat, openingDraw);
  runState.combat = combat;
  return combat;
}

function gainPlayerBlockAndGild(combat, runState, blockGain, gildGain, fxEvents) {
  let totalBlock = blockGain;
  if (gildGain > 0) {
    combat.playerGild += gildGain;
    fxEvents.push({ kind: 'player_status', label: `+${gildGain} GILD`, color: '#e5b84b' });
    if (hasRelic(runState, 'sovereign-shard')) {
      totalBlock += 2;
    }
  }
  if (totalBlock > 0) {
    combat.playerBlock += totalBlock;
    runState.stats.totalBlockGained += totalBlock;
    fxEvents.push({ kind: 'player_block', amount: totalBlock, label: `+${totalBlock} BLOCK` });
  }
}

function applyDamageToEnemy(combat, runState, enemy, enemyIdx, damage, fxEvents) {
  let remaining = Math.max(0, damage);
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, remaining);
    enemy.block -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) {
    enemy.hp = Math.max(0, enemy.hp - remaining);
    runState.stats.totalDamageDealt += remaining;
  }
  fxEvents.push({
    kind: 'enemy_hit',
    enemyIndex: enemyIdx,
    damage: remaining,
    blocked: damage - remaining,
    label: remaining > 0 ? `-${remaining}` : 'BLOCKED',
  });
}

function maybeTriggerShatter(combat, runState, enemy, enemyIdx, threshold, fxEvents) {
  if (enemy.hp <= 0 || enemy.crack < threshold) return false;
  const bonus = BASE_SHATTER_BONUS + (hasRelic(runState, 'cracked-bell') ? 5 : 0);
  enemy.crack = 0;
  runState.stats.shattersTriggered += 1;
  applyDamageToEnemy(combat, runState, enemy, enemyIdx, bonus, fxEvents);
  fxEvents.push({
    kind: 'shatter',
    enemyIndex: enemyIdx,
    damage: bonus,
    label: `SHATTER -${bonus}!`,
  });
  if (hasRelic(runState, 'ember-tongs')) {
    combat.playerBlock += 3;
    runState.stats.totalBlockGained += 3;
    fxEvents.push({ kind: 'player_block', amount: 3, label: '+3 BLOCK' });
  }
  combat.log.unshift(`Shattered ${enemy.name} for ${bonus} golden burst damage!`);
  return true;
}

export function getLivingEnemyIndices(combat) {
  const list = [];
  for (let i = 0; i < combat.enemies.length; i += 1) {
    if (combat.enemies[i].hp > 0) list.push(i);
  }
  return list;
}

export function normalizeTargetIndex(combat) {
  const living = getLivingEnemyIndices(combat);
  if (living.length === 0) return 0;
  if (!living.includes(combat.selectedTargetIndex)) {
    combat.selectedTargetIndex = living[0];
  }
  return combat.selectedTargetIndex;
}

export function canPlayCard(combat, handIndex) {
  if (!combat || combat.outcome) return false;
  const card = combat.hand[handIndex];
  if (!card) return false;
  const spec = getCardSpec(card);
  return combat.energy >= spec.cost && getLivingEnemyIndices(combat).length > 0;
}

export function playCard(combat, runState, handIndex, targetIndex = combat.selectedTargetIndex) {
  if (!canPlayCard(combat, handIndex)) {
    return { played: false, fxEvents: [] };
  }

  const card = combat.hand[handIndex];
  const spec = getCardSpec(card);
  const fxEvents = [];

  combat.hand.splice(handIndex, 1);
  combat.energy -= spec.cost;
  combat.cardsPlayedThisTurn += 1;
  runState.stats.cardsPlayed += 1;

  const living = getLivingEnemyIndices(combat);
  const resolvedTarget = living.includes(targetIndex) ? targetIndex : living[0];
  combat.selectedTargetIndex = resolvedTarget;

  if (spec.block || spec.gild) {
    gainPlayerBlockAndGild(combat, runState, spec.block || 0, spec.gild || 0, fxEvents);
  }

  if (spec.type === 'attack') {
    const targets = spec.target === 'all' ? living : [resolvedTarget];
    const hits = spec.hits || 1;
    let shatteredThisCard = false;

    for (const idx of targets) {
      const enemy = combat.enemies[idx];
      if (!enemy || enemy.hp <= 0) continue;
      for (let h = 0; h < hits; h += 1) {
        if (enemy.hp <= 0) break;
        const dmg = computeAttackDamage(spec, combat, enemy);
        applyDamageToEnemy(combat, runState, enemy, idx, dmg, fxEvents);
      }
      if (spec.crack && enemy.hp > 0) {
        enemy.crack += spec.crack;
        fxEvents.push({
          kind: 'enemy_crack',
          enemyIndex: idx,
          amount: spec.crack,
          label: `+${spec.crack} CRACK`,
        });
      }
      const shatterAt = spec.triggerShatterAt || SHATTER_THRESHOLD;
      if (maybeTriggerShatter(combat, runState, enemy, idx, shatterAt, fxEvents)) {
        shatteredThisCard = true;
      }
    }

    combat.attacksPlayedInBattle += 1;
    if (shatteredThisCard) {
      if (spec.drawOnShatter) drawCards(combat, spec.drawOnShatter);
      if (spec.energyOnShatter) combat.energy += spec.energyOnShatter;
    }
  } else if (spec.target === 'single' || spec.target === 'all') {
    const targets = spec.target === 'all' ? living : [resolvedTarget];
    for (const idx of targets) {
      const enemy = combat.enemies[idx];
      if (!enemy || enemy.hp <= 0) continue;
      if (spec.crack) {
        enemy.crack += spec.crack;
        fxEvents.push({
          kind: 'enemy_crack',
          enemyIndex: idx,
          amount: spec.crack,
          label: `+${spec.crack} CRACK`,
        });
      }
      if (spec.weak) {
        enemy.temper = Math.max(-4, enemy.temper - spec.weak);
        fxEvents.push({
          kind: 'enemy_status',
          enemyIndex: idx,
          label: `WEAK -${spec.weak}`,
        });
      }
    }
  }

  if (spec.energy) {
    combat.energy += spec.energy;
    fxEvents.push({ kind: 'player_status', label: `+${spec.energy} ENERGY`, color: '#31579a' });
  }
  if (spec.flowEnergyThreshold && combat.cardsPlayedThisTurn >= spec.flowEnergyThreshold) {
    combat.energy += 1;
    fxEvents.push({ kind: 'player_status', label: 'FLOW +1 ENERGY', color: '#e5b84b' });
  }
  if (spec.draw) {
    drawCards(combat, spec.draw);
  }
  if (spec.heal) {
    const healed = Math.min(runState.maxHp - runState.hp, spec.heal);
    runState.hp += healed;
    if (healed > 0) {
      fxEvents.push({ kind: 'player_heal', amount: healed, label: `+${healed} HP` });
    }
  }
  if (spec.temperGain) {
    combat.playerTemper += spec.temperGain;
    fxEvents.push({ kind: 'player_status', label: `+${spec.temperGain} TEMPER`, color: '#c8422b' });
  }
  if (spec.gildPerTurn) combat.gildPerTurn += spec.gildPerTurn;
  if (spec.crackPerTurn) combat.crackPerTurn += spec.crackPerTurn;
  if (spec.blockPerTurn) combat.blockPerTurn += spec.blockPerTurn;

  if (spec.type === 'power' || spec.exhaust) {
    combat.exhaustPile.push(card);
  } else {
    combat.discardPile.push(card);
  }

  combat.log.unshift(`Played ${spec.displayName}.`);
  checkCombatVictory(combat, runState);
  normalizeTargetIndex(combat);

  return { played: true, spec, fxEvents };
}

export function checkCombatVictory(combat, runState) {
  const alive = getLivingEnemyIndices(combat);
  if (alive.length > 0) return false;
  if (combat.outcome === 'victory') return true;

  combat.outcome = 'victory';
  runState.stats.enemiesDefeated += combat.enemies.length;
  if (combat.isElite) runState.stats.elitesSlain += 1;
  if (combat.isBoss) {
    runState.stats.bossesSlain += 1;
    runState.stats.victorious = true;
  }
  if (hasRelic(runState, 'jade-teacup')) {
    runState.hp = Math.min(runState.maxHp, runState.hp + 4);
  }
  return true;
}

export function endPlayerTurn(combat, runState) {
  if (!combat || combat.outcome) return [];
  const fxEvents = [];
  runState.stats.turnsTaken += 1;

  while (combat.hand.length > 0) {
    combat.discardPile.push(combat.hand.pop());
  }

  for (let i = 0; i < combat.enemies.length; i += 1) {
    const enemy = combat.enemies[i];
    if (enemy.hp <= 0) continue;
    enemy.block = 0;

    const intent = enemy.intent;
    if (!intent) continue;

    if (intent.block) {
      if (intent.kind === 'defend_ally') {
        for (const ally of combat.enemies) {
          if (ally.hp > 0) ally.block += intent.block;
        }
      } else {
        enemy.block += intent.block;
      }
      fxEvents.push({ kind: 'enemy_block', enemyIndex: i, label: `+${intent.block} GUARD` });
    }

    if (intent.temper) {
      enemy.temper += intent.temper;
      fxEvents.push({ kind: 'enemy_status', enemyIndex: i, label: `+${intent.temper} TEMPER` });
    }

    if (intent.effectiveDamage > 0) {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h += 1) {
        if (runState.hp <= 0) break;
        let incoming = intent.effectiveDamage;
        if (combat.playerBlock > 0) {
          const absorbed = Math.min(combat.playerBlock, incoming);
          combat.playerBlock -= absorbed;
          incoming -= absorbed;
        }
        if (incoming > 0) {
          runState.hp = Math.max(0, runState.hp - incoming);
          fxEvents.push({ kind: 'player_hit', damage: incoming, label: `-${incoming} HP` });
        } else {
          fxEvents.push({ kind: 'player_blocked', label: 'GUARDED' });
        }
        if (combat.playerGild > 0 && enemy.hp > 0) {
          const thorns = Math.min(combat.playerGild, 6);
          applyDamageToEnemy(combat, runState, enemy, i, thorns, fxEvents);
          fxEvents.push({
            kind: 'enemy_hit',
            enemyIndex: i,
            damage: thorns,
            label: `GILD -${thorns}`,
          });
        }
      }
    }

    if (intent.weak && runState.hp > 0) {
      combat.playerWeak += intent.weak;
      fxEvents.push({ kind: 'player_status', label: `WEAK +${intent.weak}`, color: '#c8422b' });
    }

    if (runState.hp <= 0) break;
  }

  checkCombatVictory(combat, runState);
  if (runState.hp <= 0) {
    combat.outcome = 'defeat';
    return fxEvents;
  }
  if (combat.outcome === 'victory') {
    return fxEvents;
  }

  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  combat.cardsPlayedThisTurn = 0;
  combat.playerBlock = combat.blockPerTurn;
  combat.playerGild = Math.floor(combat.playerGild / 2) + combat.gildPerTurn;
  if (combat.playerWeak > 0) combat.playerWeak -= 1;

  if (combat.crackPerTurn > 0) {
    for (let i = 0; i < combat.enemies.length; i += 1) {
      if (combat.enemies[i].hp > 0) {
        combat.enemies[i].crack += combat.crackPerTurn;
      }
    }
  }

  for (const enemy of combat.enemies) {
    if (enemy.hp > 0) {
      selectNextIntent(enemy, combat.turn);
    }
  }

  drawCards(combat, 5);
  normalizeTargetIndex(combat);
  return fxEvents;
}
