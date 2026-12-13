// Deterministic combat state machine, Incoming Forecast, Kiln Surge, potions, and turn resolution.

import { getCardSpec } from '../data/cards.js';
import { createEnemyInstance, ENCOUNTER_POOLS, selectNextIntent } from '../data/enemies.js';
import { getRandomPotionId, POTION_CATALOG } from '../data/potions.js';
import { pickOne, shuffleInPlace } from '../engine/rng.js';
import { addPotion } from '../engine/state.js';

export const SHATTER_THRESHOLD = 5;
export const BASE_SHATTER_BONUS = 10;

export function hasRelic(runState, relicId) {
  return runState.relics.includes(relicId);
}

export function computeIncomingForecast(combat) {
  if (!combat) return { totalIncoming: 0, blocked: 0, netHpLoss: 0 };
  let totalIncoming = 0;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || !enemy.intent || !enemy.intent.effectiveDamage) continue;
    totalIncoming += enemy.intent.effectiveDamage * (enemy.intent.hits || 1);
  }
  const blocked = Math.min(totalIncoming, combat.playerBlock);
  const netHpLoss = Math.max(0, totalIncoming - blocked);
  return { totalIncoming, blocked, netHpLoss };
}

export function computeAttackDamage(spec, combat, targetEnemy) {
  if (spec.damageFromArmor) {
    const raw = (spec.damage || 0) + combat.playerBlock + combat.playerGild + combat.playerTemper;
    return combat.playerWeak > 0 ? Math.floor(raw * 0.75) : raw;
  }
  const base = spec.damage || 0;
  const crackMult = spec.crackBonusMult || 1;
  const crackBonus = targetEnemy ? targetEnemy.crack * 2 * crackMult : 0;
  const gildBonus = spec.addGildToDamage ? combat.playerGild : 0;
  const thresholdBonus = spec.bonusIfCrack && targetEnemy && targetEnemy.crack >= 3 ? spec.bonusIfCrack : 0;
  const brushBonus = hasRelic(combat.runRef, 'golden-brush') && (combat.attacksPlayedInBattle + 1) % 4 === 0 ? 5 : 0;
  const beadBonus = hasRelic(combat.runRef, 'cinnabar-bead') && combat.attacksThisTurn === 0 ? 2 : 0;
  const raw = Math.max(0, base + combat.playerTemper + combat.tempTemper + crackBonus + gildBonus + thresholdBonus + brushBonus + beadBonus);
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
    if (card) { combat.hand.push(card); drawn.push(card); }
  }
  return drawn;
}

export function startCombat(runState, poolKey, roomType, rng) {
  const pool = ENCOUNTER_POOLS[poolKey] || ENCOUNTER_POOLS.act1;
  const roster = pickOne(rng, pool);
  const ascScale = 1 + (runState.ascension || 0) * 0.06;
  const floorScale = (roomType === 'boss' ? 1.0 : 1 + Math.max(0, runState.floor - 1) * 0.035) * ascScale;
  let enemyUid = 1;
  const enemies = roster.map((id) => createEnemyInstance(id, `e-${enemyUid++}`, floorScale));
  const drawPile = shuffleInPlace(rng, runState.deck.map((c) => ({ ...c })));

  const combat = {
    runRef: runState, rng, roomType,
    isBoss: roomType === 'boss', isElite: roomType === 'elite',
    isFinalBoss: roomType === 'boss' && runState.floor >= runState.totalFloors,
    turn: 1, energy: 3, maxEnergy: 3, surge: 0,
    drawPile, hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, playerGild: 0, playerTemper: 0, tempTemper: 0, playerWeak: 0,
    gildPerTurn: 0, crackPerTurn: 0, blockPerTurn: 0, drawPerTurn: 0, shatterBonusPower: 0,
    cardsPlayedThisTurn: 0, attacksThisTurn: 0, skillsThisTurn: 0, crackAppliedThisTurn: false,
    cardsPlayedInBattle: 0, attacksPlayedInBattle: 0, skillsPlayedInBattle: 0,
    tasselUsedThisTurn: false, weaverDrawUsedThisTurn: false,
    selectedTargetIndex: 0, enemies, outcome: null,
    log: ['Battle joined in the Kiln Courtyard.'],
  };

  if (hasRelic(runState, 'kiln-seal')) { combat.playerGild += 4; combat.playerBlock += 2; }
  if (hasRelic(runState, 'porcelain-mask')) for (const e of combat.enemies) e.crack += 2;
  if (hasRelic(runState, 'cinnabar-stamp')) combat.playerTemper += 1;
  if (hasRelic(runState, 'cobalt-compass')) combat.energy += 1;
  if (hasRelic(runState, 'kiln-bellows')) combat.surge = Math.min(100, combat.surge + 20);
  if (hasRelic(runState, 'porcelain-hourglass')) addPotion(runState, getRandomPotionId(rng));

  for (const enemy of combat.enemies) selectNextIntent(enemy, 1, runState.ascension || 0);
  drawCards(combat, 5 + (hasRelic(runState, 'artisan-loupe') ? 1 : 0));
  runState.combat = combat;
  return combat;
}

function gainPlayerBlockAndGild(combat, runState, blockGain, gildGain, fxEvents) {
  let totalBlock = blockGain;
  if (gildGain > 0) {
    combat.playerGild += gildGain;
    fxEvents.push({ kind: 'player_status', label: `+${gildGain} GILD`, color: '#ffe07d' });
    if (hasRelic(runState, 'sovereign-shard')) totalBlock += 2;
  }
  if (totalBlock > 0) {
    combat.playerBlock += totalBlock;
    runState.stats.totalBlockGained += totalBlock;
    fxEvents.push({ kind: 'player_block', amount: totalBlock, label: `+${totalBlock} BLOCK` });
  }
}

function applyDamageToEnemy(combat, runState, enemy, enemyIdx, damage, fxEvents, ignoreBlock = false) {
  let remaining = Math.max(0, damage);
  if (enemy.block > 0 && !ignoreBlock) {
    const absorbed = Math.min(enemy.block, remaining);
    enemy.block -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) {
    enemy.hp = Math.max(0, enemy.hp - remaining);
    runState.stats.totalDamageDealt += remaining;
  }
  fxEvents.push({
    kind: 'enemy_hit', enemyIndex: enemyIdx, damage: remaining, blocked: damage - remaining,
    label: remaining > 0 ? `-${remaining}` : 'BLOCKED',
  });
}

function applyCrack(combat, runState, enemy, idx, amount, fxEvents) {
  if (!amount || enemy.hp <= 0) return;
  let total = amount;
  if (hasRelic(runState, 'cobalt-mirror') && !combat.crackAppliedThisTurn) {
    total += 1;
    combat.crackAppliedThisTurn = true;
  }
  enemy.crack += total;
  fxEvents.push({ kind: 'enemy_crack', enemyIndex: idx, amount: total, label: `+${total} CRACK` });
}

function maybeTriggerShatter(combat, runState, enemy, enemyIdx, threshold, fxEvents) {
  if (enemy.hp <= 0 || enemy.crack < threshold) return false;
  const heroBonus = runState.heroId === 'breaker' ? 3 : 0;
  const bonus = BASE_SHATTER_BONUS + heroBonus + (hasRelic(runState, 'cracked-bell') ? 5 : 0);
  enemy.crack = 0;
  runState.stats.shattersTriggered += 1;
  combat.surge = Math.min(100, combat.surge + 25);
  applyDamageToEnemy(combat, runState, enemy, enemyIdx, bonus, fxEvents);
  fxEvents.push({ kind: 'shatter', enemyIndex: enemyIdx, damage: bonus, label: `SHATTER -${bonus}!` });
  if (hasRelic(runState, 'ember-tongs')) {
    combat.playerBlock += 3;
    runState.stats.totalBlockGained += 3;
    fxEvents.push({ kind: 'player_block', amount: 3, label: '+3 BLOCK' });
  }
  if (hasRelic(runState, 'crack-chisel') && enemy.hp > 0) enemy.temper = Math.max(-4, enemy.temper - 1);
  if (combat.shatterBonusPower > 0) {
    combat.energy += combat.shatterBonusPower;
    combat.playerGild += 3 * combat.shatterBonusPower;
  }
  combat.log.unshift(`Shattered ${enemy.name} for ${bonus} burst damage!`);
  return true;
}

export function getLivingEnemyIndices(combat) {
  const list = [];
  for (let i = 0; i < combat.enemies.length; i += 1) if (combat.enemies[i].hp > 0) list.push(i);
  return list;
}

export function normalizeTargetIndex(combat) {
  const living = getLivingEnemyIndices(combat);
  if (living.length === 0) return 0;
  if (!living.includes(combat.selectedTargetIndex)) combat.selectedTargetIndex = living[0];
  return combat.selectedTargetIndex;
}

export function canPlayCard(combat, handIndex) {
  if (!combat || combat.outcome) return false;
  const card = combat.hand[handIndex];
  if (!card) return false;
  return combat.energy >= getCardSpec(card).cost && getLivingEnemyIndices(combat).length > 0;
}

export function triggerKilnSurge(combat, runState) {
  if (!combat || combat.outcome || combat.surge < 100) return { triggered: false, fxEvents: [] };
  combat.surge = 0;
  combat.energy += 1;
  runState.stats.surgesTriggered = (runState.stats.surgesTriggered || 0) + 1;
  const fxEvents = [{ kind: 'player_status', label: 'KILN SURGE! +1 E', color: '#ffe285' }];
  gainPlayerBlockAndGild(combat, runState, 6, 0, fxEvents);
  for (const idx of getLivingEnemyIndices(combat)) {
    applyCrack(combat, runState, combat.enemies[idx], idx, 2, fxEvents);
    if (hasRelic(runState, 'sovereign-bell')) {
      applyDamageToEnemy(combat, runState, combat.enemies[idx], idx, 8, fxEvents);
    }
    maybeTriggerShatter(combat, runState, combat.enemies[idx], idx, SHATTER_THRESHOLD, fxEvents);
  }
  checkCombatVictory(combat, runState);
  normalizeTargetIndex(combat);
  return { triggered: true, fxEvents };
}

export function usePotion(combat, runState, slotIndex) {
  if (!combat || combat.outcome) return { used: false, fxEvents: [] };
  const potionId = runState.potions[slotIndex];
  const def = potionId ? POTION_CATALOG[potionId] : null;
  if (!def) return { used: false, fxEvents: [] };

  runState.potions[slotIndex] = null;
  runState.stats.potionsUsed += 1;
  const fxEvents = [];

  if (def.heal) {
    const healed = Math.min(runState.maxHp - runState.hp, def.heal);
    runState.hp += healed;
    fxEvents.push({ kind: 'player_heal', amount: healed, label: `+${healed} HP` });
  }
  if (def.block || def.gild) gainPlayerBlockAndGild(combat, runState, def.block || 0, def.gild || 0, fxEvents);
  if (def.temper) combat.playerTemper += def.temper;
  if (def.surge) combat.surge = Math.min(100, combat.surge + def.surge);
  if (def.energy) { combat.energy += def.energy; fxEvents.push({ kind: 'player_status', label: `+${def.energy} E`, color: '#7de0ff' }); }
  if (def.draw) drawCards(combat, def.draw);
  if (def.crackAll) for (const idx of getLivingEnemyIndices(combat)) applyCrack(combat, runState, combat.enemies[idx], idx, def.crackAll, fxEvents);
  if (def.shatterAt) for (const idx of getLivingEnemyIndices(combat)) maybeTriggerShatter(combat, runState, combat.enemies[idx], idx, def.shatterAt, fxEvents);

  if (hasRelic(runState, 'gold-mortar')) {
    combat.surge = Math.min(100, combat.surge + 10);
    gainPlayerBlockAndGild(combat, runState, 0, 3, fxEvents);
  }
  checkCombatVictory(combat, runState);
  normalizeTargetIndex(combat);
  return { used: true, potion: def, fxEvents };
}

export function playCard(combat, runState, handIndex, targetIndex = combat.selectedTargetIndex) {
  if (!canPlayCard(combat, handIndex)) return { played: false, fxEvents: [] };

  const card = combat.hand[handIndex];
  const spec = getCardSpec(card);
  const fxEvents = [];

  combat.hand.splice(handIndex, 1);
  combat.energy -= spec.cost;
  combat.cardsPlayedThisTurn += 1;
  combat.cardsPlayedInBattle += 1;
  combat.surge = Math.min(100, combat.surge + 15 + (spec.surge || 0));
  runState.stats.cardsPlayed += 1;

  if (hasRelic(runState, 'vermilion-tassel') && combat.cardsPlayedThisTurn >= 4 && !combat.tasselUsedThisTurn) {
    combat.tasselUsedThisTurn = true;
    combat.energy += 1;
    fxEvents.push({ kind: 'player_status', label: 'TASSEL +1 E', color: '#ffe07d' });
  }
  if (hasRelic(runState, 'imperial-fan') && combat.cardsPlayedInBattle % 5 === 0) drawCards(combat, 1);
  if (runState.heroId === 'weaver' && combat.cardsPlayedThisTurn >= 3 && !combat.weaverDrawUsedThisTurn) {
    combat.weaverDrawUsedThisTurn = true;
    drawCards(combat, 1);
  }

  const living = getLivingEnemyIndices(combat);
  const resolvedTarget = living.includes(targetIndex) ? targetIndex : living[0];
  combat.selectedTargetIndex = resolvedTarget;

  if (spec.type === 'skill') {
    combat.skillsThisTurn += 1;
    combat.skillsPlayedInBattle += 1;
    if (runState.heroId === 'mender' && combat.skillsThisTurn === 1) {
      gainPlayerBlockAndGild(combat, runState, 0, 1, fxEvents);
    }
    if (hasRelic(runState, 'jade-seal') && combat.skillsPlayedInBattle % 3 === 0) {
      gainPlayerBlockAndGild(combat, runState, 2, 0, fxEvents);
    }
  }

  if (spec.block || spec.gild) gainPlayerBlockAndGild(combat, runState, spec.block || 0, spec.gild || 0, fxEvents);
  if (spec.temperTemp) combat.tempTemper += spec.temperTemp;
  if (spec.energyIfAttack) {
    const enemy = combat.enemies[resolvedTarget];
    if (enemy?.intent && String(enemy.intent.kind).includes('attack')) {
      combat.energy += spec.energyIfAttack;
      fxEvents.push({ kind: 'player_status', label: 'PARRY +1 E', color: '#ffe07d' });
    }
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
        applyDamageToEnemy(combat, runState, enemy, idx, dmg, fxEvents, Boolean(spec.ignoreBlock));
      }
      if (spec.crack) applyCrack(combat, runState, enemy, idx, spec.crack, fxEvents);
      if (spec.weak && enemy.hp > 0) enemy.temper = Math.max(-4, enemy.temper - spec.weak);
      if (maybeTriggerShatter(combat, runState, enemy, idx, spec.triggerShatterAt || SHATTER_THRESHOLD, fxEvents)) {
        shatteredThisCard = true;
      }
    }
    combat.attacksThisTurn += 1;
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
      if (spec.doubleCrack && enemy.crack > 0) {
        enemy.crack *= 2;
        fxEvents.push({ kind: 'enemy_crack', enemyIndex: idx, amount: enemy.crack, label: 'CRACK x2' });
        maybeTriggerShatter(combat, runState, enemy, idx, SHATTER_THRESHOLD, fxEvents);
      }
      if (spec.crack) applyCrack(combat, runState, enemy, idx, spec.crack, fxEvents);
      if (spec.weak) enemy.temper = Math.max(-4, enemy.temper - spec.weak);
    }
  }

  if (spec.energy) { combat.energy += spec.energy; fxEvents.push({ kind: 'player_status', label: `+${spec.energy} E`, color: '#7de0ff' }); }
  if (spec.flowEnergyThreshold && combat.cardsPlayedThisTurn >= spec.flowEnergyThreshold) combat.energy += 1;
  if (spec.draw) drawCards(combat, spec.draw);
  if (spec.flowBonusDraw && combat.cardsPlayedThisTurn >= 3) drawCards(combat, spec.flowBonusDraw);
  if (spec.heal) {
    const healed = Math.min(runState.maxHp - runState.hp, spec.heal);
    runState.hp += healed;
    if (healed > 0) fxEvents.push({ kind: 'player_heal', amount: healed, label: `+${healed} HP` });
  }
  if (spec.temperGain) { combat.playerTemper += spec.temperGain; fxEvents.push({ kind: 'player_status', label: `+${spec.temperGain} TEMPER`, color: '#ff8a73' }); }
  if (spec.gildPerTurn) combat.gildPerTurn += spec.gildPerTurn;
  if (spec.crackPerTurn) combat.crackPerTurn += spec.crackPerTurn;
  if (spec.blockPerTurn) combat.blockPerTurn += spec.blockPerTurn;
  if (spec.drawPerTurn) combat.drawPerTurn += spec.drawPerTurn;
  if (spec.shatterBonus) combat.shatterBonusPower += 1;

  if (spec.type === 'power' || spec.exhaust) {
    combat.exhaustPile.push(card);
    if (spec.exhaust && hasRelic(runState, 'ash-urn')) gainPlayerBlockAndGild(combat, runState, 3, 0, fxEvents);
  } else {
    combat.discardPile.push(card);
  }

  combat.log.unshift(`Played ${spec.displayName}.`);
  checkCombatVictory(combat, runState);
  normalizeTargetIndex(combat);
  return { played: true, spec, fxEvents };
}

export function checkCombatVictory(combat, runState) {
  if (getLivingEnemyIndices(combat).length > 0) return false;
  if (combat.outcome === 'victory') return true;
  combat.outcome = 'victory';
  runState.stats.enemiesDefeated += combat.enemies.length;
  if (combat.isElite) runState.stats.elitesSlain += 1;
  if (combat.isBoss) runState.stats.bossesSlain += 1;
  if (combat.isFinalBoss) runState.stats.victorious = true;
  if (hasRelic(runState, 'jade-teacup')) runState.hp = Math.min(runState.maxHp, runState.hp + 4);
  return true;
}

export function endPlayerTurn(combat, runState) {
  if (!combat || combat.outcome) return [];
  const fxEvents = [];
  runState.stats.turnsTaken += 1;

  while (combat.hand.length > 0) combat.discardPile.push(combat.hand.pop());

  for (let i = 0; i < combat.enemies.length; i += 1) {
    const enemy = combat.enemies[i];
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    const intent = enemy.intent;
    if (!intent) continue;

    if (intent.block) {
      if (intent.kind === 'defend_ally') for (const ally of combat.enemies) { if (ally.hp > 0) ally.block += intent.block; }
      else enemy.block += intent.block;
      fxEvents.push({ kind: 'enemy_block', enemyIndex: i, label: `+${intent.block} GUARD` });
    }
    if (intent.temper) { enemy.temper += intent.temper; fxEvents.push({ kind: 'enemy_status', enemyIndex: i, label: `+${intent.temper} TEMPER` }); }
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
        if (incoming > 0) { runState.hp = Math.max(0, runState.hp - incoming); fxEvents.push({ kind: 'player_hit', damage: incoming, label: `-${incoming} HP` }); }
        if (combat.playerGild > 0 && enemy.hp > 0) {
          const thorns = Math.min(combat.playerGild, 6);
          applyDamageToEnemy(combat, runState, enemy, i, thorns, fxEvents);
          fxEvents.push({ kind: 'enemy_hit', enemyIndex: i, damage: thorns, label: `GILD -${thorns}` });
        }
      }
    }
    if (intent.weak && runState.hp > 0) { combat.playerWeak += intent.weak; fxEvents.push({ kind: 'player_status', label: `WEAK +${intent.weak}`, color: '#ff8a73' }); }
    if (runState.hp <= 0) break;
  }

  checkCombatVictory(combat, runState);
  if (runState.hp <= 0) { combat.outcome = 'defeat'; return fxEvents; }
  if (combat.outcome === 'victory') return fxEvents;

  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  combat.cardsPlayedThisTurn = 0;
  combat.attacksThisTurn = 0;
  combat.skillsThisTurn = 0;
  combat.tempTemper = 0;
  combat.crackAppliedThisTurn = false;
  combat.tasselUsedThisTurn = false;
  combat.weaverDrawUsedThisTurn = false;
  combat.playerBlock = combat.blockPerTurn + (hasRelic(runState, 'lacquer-comb') && combat.turn === 2 ? 3 : 0);
  combat.playerGild = Math.floor(combat.playerGild / 2) + combat.gildPerTurn;
  if (combat.playerWeak > 0) combat.playerWeak -= 1;

  if (combat.crackPerTurn > 0) for (const e of combat.enemies) if (e.hp > 0) e.crack += combat.crackPerTurn;
  for (const e of combat.enemies) if (e.hp > 0) selectNextIntent(e, combat.turn, runState.ascension || 0);

  drawCards(combat, 5 + combat.drawPerTurn);
  normalizeTargetIndex(combat);
  return fxEvents;
}
