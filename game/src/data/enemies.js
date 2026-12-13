// Twelve enemy definitions across 3 Acts plus 2-phase Boss The Unfired Sovereign.

export const ENEMY_CATALOG = {
  'cracked-sentinel': {
    id: 'cracked-sentinel', name: 'Cracked Sentinel', sprite: 'enemy-sentinel', maxHp: 38, scale: 1.0, tint: null,
    intents: [
      { kind: 'attack', damage: 8, label: 'Halberd Cut' },
      { kind: 'defend', block: 7, label: 'Porcelain Guard' },
      { kind: 'attack_buff', damage: 6, temper: 2, label: 'Gilded Thrust' },
    ],
  },
  'cinnabar-hound': {
    id: 'cinnabar-hound', name: 'Cinnabar Kiln-Hound', sprite: 'enemy-hound', maxHp: 34, scale: 0.94, tint: null,
    intents: [
      { kind: 'multi_attack', damage: 5, hits: 2, label: 'Twin Fang' },
      { kind: 'attack_debuff', damage: 7, weak: 1, label: 'Cinder Bite' },
      { kind: 'attack', damage: 10, label: 'Kiln Pounce' },
    ],
  },
  'kiln-apprentice': {
    id: 'kiln-apprentice', name: 'Celadon Censer', sprite: 'enemy-censer', maxHp: 36, scale: 0.92, tint: null,
    intents: [
      { kind: 'defend_ally', block: 7, label: 'Incense Veiling' },
      { kind: 'attack', damage: 7, label: 'Scalding Steam' },
      { kind: 'attack_debuff', damage: 6, weak: 1, label: 'Ash Cloud' },
    ],
  },
  'shard-stalker': {
    id: 'shard-stalker', name: 'Cobalt Duelist', sprite: 'enemy-sentinel', maxHp: 46, scale: 1.04, tint: 'hue-rotate(-14deg) saturate(1.15)',
    intents: [
      { kind: 'attack', damage: 11, label: 'Glazed Lunge' },
      { kind: 'attack_defend', damage: 8, block: 6, label: 'Vanguard Sweep' },
      { kind: 'multi_attack', damage: 5, hits: 2, label: 'Double Sever' },
    ],
  },
  'furnace-mastiff': {
    id: 'furnace-mastiff', name: 'Furnace Mastiff', sprite: 'enemy-hound', maxHp: 50, scale: 1.05, tint: 'saturate(1.22) brightness(0.97)',
    intents: [
      { kind: 'attack', damage: 13, label: 'Molten Jaw' },
      { kind: 'attack_buff', damage: 9, temper: 2, label: 'Stoke the Kiln' },
      { kind: 'multi_attack', damage: 6, hits: 2, label: 'Searing Maul' },
    ],
  },
  'lacquer-envoy': {
    id: 'lacquer-envoy', name: 'Lacquer Envoy', sprite: 'enemy-censer', maxHp: 48, scale: 1.0, tint: 'hue-rotate(18deg) saturate(1.12)',
    intents: [
      { kind: 'attack_defend', damage: 9, block: 9, label: 'Amber Ward' },
      { kind: 'defend_buff', block: 10, temper: 2, label: 'Gilded Invocation' },
      { kind: 'multi_attack', damage: 5, hits: 3, label: 'Ember Chimes' },
    ],
  },
  'jade-guardian': {
    id: 'jade-guardian', name: 'Jade Pillar Guard', sprite: 'enemy-sentinel', maxHp: 56, scale: 1.08, tint: 'hue-rotate(95deg) saturate(0.95)',
    intents: [
      { kind: 'attack_defend', damage: 10, block: 10, label: 'Jade Bastion' },
      { kind: 'attack', damage: 15, label: 'Pillar Crush' },
      { kind: 'defend', block: 14, label: 'Stone Glaze' },
    ],
  },
  'kiln-executioner': {
    id: 'kiln-executioner', name: 'Kiln Executioner', sprite: 'enemy-hound', maxHp: 54, scale: 1.08, tint: 'contrast(1.12) saturate(1.25)',
    intents: [
      { kind: 'attack', damage: 16, label: 'Cinder Cleave' },
      { kind: 'multi_attack', damage: 7, hits: 2, label: 'Fierce Rending' },
      { kind: 'attack_buff', damage: 11, temper: 3, label: 'Furnace Roar' },
    ],
  },
  'cobalt-warden': {
    id: 'cobalt-warden', name: 'Cobalt Elite Warden', sprite: 'enemy-sentinel', maxHp: 72, isElite: true, scale: 1.14, tint: 'contrast(1.08) saturate(1.15)',
    intents: [
      { kind: 'attack_defend', damage: 12, block: 10, label: 'Royal Bastion' },
      { kind: 'attack', damage: 16, label: 'Shatter Cleave' },
      { kind: 'attack_buff', damage: 11, temper: 2, label: 'Imperial Decree' },
    ],
  },
  'imperial-censer': {
    id: 'imperial-censer', name: 'Gilded High Censer', sprite: 'enemy-censer', maxHp: 68, isElite: true, scale: 1.12, tint: 'saturate(1.2)',
    intents: [
      { kind: 'multi_attack', damage: 6, hits: 3, label: 'Triple Chime' },
      { kind: 'defend_buff', block: 12, temper: 2, label: 'Molten Seal' },
      { kind: 'attack_debuff', damage: 12, weak: 2, label: 'Gilded Mist' },
    ],
  },
  'ash-archon': {
    id: 'ash-archon', name: 'Ash Kiln Archon', sprite: 'enemy-hound', maxHp: 76, isElite: true, scale: 1.14, tint: 'hue-rotate(-20deg) contrast(1.12)',
    intents: [
      { kind: 'multi_attack', damage: 8, hits: 2, label: 'Inferno Fangs' },
      { kind: 'attack_buff', damage: 14, temper: 3, label: 'Molten Surge' },
      { kind: 'attack_debuff', damage: 13, weak: 2, label: 'Smothering Ash' },
    ],
  },
  'unfired-sovereign': {
    id: 'unfired-sovereign', name: 'The Unfired Sovereign', sprite: 'boss-sovereign', maxHp: 165, isBoss: true, scale: 1.32, tint: null,
    intents: [
      { kind: 'attack', damage: 15, label: 'Sovereign Cleave' },
      { kind: 'attack_defend', damage: 12, block: 14, label: 'Porcelain Mandate' },
      { kind: 'attack_debuff', damage: 13, weak: 2, label: 'Unfired Blight' },
    ],
    phase2Intents: [
      { kind: 'multi_attack', damage: 8, hits: 3, label: 'Molten Coronation' },
      { kind: 'attack_buff', damage: 16, temper: 3, label: 'Awakened Kiln' },
      { kind: 'attack_defend', damage: 14, block: 16, label: 'Gilded Judgment' },
    ],
  },
};

export const ENCOUNTER_POOLS = {
  act1: [
    ['cracked-sentinel', 'cinnabar-hound'],
    ['cinnabar-hound', 'kiln-apprentice'],
    ['cracked-sentinel', 'kiln-apprentice'],
  ],
  act2: [
    ['shard-stalker', 'cinnabar-hound', 'kiln-apprentice'],
    ['furnace-mastiff', 'lacquer-envoy'],
    ['shard-stalker', 'lacquer-envoy'],
  ],
  act3: [
    ['jade-guardian', 'kiln-executioner'],
    ['jade-guardian', 'lacquer-envoy', 'cinnabar-hound'],
    ['shard-stalker', 'kiln-executioner'],
  ],
  elite: [
    ['cobalt-warden', 'kiln-apprentice'],
    ['imperial-censer', 'cinnabar-hound'],
    ['ash-archon', 'lacquer-envoy'],
  ],
  boss: [['unfired-sovereign']],
};

export function createEnemyInstance(enemyId, uid, floorScale = 1) {
  const def = ENEMY_CATALOG[enemyId];
  if (!def) throw new Error(`Unknown enemy id: ${enemyId}`);
  const maxHp = Math.round(def.maxHp * floorScale);
  return {
    uid, id: enemyId, name: def.name, sprite: def.sprite, scale: def.scale, tint: def.tint,
    isElite: Boolean(def.isElite), isBoss: Boolean(def.isBoss), phase: 1,
    hp: maxHp, maxHp, block: 0, crack: 0, temper: 0, intentIndex: 0, intent: null,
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
  enemy.intent = { ...base, effectiveDamage: dmg };
  return enemy.intent;
}
