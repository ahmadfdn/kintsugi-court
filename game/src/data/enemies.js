// Twenty-two enemies across 3 Acts plus 3 Act Bosses and Ascension 0-5 scaling.

const atk = (damage, label) => ({ kind: 'attack', damage, label });
const matk = (damage, hits, label) => ({ kind: 'multi_attack', damage, hits, label });
const adef = (damage, block, label) => ({ kind: 'attack_defend', damage, block, label });
const abuf = (damage, temper, label) => ({ kind: 'attack_buff', damage, temper, label });
const adeb = (damage, weak, label) => ({ kind: 'attack_debuff', damage, weak, label });
const def = (block, label) => ({ kind: 'defend', block, label });
const defa = (block, label) => ({ kind: 'defend_ally', block, label });
const defb = (block, temper, label) => ({ kind: 'defend_buff', block, temper, label });
const defE = (id, name, sprite, maxHp, scale, tint, intents, opts = {}) => [id, { id, name, sprite, maxHp, scale, tint, intents, ...opts }];

export const ENEMY_CATALOG = Object.fromEntries([
  defE('cracked-sentinel', 'Cracked Sentinel', 'enemy-sentinel', 38, 1.0, null, [atk(8, 'Halberd Cut'), def(7, 'Porcelain Guard'), abuf(6, 2, 'Gilded Thrust')]),
  defE('cinnabar-hound', 'Cinnabar Kiln-Hound', 'enemy-hound', 34, 0.94, null, [matk(5, 2, 'Twin Fang'), adeb(7, 1, 'Cinder Bite'), atk(10, 'Kiln Pounce')]),
  defE('kiln-apprentice', 'Celadon Censer', 'enemy-censer', 36, 0.92, null, [defa(7, 'Incense Veiling'), atk(7, 'Scalding Steam'), adeb(6, 1, 'Ash Cloud')]),
  defE('porcelain-squire', 'Porcelain Squire', 'enemy-sentinel', 32, 0.92, 'brightness(1.06)', [adef(6, 5, 'Shield Bash'), atk(9, 'Glaze Slash')]),
  defE('ember-pup', 'Ember Komainu', 'enemy-hound', 30, 0.9, 'hue-rotate(10deg)', [atk(8, 'Snap'), abuf(5, 2, 'Howl')]),
  defE('shard-stalker', 'Cobalt Duelist', 'enemy-sentinel', 46, 1.04, 'hue-rotate(-14deg) saturate(1.15)', [atk(11, 'Glazed Lunge'), adef(8, 6, 'Vanguard Sweep'), matk(5, 2, 'Double Sever')]),
  defE('furnace-mastiff', 'Furnace Mastiff', 'enemy-hound', 50, 1.05, 'saturate(1.22) brightness(0.97)', [atk(13, 'Molten Jaw'), abuf(9, 2, 'Stoke the Kiln'), matk(6, 2, 'Searing Maul')]),
  defE('lacquer-envoy', 'Lacquer Envoy', 'enemy-censer', 48, 1.0, 'hue-rotate(18deg) saturate(1.12)', [adef(9, 9, 'Amber Ward'), defb(10, 2, 'Gilded Invocation'), matk(5, 3, 'Ember Chimes')]),
  defE('glazed-spearman', 'Glazed Spearman', 'enemy-sentinel', 44, 1.02, 'hue-rotate(30deg)', [matk(6, 2, 'Twin Pike'), atk(13, 'Thrust')]),
  defE('tea-automaton', 'Brass Automaton', 'enemy-censer', 45, 0.98, 'sepia(0.25)', [defa(9, 'Steam Shield'), adeb(9, 1, 'Scald')]),
  defE('jade-guardian', 'Jade Pillar Guard', 'enemy-sentinel', 56, 1.08, 'hue-rotate(95deg) saturate(0.95)', [adef(10, 10, 'Jade Bastion'), atk(15, 'Pillar Crush'), def(14, 'Stone Glaze')]),
  defE('kiln-executioner', 'Kiln Executioner', 'enemy-hound', 54, 1.08, 'contrast(1.12) saturate(1.25)', [atk(16, 'Cinder Cleave'), matk(7, 2, 'Fierce Rending'), abuf(11, 3, 'Furnace Roar')]),
  defE('gilded-herald', 'Gilded Herald', 'enemy-censer', 52, 1.04, 'saturate(1.3)', [defb(11, 2, 'Hymn of Gold'), matk(6, 3, 'Triple Ring')]),
  defE('vermilion-beast', 'Vermilion Beast', 'enemy-hound', 58, 1.1, 'saturate(1.35)', [atk(17, 'Molten Pounce'), adeb(11, 2, 'Cinder Roar')]),
  defE('cobalt-samurai', 'Royal Cobalt Guard', 'enemy-sentinel', 60, 1.1, 'contrast(1.12)', [adef(12, 10, 'Royal Stance'), atk(16, 'Sever')]),
  defE('kiln-drake', 'Porcelain Drake', 'enemy-hound', 62, 1.1, 'hue-rotate(-10deg)', [matk(8, 2, 'Kiln Breath'), abuf(12, 3, 'Flare')]),
  defE('cobalt-warden', 'Cobalt Elite Warden', 'enemy-sentinel', 72, 1.14, 'contrast(1.08) saturate(1.15)', [adef(12, 10, 'Royal Bastion'), atk(16, 'Shatter Cleave'), abuf(11, 2, 'Imperial Decree')], { isElite: true }),
  defE('imperial-censer', 'Gilded High Censer', 'enemy-censer', 68, 1.12, 'saturate(1.2)', [matk(6, 3, 'Triple Chime'), defb(12, 2, 'Molten Seal'), adeb(12, 2, 'Gilded Mist')], { isElite: true }),
  defE('ash-archon', 'Ash Kiln Archon', 'enemy-hound', 76, 1.14, 'hue-rotate(-20deg) contrast(1.12)', [matk(8, 2, 'Inferno Fangs'), abuf(14, 3, 'Molten Surge'), adeb(13, 2, 'Smothering Ash')], { isElite: true }),
  defE('kiln-warden-boss', 'Act I Boss: Kiln Warden', 'enemy-sentinel', 96, 1.24, 'contrast(1.12)', [adef(11, 10, 'Kiln Gate'), matk(6, 2, 'Twin Halberd'), abuf(13, 2, 'Stoke')], { isBoss: true }),
  defE('cobalt-empress-boss', 'Act II Boss: Cobalt Empress', 'enemy-censer', 124, 1.26, 'hue-rotate(-18deg) saturate(1.2)', [matk(7, 3, 'Ceremonial Rings'), defb(14, 2, 'Imperial Glaze'), adeb(14, 2, 'Cobalt Mist')], { isBoss: true }),
  defE('unfired-sovereign', 'The Unfired Sovereign', 'boss-sovereign', 165, 1.32, null, [atk(15, 'Sovereign Cleave'), adef(12, 14, 'Porcelain Mandate'), adeb(13, 2, 'Unfired Blight')], { isBoss: true, phase2Intents: [matk(8, 3, 'Molten Coronation'), abuf(16, 3, 'Awakened Kiln'), adef(14, 16, 'Gilded Judgment')] }),
]);

export const ENCOUNTER_POOLS = {
  act1: [['cracked-sentinel', 'cinnabar-hound'], ['cinnabar-hound', 'kiln-apprentice'], ['porcelain-squire', 'ember-pup']],
  act2: [['shard-stalker', 'cinnabar-hound', 'kiln-apprentice'], ['furnace-mastiff', 'lacquer-envoy'], ['glazed-spearman', 'tea-automaton']],
  act3: [['jade-guardian', 'kiln-executioner'], ['cobalt-samurai', 'gilded-herald'], ['vermilion-beast', 'kiln-drake']],
  elite: [['cobalt-warden', 'kiln-apprentice'], ['imperial-censer', 'cinnabar-hound'], ['ash-archon', 'lacquer-envoy']],
  boss1: [['kiln-warden-boss']],
  boss2: [['cobalt-empress-boss']],
  boss: [['unfired-sovereign']],
};

export function createEnemyInstance(enemyId, uid, floorScale = 1) {
  const defSpec = ENEMY_CATALOG[enemyId];
  if (!defSpec) throw new Error(`Unknown enemy id: ${enemyId}`);
  const maxHp = Math.round(defSpec.maxHp * floorScale);
  return {
    uid, id: enemyId, name: defSpec.name, sprite: defSpec.sprite, scale: defSpec.scale, tint: defSpec.tint,
    isElite: Boolean(defSpec.isElite), isBoss: Boolean(defSpec.isBoss), phase: 1,
    hp: maxHp, maxHp, block: 0, crack: 0, temper: 0, intentIndex: 0, intent: null,
  };
}

export function selectNextIntent(enemy, turnNumber, ascension = 0) {
  const defSpec = ENEMY_CATALOG[enemy.id];
  if (enemy.isBoss && enemy.hp <= Math.floor(enemy.maxHp * 0.5)) enemy.phase = 2;
  const table = enemy.phase === 2 && defSpec.phase2Intents ? defSpec.phase2Intents : defSpec.intents;
  const base = table[(turnNumber - 1 + enemy.intentIndex) % table.length];
  const ascBonus = ascension > 0 && base.damage ? Math.floor(ascension * 0.5) : 0;
  const dmg = base.damage ? Math.max(1, base.damage + enemy.temper + ascBonus) : 0;
  enemy.intent = { ...base, effectiveDamage: dmg };
  return enemy.intent;
}
