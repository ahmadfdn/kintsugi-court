// Deterministic combat engine: Positional Gold-Seam Slots, Shatter Intent-Break, Artisan Seals, Incoming Forecast & Surge.

import { getCardSpec } from '../data/cards.js';
import { createEnemyInstance, ENCOUNTER_POOLS, selectNextIntent } from '../data/enemies.js';
import { getRandomPotionId, POTION_CATALOG } from '../data/potions.js';
import { pickOne, shuffleInPlace } from '../engine/rng.js';
import { addPotion } from '../engine/state.js';

export const SHATTER_THRESHOLD = 5;
export const BASE_SHATTER_BONUS = 10;
export const hasRelic = (run, id) => run.relics.includes(id);

export function getSlotBonus(cb, handIndex) {
  const idx = Math.min(4, Math.max(0, handIndex)), state = cb?.slots?.[idx] || 'raw', isGilded = state === 'gilded';
  let chainLen = 0;
  if (isGilded && cb?.slots) {
    chainLen = 1;
    for (let l = idx - 1; l >= 0 && cb.slots[l] === 'gilded'; l -= 1) chainLen += 1;
    for (let r = idx + 1; r < cb.slots.length && cb.slots[r] === 'gilded'; r += 1) chainLen += 1;
  }
  const inChain = chainLen >= 2;
  return {
    state, isGilded, chainLen, inChain,
    dmgBonus: isGilded ? 4 + (inChain ? 2 : 0) : 0, blockBonus: isGilded ? 3 + (inChain ? 2 : 0) : 0,
    gildBonus: isGilded ? 2 : 0, crackBonus: isGilded ? 1 : 0, costDiscount: isGilded ? 1 : 0, surgeBonus: inChain ? 15 : 0,
  };
}

export function getMaxSeamChain(cb) {
  if (!cb?.slots) return 0;
  let best = 0, cur = 0;
  for (const s of cb.slots) { cur = s === 'gilded' ? cur + 1 : 0; if (cur > best) best = cur; }
  return best;
}

export function computeCardCost(spec, cb, handIndex = -1) {
  return spec.type === 'power' && handIndex >= 0 && getSlotBonus(cb, handIndex).isGilded ? Math.max(0, spec.cost - 1) : spec.cost;
}

export function computeIncomingForecast(cb) {
  if (!cb) return { totalIncoming: 0, blocked: 0, netHpLoss: 0 };
  let totalIncoming = 0;
  for (const e of cb.enemies) if (e.hp > 0 && e.intent?.effectiveDamage) totalIncoming += e.intent.effectiveDamage * (e.intent.hits || 1);
  const blocked = Math.min(totalIncoming, cb.playerBlock);
  return { totalIncoming, blocked, netHpLoss: Math.max(0, totalIncoming - blocked) };
}

export function computeAttackDamage(spec, cb, target, handIndex = -1) {
  const slotDmg = handIndex >= 0 ? getSlotBonus(cb, handIndex).dmgBonus : 0, sealDmg = spec.seal === 'sun' ? 3 : 0;
  if (spec.damageFromArmor) {
    const raw = (spec.damage || 0) + cb.playerBlock + cb.playerGild + cb.playerTemper + slotDmg + sealDmg;
    return cb.playerWeak > 0 ? Math.floor(raw * 0.75) : raw;
  }
  const base = spec.damage || 0, crackB = target ? target.crack * 2 * (spec.crackBonusMult || 1) : 0;
  const gildB = spec.addGildToDamage ? cb.playerGild : 0, threshB = spec.bonusIfCrack && target?.crack >= 3 ? spec.bonusIfCrack : 0;
  const brushB = hasRelic(cb.runRef, 'golden-brush') && (cb.attacksPlayedInBattle + 1) % 4 === 0 ? 5 : 0;
  const beadB = hasRelic(cb.runRef, 'cinnabar-bead') && cb.attacksThisTurn === 0 ? 2 : 0;
  const raw = Math.max(0, base + cb.playerTemper + cb.tempTemper + crackB + gildB + threshB + brushB + beadB + slotDmg + sealDmg);
  return cb.playerWeak > 0 ? Math.floor(raw * 0.75) : raw;
}

export function drawCards(cb, count) {
  const drawn = [];
  for (let i = 0; i < count && cb.hand.length < 9; i += 1) {
    if (!cb.drawPile.length) {
      if (!cb.discardPile.length) break;
      cb.drawPile = shuffleInPlace(cb.rng, [...cb.discardPile]); cb.discardPile = [];
    }
    const card = cb.drawPile.pop();
    if (card) { cb.hand.push(card); drawn.push(card); }
  }
  return drawn;
}

export function startCombat(run, poolKey, roomType, rng) {
  const roster = pickOne(rng, ENCOUNTER_POOLS[poolKey] || ENCOUNTER_POOLS.act1);
  const scale = (roomType === 'boss' ? 1.0 : 1 + Math.max(0, run.floor - 1) * 0.035) * (1 + (run.ascension || 0) * 0.06);
  let uid = 1;
  const enemies = roster.map((id) => createEnemyInstance(id, `e-${uid++}`, scale));
  const cb = {
    runRef: run, rng, roomType, isBoss: roomType === 'boss', isElite: roomType === 'elite',
    isFinalBoss: roomType === 'boss' && run.floor >= run.totalFloors,
    turn: 1, energy: 3, maxEnergy: 3, surge: 0, slots: ['raw', 'raw', 'raw', 'raw', 'raw'],
    drawPile: shuffleInPlace(rng, run.deck.map((c) => ({ ...c }))), hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, playerGild: 0, playerTemper: 0, tempTemper: 0, playerWeak: 0,
    gildPerTurn: 0, crackPerTurn: 0, blockPerTurn: 0, drawPerTurn: 0, shatterBonusPower: 0,
    cardsPlayedThisTurn: 0, attacksThisTurn: 0, skillsThisTurn: 0, crackAppliedThisTurn: false,
    cardsPlayedInBattle: 0, attacksPlayedInBattle: 0, skillsPlayedInBattle: 0,
    tasselUsedThisTurn: false, weaverDrawUsedThisTurn: false, selectedTargetIndex: 0, enemies, outcome: null,
    log: ['Battle joined in the Kiln Courtyard.'],
  };
  if (hasRelic(run, 'kiln-seal')) { cb.playerGild += 4; cb.playerBlock += 2; }
  if (hasRelic(run, 'porcelain-mask')) for (const e of cb.enemies) e.crack += 2;
  if (hasRelic(run, 'cinnabar-stamp')) cb.playerTemper += 1;
  if (hasRelic(run, 'cobalt-compass')) cb.energy += 1;
  if (hasRelic(run, 'kiln-bellows')) cb.surge = Math.min(100, cb.surge + 20);
  if (hasRelic(run, 'porcelain-hourglass')) addPotion(run, getRandomPotionId(rng));
  for (const e of cb.enemies) selectNextIntent(e, 1, run.ascension || 0);
  drawCards(cb, 5 + (hasRelic(run, 'artisan-loupe') ? 1 : 0));
  run.combat = cb;
  return cb;
}

function gainDefense(cb, run, blk, gild, fx) {
  let tb = blk;
  if (gild > 0) {
    cb.playerGild += gild; fx.push({ kind: 'player_status', label: `+${gild} GILD`, color: '#ffe07d' });
    if (hasRelic(run, 'sovereign-shard')) tb += 2;
  }
  if (tb > 0) { cb.playerBlock += tb; run.stats.totalBlockGained += tb; fx.push({ kind: 'player_block', amount: tb, label: `+${tb} BLOCK` }); }
}

function hitEnemy(cb, run, e, idx, dmg, fx, pierce = false) {
  let rem = Math.max(0, dmg);
  if (e.block > 0 && !pierce) { const abs = Math.min(e.block, rem); e.block -= abs; rem -= abs; }
  if (rem > 0) { e.hp = Math.max(0, e.hp - rem); run.stats.totalDamageDealt += rem; }
  fx.push({ kind: 'enemy_hit', enemyIndex: idx, damage: rem, blocked: dmg - rem, label: rem > 0 ? `-${rem}` : 'BLOCKED' });
}

function addCrack(cb, run, e, idx, amt, fx) {
  if (!amt || e.hp <= 0) return;
  let tot = amt;
  if (hasRelic(run, 'cobalt-mirror') && !cb.crackAppliedThisTurn) { tot += 1; cb.crackAppliedThisTurn = true; }
  e.crack += tot;
  fx.push({ kind: 'enemy_crack', enemyIndex: idx, amount: tot, label: `+${tot} CRACK` });
}

function tryShatter(cb, run, e, idx, thresh, fx) {
  if (e.hp <= 0 || e.crack < thresh) return false;
  const bonus = BASE_SHATTER_BONUS + (run.heroId === 'breaker' ? 3 : 0) + (hasRelic(run, 'cracked-bell') ? 5 : 0);
  e.crack = 0; run.stats.shattersTriggered += 1; cb.surge = Math.min(100, cb.surge + 25);
  hitEnemy(cb, run, e, idx, bonus, fx);
  fx.push({ kind: 'shatter', enemyIndex: idx, damage: bonus, label: `SHATTER -${bonus}!` });
  if (e.hp > 0 && e.intent && !e.intent.severed) {
    e.intent.origDamage = e.intent.effectiveDamage; e.intent.origHits = e.intent.hits || 1;
    if (e.intent.effectiveDamage > 0) {
      e.intent.effectiveDamage = Math.max(1, Math.floor(e.intent.effectiveDamage / 2));
      if ((e.intent.hits || 1) > 1) e.intent.hits -= 1;
    }
    e.intent.block = 0; e.intent.temper = 0; e.intent.severed = true;
    run.stats.intentsSevered = (run.stats.intentsSevered || 0) + 1;
    fx.push({ kind: 'enemy_status', enemyIndex: idx, label: 'INTENT SEVERED!' });
  }
  const ci = cb.slots.indexOf('cracked');
  if (ci >= 0) { cb.slots[ci] = 'gilded'; run.stats.seamsGilded = (run.stats.seamsGilded || 0) + 1; }
  if (hasRelic(run, 'ember-tongs')) { cb.playerBlock += 3; run.stats.totalBlockGained += 3; fx.push({ kind: 'player_block', amount: 3, label: '+3 BLOCK' }); }
  if (hasRelic(run, 'crack-chisel') && e.hp > 0) e.temper = Math.max(-4, e.temper - 1);
  if (cb.shatterBonusPower > 0) { cb.energy += cb.shatterBonusPower; cb.playerGild += 3 * cb.shatterBonusPower; }
  cb.log.unshift(`Shattered ${e.name} for ${bonus} burst damage!`);
  return true;
}

export function getLivingEnemyIndices(cb) {
  const list = [];
  for (let i = 0; i < cb.enemies.length; i += 1) if (cb.enemies[i].hp > 0) list.push(i);
  return list;
}

export function normalizeTargetIndex(cb) {
  const living = getLivingEnemyIndices(cb);
  if (!living.length) return 0;
  if (!living.includes(cb.selectedTargetIndex)) cb.selectedTargetIndex = living[0];
  return cb.selectedTargetIndex;
}

export function canPlayCard(cb, handIndex) {
  if (!cb || cb.outcome || !cb.hand[handIndex]) return false;
  return cb.energy >= computeCardCost(getCardSpec(cb.hand[handIndex]), cb, handIndex) && getLivingEnemyIndices(cb).length > 0;
}

export function triggerKilnSurge(cb, run) {
  if (!cb || cb.outcome || cb.surge < 100) return { triggered: false, fxEvents: [] };
  cb.surge = 0; cb.energy += 1; run.stats.surgesTriggered = (run.stats.surgesTriggered || 0) + 1;
  const fx = [{ kind: 'player_status', label: 'KILN SURGE! +1 E', color: '#ffe285' }];
  gainDefense(cb, run, 6, 0, fx);
  for (const idx of getLivingEnemyIndices(cb)) {
    addCrack(cb, run, cb.enemies[idx], idx, 2, fx);
    if (hasRelic(run, 'sovereign-bell')) hitEnemy(cb, run, cb.enemies[idx], idx, 8, fx);
    tryShatter(cb, run, cb.enemies[idx], idx, SHATTER_THRESHOLD, fx);
  }
  checkCombatVictory(cb, run); normalizeTargetIndex(cb);
  return { triggered: true, fxEvents: fx };
}

export function usePotion(cb, run, slotIndex) {
  if (!cb || cb.outcome) return { used: false, fxEvents: [] };
  const pid = run.potions[slotIndex], def = pid ? POTION_CATALOG[pid] : null;
  if (!def) return { used: false, fxEvents: [] };
  run.potions[slotIndex] = null; run.stats.potionsUsed += 1;
  const fx = [];
  if (def.heal) { const h = Math.min(run.maxHp - run.hp, def.heal); run.hp += h; fx.push({ kind: 'player_heal', amount: h, label: `+${h} HP` }); }
  if (def.block || def.gild) gainDefense(cb, run, def.block || 0, def.gild || 0, fx);
  if (def.temper) cb.playerTemper += def.temper;
  if (def.surge) cb.surge = Math.min(100, cb.surge + def.surge);
  if (def.energy) { cb.energy += def.energy; fx.push({ kind: 'player_status', label: `+${def.energy} E`, color: '#7de0ff' }); }
  if (def.draw) drawCards(cb, def.draw);
  if (def.crackAll) for (const idx of getLivingEnemyIndices(cb)) addCrack(cb, run, cb.enemies[idx], idx, def.crackAll, fx);
  if (def.shatterAt) for (const idx of getLivingEnemyIndices(cb)) tryShatter(cb, run, cb.enemies[idx], idx, def.shatterAt, fx);
  if (hasRelic(run, 'gold-mortar')) { cb.surge = Math.min(100, cb.surge + 10); gainDefense(cb, run, 0, 3, fx); }
  checkCombatVictory(cb, run); normalizeTargetIndex(cb);
  return { used: true, potion: def, fxEvents: fx };
}

export function playCard(cb, run, handIndex, targetIndex = cb.selectedTargetIndex) {
  if (!canPlayCard(cb, handIndex)) return { played: false, fxEvents: [] };
  const card = cb.hand[handIndex], spec = getCardSpec(card), slot = getSlotBonus(cb, handIndex), cost = computeCardCost(spec, cb, handIndex), fx = [];
  cb.hand.splice(handIndex, 1); cb.energy -= cost;
  cb.cardsPlayedThisTurn += 1; cb.cardsPlayedInBattle += 1;
  cb.surge = Math.min(100, cb.surge + 15 + (spec.surge || 0) + slot.surgeBonus + (spec.seal === 'flow' ? 15 : 0));
  run.stats.cardsPlayed += 1;

  if (hasRelic(run, 'vermilion-tassel') && cb.cardsPlayedThisTurn >= 4 && !cb.tasselUsedThisTurn) {
    cb.tasselUsedThisTurn = true; cb.energy += 1; fx.push({ kind: 'player_status', label: 'TASSEL +1 E', color: '#ffe07d' });
  }
  if (hasRelic(run, 'imperial-fan') && cb.cardsPlayedInBattle % 5 === 0) drawCards(cb, 1);
  if (run.heroId === 'weaver' && cb.cardsPlayedThisTurn >= 3 && !cb.weaverDrawUsedThisTurn) { cb.weaverDrawUsedThisTurn = true; drawCards(cb, 1); }

  const living = getLivingEnemyIndices(cb), resolvedTarget = living.includes(targetIndex) ? targetIndex : living[0];
  cb.selectedTargetIndex = resolvedTarget;

  let blk = spec.block || 0, gild = spec.gild || 0;
  if (spec.type === 'skill') {
    cb.skillsThisTurn += 1; cb.skillsPlayedInBattle += 1;
    blk += slot.blockBonus + (spec.seal === 'sun' ? 2 : 0); gild += slot.gildBonus;
    if (run.heroId === 'mender' && cb.skillsThisTurn === 1) gild += 1;
    if (hasRelic(run, 'jade-seal') && cb.skillsPlayedInBattle % 3 === 0) blk += 2;
  }
  if (blk || gild) gainDefense(cb, run, blk, gild, fx);
  if (spec.temperTemp) cb.tempTemper += spec.temperTemp;
  if (spec.energyIfAttack && String(cb.enemies[resolvedTarget]?.intent?.kind || '').includes('attack')) {
    cb.energy += spec.energyIfAttack; fx.push({ kind: 'player_status', label: 'PARRY +1 E', color: '#ffe07d' });
  }

  const thresh = Math.min(spec.triggerShatterAt || SHATTER_THRESHOLD, spec.seal === 'fracture' ? 4 : SHATTER_THRESHOLD);
  if (spec.type === 'attack') {
    const targets = spec.target === 'all' ? living : [resolvedTarget], hits = spec.hits || 1;
    let shattered = false;
    for (const idx of targets) {
      const e = cb.enemies[idx];
      if (!e || e.hp <= 0) continue;
      for (let h = 0; h < hits && e.hp > 0; h += 1) hitEnemy(cb, run, e, idx, computeAttackDamage(spec, cb, e, handIndex), fx, Boolean(spec.ignoreBlock));
      const crackAmt = (spec.crack || 0) + slot.crackBonus + (spec.seal === 'fracture' ? 2 : 0);
      if (crackAmt > 0) addCrack(cb, run, e, idx, crackAmt, fx);
      if (spec.weak && e.hp > 0) e.temper = Math.max(-4, e.temper - spec.weak);
      if (tryShatter(cb, run, e, idx, thresh, fx)) shattered = true;
    }
    cb.attacksThisTurn += 1; cb.attacksPlayedInBattle += 1;
    if (shattered) { if (spec.drawOnShatter) drawCards(cb, spec.drawOnShatter); if (spec.energyOnShatter) cb.energy += spec.energyOnShatter; }
  } else if (spec.target === 'single' || spec.target === 'all' || spec.seal === 'fracture') {
    const targets = spec.target === 'all' || (spec.target === 'self' && spec.seal === 'fracture') ? living : [resolvedTarget];
    for (const idx of targets) {
      const e = cb.enemies[idx];
      if (!e || e.hp <= 0) continue;
      if (spec.doubleCrack && e.crack > 0) {
        e.crack *= 2; fx.push({ kind: 'enemy_crack', enemyIndex: idx, amount: e.crack, label: 'CRACK x2' });
        tryShatter(cb, run, e, idx, thresh, fx);
      }
      const crackAmt = (spec.crack || 0) + (spec.seal === 'fracture' ? 2 : 0);
      if (crackAmt > 0) { addCrack(cb, run, e, idx, crackAmt, fx); tryShatter(cb, run, e, idx, thresh, fx); }
      if (spec.weak) e.temper = Math.max(-4, e.temper - spec.weak);
    }
  }

  if (spec.energy) { cb.energy += spec.energy; fx.push({ kind: 'player_status', label: `+${spec.energy} E`, color: '#7de0ff' }); }
  if (spec.flowEnergyThreshold && cb.cardsPlayedThisTurn >= spec.flowEnergyThreshold) cb.energy += 1;
  if (spec.draw) drawCards(cb, spec.draw);
  if (spec.seal === 'flow') drawCards(cb, 1);
  if (spec.flowBonusDraw && cb.cardsPlayedThisTurn >= 3) drawCards(cb, spec.flowBonusDraw);
  if (spec.heal) { const h = Math.min(run.maxHp - run.hp, spec.heal); run.hp += h; if (h > 0) fx.push({ kind: 'player_heal', amount: h, label: `+${h} HP` }); }
  if (spec.temperGain) { cb.playerTemper += spec.temperGain; fx.push({ kind: 'player_status', label: `+${spec.temperGain} TEMPER`, color: '#ff8a73' }); }
  if (spec.gildPerTurn) cb.gildPerTurn += spec.gildPerTurn;
  if (spec.crackPerTurn) cb.crackPerTurn += spec.crackPerTurn;
  if (spec.blockPerTurn) cb.blockPerTurn += spec.blockPerTurn;
  if (spec.drawPerTurn) cb.drawPerTurn += spec.drawPerTurn;
  if (spec.shatterBonus) cb.shatterBonusPower += 1;

  const sIdx = Math.min(4, Math.max(0, handIndex)), prev = cb.slots[sIdx];
  if (spec.seal === 'sun') cb.slots[sIdx] = 'gilded';
  else if (prev === 'raw') cb.slots[sIdx] = 'cracked';
  else if (prev === 'cracked') cb.slots[sIdx] = 'gilded';
  if (prev !== 'gilded' && cb.slots[sIdx] === 'gilded') run.stats.seamsGilded = (run.stats.seamsGilded || 0) + 1;

  if (spec.type === 'power' || spec.exhaust) {
    cb.exhaustPile.push(card);
    if (spec.exhaust && hasRelic(run, 'ash-urn')) gainDefense(cb, run, 3, 0, fx);
  } else cb.discardPile.push(card);

  cb.log.unshift(`Played ${spec.displayName}.`);
  checkCombatVictory(cb, run); normalizeTargetIndex(cb);
  return { played: true, spec, fxEvents: fx };
}

export function checkCombatVictory(cb, run) {
  if (getLivingEnemyIndices(cb).length > 0) return false;
  if (cb.outcome === 'victory') return true;
  cb.outcome = 'victory';
  run.stats.enemiesDefeated += cb.enemies.length;
  if (cb.isElite) run.stats.elitesSlain += 1;
  if (cb.isBoss) run.stats.bossesSlain += 1;
  if (cb.isFinalBoss) run.stats.victorious = true;
  if (hasRelic(run, 'jade-teacup')) run.hp = Math.min(run.maxHp, run.hp + 4);
  return true;
}

export function endPlayerTurn(cb, run) {
  if (!cb || cb.outcome) return [];
  const fx = [];
  run.stats.turnsTaken += 1;
  while (cb.hand.length > 0) cb.discardPile.push(cb.hand.pop());

  for (let i = 0; i < cb.enemies.length; i += 1) {
    const e = cb.enemies[i];
    if (e.hp <= 0) continue;
    e.block = 0;
    const intent = e.intent;
    if (!intent) continue;
    if (intent.block) {
      if (intent.kind === 'defend_ally') for (const ally of cb.enemies) { if (ally.hp > 0) ally.block += intent.block; }
      else e.block += intent.block;
      fx.push({ kind: 'enemy_block', enemyIndex: i, label: `+${intent.block} GUARD` });
    }
    if (intent.temper) { e.temper += intent.temper; fx.push({ kind: 'enemy_status', enemyIndex: i, label: `+${intent.temper} TEMPER` }); }
    if (intent.effectiveDamage > 0) {
      for (let h = 0; h < (intent.hits || 1) && run.hp > 0; h += 1) {
        let inc = intent.effectiveDamage;
        if (cb.playerBlock > 0) { const abs = Math.min(cb.playerBlock, inc); cb.playerBlock -= abs; inc -= abs; }
        if (inc > 0) { run.hp = Math.max(0, run.hp - inc); fx.push({ kind: 'player_hit', damage: inc, label: `-${inc} HP` }); }
        if (cb.playerGild > 0 && e.hp > 0) {
          const thorns = Math.min(cb.playerGild, 6);
          hitEnemy(cb, run, e, i, thorns, fx);
          fx.push({ kind: 'enemy_hit', enemyIndex: i, damage: thorns, label: `GILD -${thorns}` });
        }
      }
    }
    if (intent.weak && run.hp > 0) { cb.playerWeak += intent.weak; fx.push({ kind: 'player_status', label: `WEAK +${intent.weak}`, color: '#ff8a73' }); }
    if (run.hp <= 0) break;
  }

  checkCombatVictory(cb, run);
  if (run.hp <= 0) { cb.outcome = 'defeat'; return fx; }
  if (cb.outcome === 'victory') return fx;

  cb.turn += 1; cb.energy = cb.maxEnergy; cb.cardsPlayedThisTurn = 0; cb.attacksThisTurn = 0; cb.skillsThisTurn = 0;
  cb.tempTemper = 0; cb.crackAppliedThisTurn = false; cb.tasselUsedThisTurn = false; cb.weaverDrawUsedThisTurn = false;
  cb.playerBlock = cb.blockPerTurn + (hasRelic(run, 'lacquer-comb') && cb.turn === 2 ? 3 : 0);
  cb.playerGild = Math.floor(cb.playerGild / 2) + cb.gildPerTurn;
  if (cb.playerWeak > 0) cb.playerWeak -= 1;
  if (cb.crackPerTurn > 0) for (const e of cb.enemies) if (e.hp > 0) e.crack += cb.crackPerTurn;
  for (const e of cb.enemies) if (e.hp > 0) selectNextIntent(e, cb.turn, run.ascension || 0);
  drawCards(cb, 5 + cb.drawPerTurn); normalizeTargetIndex(cb);
  return fx;
}
