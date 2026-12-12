// Enemy catalog, encounter pools, and deterministic telegraphed intent scheduler.

export const ENEMY_CATALOG = {
  'cracked-sentinel': {
    id: 'cracked-sentinel',
    name: 'Cracked Sentinel',
    sprite: 'enemy-sentinel',
    maxHp: 38,
    scale: 1.0,
    tint: null,
    intents: [
      { kind: 'attack', damage: 8, label: 'Halberd Cut' },
      { kind: 'defend', block: 7, label: 'Porcelain Guard' },
      { kind: 'attack_buff', damage: 6, temper: 2, label: 'Gilded Thrust' },
    ],
  },
  'cinnabar-hound': {
    id: 'cinnabar-hound',
    name: 'Cinnabar Kiln-Hound',
    sprite: 'enemy-hound',
    maxHp: 32,
    scale: 0.94,
    tint: null,
    intents: [
      { kind: 'multi_attack', damage: 4, hits: 2, label: 'Twin Fang' },
      { kind: 'attack_debuff', damage: 7, weak: 1, label: 'Cinder Bite' },
      { kind: 'attack', damage: 10, label: 'Kiln Pounce' },
    ],
  },
  'kiln-apprentice': {
    id: 'kiln-apprentice',
    name: 'Celadon Censer',
    sprite: 'enemy-censer',
    maxHp: 34,
    scale: 0.92,
    tint: null,
    intents: [
      { kind: 'defend_ally', block: 6, label: 'Incense Veiling' },
      { kind: 'attack', damage: 7, label: 'Scalding Steam' },
      { kind: 'attack_debuff', damage: 5, weak: 1, label: 'Ash Cloud' },
    ],
  },
  'shard-stalker': {
    id: 'shard-stalker',
    name: 'Cobalt Duelist',
    sprite: 'enemy-sentinel',
    maxHp: 44,
    scale: 1.04,
    tint: 'hue-rotate(-14deg) saturate(1.15)',
    intents: [
      { kind: 'attack', damage: 11, label: 'Glazed Lunge' },
      { kind: 'attack_defend', damage: 7, block: 6, label: 'Vanguard Sweep' },
      { kind: 'multi_attack', damage: 5, hits: 2, label: 'Double Sever' },
    ],
  },
  'furnace-mastiff': {
    id: 'furnace-mastiff',
    name: 'Furnace Mastiff',
    sprite: 'enemy-hound',
    maxHp: 48,
    scale: 1.05,
    tint: 'saturate(1.22) brightness(0.97)',
    intents: [
      { kind: 'attack', damage: 12, label: 'Molten Jaw' },
      { kind: 'attack_buff', damage: 8, temper: 2, label: 'Stoke the Kiln' },
      { kind: 'multi_attack', damage: 6, hits: 2, label: 'Searing Maul' },
    ],
  },
  'cobalt-warden': {
    id: 'cobalt-warden',
    name: 'Cobalt Elite Warden',
    sprite: 'enemy-sentinel',
    maxHp: 68,
    isElite: true,
    scale: 1.14,
    tint: 'contrast(1.08) saturate(1.15)',
    intents: [
      { kind: 'attack_defend', damage: 11, block: 9, label: 'Royal Bastion' },
      { kind: 'attack', damage: 15, label: 'Shatter Cleave' },
      { kind: 'attack_buff', damage: 10, temper: 2, label: 'Imperial Decree' },
    ],
  },
  'imperial-censer': {
    id: 'imperial-censer',
    name: 'Gilded High Censer',
    sprite: 'enemy-censer',
    maxHp: 64,
    isElite: true,
    scale: 1.12,
    tint: 'saturate(1.2)',
    intents: [
      { kind: 'multi_attack', damage: 6, hits: 3, label: 'Triple Chime' },
      { kind: 'defend_buff', block: 12, temper: 2, label: 'Molten Seal' },
      { kind: 'attack_debuff', damage: 12, weak: 2, label: 'Gilded Mist' },
    ],
  },
  'unfired-sovereign': {
    id: 'unfired-sovereign',
    name: 'The Unfired Sovereign',
    sprite: 'boss-sovereign',
    maxHp: 138,
    isBoss: true,
    scale: 1.24,
    tint: null,
    intents: [
      { kind: 'attack', damage: 14, label: 'Sovereign Cleave' },
      { kind: 'attack_defend', damage: 10, block: 12, label: 'Porcelain Mandate' },
      { kind: 'attack_debuff', damage: 12, weak: 2, label: 'Unfired Blight' },
    ],
    phase2Intents: [
      { kind: 'multi_attack', damage: 7, hits: 3, label: 'Molten Coronation' },
      { kind: 'attack_buff', damage: 15, temper: 3, label: 'Awakened Kiln' },
      { kind: 'attack_defend', damage: 13, block: 14, label: 'Gilded Judgment' },
    ],
  },
};

export const ENCOUNTER_POOLS = {
  early: [
    ['cracked-sentinel', 'cinnabar-hound'],
    ['cinnabar-hound', 'kiln-apprentice'],
    ['cracked-sentinel', 'kiln-apprentice'],
  ],
  mid: [
    ['shard-stalker', 'kiln-apprentice'],
    ['furnace-mastiff', 'cracked-sentinel'],
    ['shard-stalker', 'cinnabar-hound'],
  ],
  late: [
    ['shard-stalker', 'furnace-mastiff'],
    ['cracked-sentinel', 'furnace-mastiff', 'kiln-apprentice'],
  ],
  elite: [
    ['cobalt-warden', 'kiln-apprentice'],
    ['imperial-censer', 'cinnabar-hound'],
  ],
  boss: [['unfired-sovereign']],
};

export function createEnemyInstance(enemyId, uid, floorScale = 1) {
  const def = ENEMY_CATALOG[enemyId];
  if (!def) throw new Error(`Unknown enemy id: ${enemyId}`);
  const maxHp = Math.round(def.maxHp * floorScale);
  return {
    uid,
    id: enemyId,
    name: def.name,
    sprite: def.sprite,
    scale: def.scale,
    tint: def.tint,
    isElite: Boolean(def.isElite),
    isBoss: Boolean(def.isBoss),
    phase: 1,
    hp: maxHp,
    maxHp,
    block: 0,
    crack: 0,
    temper: 0,
    intentIndex: 0,
    intent: null,
  };
}

export function selectNextIntent(enemy, turnNumber) {
  const def = ENEMY_CATALOG[enemy.id];
  if (enemy.isBoss && enemy.hp <= Math.floor(enemy.maxHp * 0.5)) {
    enemy.phase = 2;
  }
  const table = enemy.phase === 2 && def.phase2Intents ? def.phase2Intents : def.intents;
  const idx = (turnNumber - 1 + enemy.intentIndex) % table.length;
  const base = table[idx];
  const dmg = base.damage ? Math.max(1, base.damage + enemy.temper) : 0;
  enemy.intent = {
    ...base,
    effectiveDamage: dmg,
  };
  return enemy.intent;
}
