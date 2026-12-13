// Seventy-six original cards across Fracture, Gild, Flow, and Surge archetypes (+ upgrades & Gold-Inlay Seals).

export const SEAL_CATALOG = {
  sun: { id: 'sun', name: 'Sun-Gold', icon: '☀', color: '#ffe07d', desc: '+3 dmg/+2 Block & Gilds slot.' },
  fracture: { id: 'fracture', name: 'Fracture', icon: '⚡', color: '#ff9642', desc: '+2 Crack & Shatters at 4.' },
  flow: { id: 'flow', name: 'Flow', icon: '❖', color: '#7de0ff', desc: 'Draw 1 & +15% Surge.' },
};

export const STARTER_DECK_IDS = [
  'brush-strike', 'brush-strike', 'brush-strike', 'brush-strike',
  'lacquer-ward', 'lacquer-ward', 'lacquer-ward', 'lacquer-ward',
  'hairline-split', 'gold-dusting',
];

const A = 'attack', S = 'skill', P = 'power', ST = 'starter', C = 'common', U = 'uncommon', R = 'rare', ONE = 'single', SELF = 'self', ALL = 'all';
const KM = { c: 'cost', d: 'damage', b: 'block', g: 'gild', k: 'crack', w: 'weak', h: 'hits', dr: 'draw', e: 'energy', ex: 'exhaust', su: 'surge', hl: 'heal', tg: 'temperGain', tt: 'temperTemp', gpt: 'gildPerTurn', cpt: 'crackPerTurn', bpt: 'blockPerTurn', dpt: 'drawPerTurn' };
const expand = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [KM[k] || k, v]));
const defCard = (id, name, type, rarity, art, target, base, upgraded, customText = null) => [id, { id, name, type, rarity, art: `card-${art}`, target, base: expand(base), upgraded: expand(upgraded), customText }];

export const CARD_CATALOG = Object.fromEntries([
  defCard('brush-strike', 'Brush Strike', A, ST, 'strike', ONE, { c: 1, d: 6 }, { c: 1, d: 9 }),
  defCard('lacquer-ward', 'Lacquer Ward', S, ST, 'ward', SELF, { c: 1, b: 5 }, { c: 1, b: 8 }),
  defCard('hairline-split', 'Hairline Split', A, ST, 'crack', ONE, { c: 1, d: 5, k: 2 }, { c: 1, d: 7, k: 3 }),
  defCard('gold-dusting', 'Gold Dusting', S, ST, 'glaze', SELF, { c: 1, b: 4, g: 3 }, { c: 1, b: 6, g: 4 }),

  defCard('faultline-cut', 'Faultline Cut', A, C, 'crack', ONE, { c: 1, d: 7, k: 2 }, { c: 1, d: 10, k: 3 }),
  defCard('kiln-hammer', 'Kiln Hammer', A, C, 'crack', ONE, { c: 2, d: 12, crackBonusMult: 2 }, { c: 2, d: 16, crackBonusMult: 2 }, () => 'Crack bonus is doubled.'),
  defCard('cinnabar-sweep', 'Cinnabar Sweep', A, C, 'strike', ALL, { c: 1, d: 6, k: 1 }, { c: 1, d: 9, k: 2 }),
  defCard('shard-barrage', 'Shard Barrage', A, C, 'crack', ONE, { c: 1, d: 3, h: 3 }, { c: 1, d: 4, h: 3 }),
  defCard('celadon-stroke', 'Celadon Stroke', A, C, 'glaze', ONE, { c: 0, d: 4, dr: 1 }, { c: 0, d: 6, dr: 1 }),
  defCard('cinnabar-needle', 'Cinnabar Needle', A, C, 'strike', ONE, { c: 0, d: 3, k: 2 }, { c: 0, d: 5, k: 3 }),
  defCard('ceramic-lance', 'Ceramic Lance', A, C, 'strike', ONE, { c: 1, d: 9, ignoreBlock: true }, { c: 1, d: 13, ignoreBlock: true }, () => 'Pierces Block.'),
  defCard('molten-aegis', 'Molten Aegis', S, C, 'ward', SELF, { c: 1, b: 7, g: 3 }, { c: 1, b: 10, g: 4 }),
  defCard('porcelain-wall', 'Porcelain Wall', S, C, 'ward', SELF, { c: 2, b: 14, g: 4 }, { c: 2, b: 19, g: 5 }),
  defCard('glaze-shift', 'Glaze Shift', S, C, 'glaze', SELF, { c: 1, b: 6, dr: 1 }, { c: 1, b: 9, dr: 1 }),
  defCard('seam-stress', 'Seam Stress', S, C, 'crack', ONE, { c: 0, k: 3, w: 1 }, { c: 0, k: 4, w: 2 }),
  defCard('ember-polish', 'Ember Polish', S, C, 'kiln', SELF, { c: 0, e: 1, g: 2, ex: true }, { c: 0, e: 2, g: 2, ex: true }),
  defCard('ink-whirl', 'Ink Whirl', S, C, 'glaze', SELF, { c: 0, b: 3, dr: 1, flowBonusDraw: 1 }, { c: 0, b: 5, dr: 1, flowBonusDraw: 1 }, () => 'Flow 3+: +1 Draw.'),
  defCard('glaze-slash', 'Glaze Slash', A, C, 'strike', ONE, { c: 1, d: 7, b: 3 }, { c: 1, d: 10, b: 5 }),
  defCard('kiln-spark', 'Kiln Spark', A, C, 'kiln', ONE, { c: 0, d: 4, su: 15 }, { c: 0, d: 6, su: 20 }),
  defCard('cobalt-brace', 'Cobalt Brace', S, C, 'ward', SELF, { c: 1, b: 8, su: 15 }, { c: 1, b: 11, su: 20 }),
  defCard('fissure-tap', 'Fissure Tap', A, C, 'crack', ONE, { c: 1, d: 5, k: 3 }, { c: 1, d: 7, k: 4 }),
  defCard('gold-rim', 'Gold Rim', S, C, 'ward', SELF, { c: 1, g: 5, dr: 1 }, { c: 1, g: 7, dr: 1 }),
  defCard('ember-sweep', 'Ember Sweep', A, C, 'kiln', ALL, { c: 1, d: 5, su: 15 }, { c: 1, d: 8, su: 20 }),
  defCard('ceramic-feint', 'Ceramic Feint', S, C, 'glaze', ONE, { c: 1, b: 6, k: 2 }, { c: 1, b: 8, k: 3 }),
  defCard('tempered-blow', 'Tempered Blow', A, C, 'strike', ONE, { c: 1, d: 8, tt: 1 }, { c: 1, d: 11, tt: 2 }, (s) => `+${s.temperTemp} Temper.`),
  defCard('kiln-draft', 'Kiln Draft', S, C, 'glaze', SELF, { c: 1, dr: 2, su: 15 }, { c: 1, dr: 3, su: 20 }),
  defCard('shard-toss', 'Shard Toss', A, C, 'crack', ALL, { c: 0, d: 3, k: 1 }, { c: 0, d: 5, k: 2 }),
  defCard('ward-of-clay', 'Ward of Clay', S, C, 'ward', SELF, { c: 0, b: 4, g: 1 }, { c: 0, b: 6, g: 2 }),
  defCard('stoked-edge', 'Stoked Edge', A, C, 'kiln', ONE, { c: 1, d: 9, w: 1 }, { c: 1, d: 12, w: 1 }),
  defCard('brush-parry', 'Brush Parry', S, C, 'glaze', SELF, { c: 1, b: 7, tt: 1 }, { c: 1, b: 10, tt: 1 }, (s) => `+${s.temperTemp} Temper.`),

  defCard('kiln-flare', 'Kiln Flare', A, U, 'kiln', ALL, { c: 2, d: 13, k: 2 }, { c: 2, d: 17, k: 3 }),
  defCard('kiln-cleave', 'Kiln Cleave', A, U, 'strike', ONE, { c: 2, d: 14, bonusIfCrack: 6 }, { c: 2, d: 18, bonusIfCrack: 9 }, (s) => `+${s.bonusIfCrack} if 3+ Crack.`),
  defCard('seam-burst', 'Seam Burst', A, U, 'crack', ONE, { c: 1, d: 8, triggerShatterAt: 3 }, { c: 1, d: 11, triggerShatterAt: 2 }, (s) => `Shatters at ${s.triggerShatterAt}+ Crack.`),
  defCard('kintsugi-rebuke', 'Kintsugi Rebuke', A, U, 'ward', ONE, { c: 1, damageFromArmor: true, b: 3 }, { c: 1, damageFromArmor: true, b: 6 }, (_s, d) => `Deals Block+Gild (${d}).`),
  defCard('gold-vein-lash', 'Gold Vein Lash', A, U, 'strike', ONE, { c: 1, d: 8, drawOnShatter: 2 }, { c: 1, d: 11, drawOnShatter: 2, energyOnShatter: 1 }, (s) => s.energyOnShatter ? 'Shatter: Draw 2, +1 E.' : 'Shatter: Draw 2.'),
  defCard('gilded-counter', 'Gilded Counter', A, U, 'ward', ONE, { c: 1, d: 7, addGildToDamage: true }, { c: 1, d: 10, addGildToDamage: true }, () => '+current Gild dmg.'),
  defCard('gold-leaf-parry', 'Gold Leaf Parry', S, U, 'ward', ONE, { c: 1, b: 8, energyIfAttack: 1 }, { c: 1, b: 11, energyIfAttack: 1 }, () => '+1 E if foe attacks.'),
  defCard('lacquer-bastion', 'Lacquer Bastion', S, U, 'ward', SELF, { c: 2, b: 16, g: 5 }, { c: 2, b: 21, g: 7 }),
  defCard('fracture-echo', 'Fracture Echo', S, U, 'crack', ONE, { c: 1, doubleCrack: true, ex: true }, { c: 0, doubleCrack: true, ex: true }, () => 'Double Crack & Shatter.'),
  defCard('kintsugi-mending', 'Kintsugi Mending', S, U, 'glaze', SELF, { c: 1, hl: 5, g: 4, ex: true }, { c: 1, hl: 8, g: 6, ex: true }),
  defCard('brushwork', 'Brushwork', S, U, 'glaze', SELF, { c: 1, dr: 2, flowEnergyThreshold: 3 }, { c: 0, dr: 2, flowEnergyThreshold: 3 }, () => 'Flow 3+: +1 Energy.'),
  defCard('gilded-vessel', 'Gilded Vessel', S, U, 'ward', SELF, { c: 1, b: 5, g: 6 }, { c: 1, b: 7, g: 8 }),
  defCard('ceramic-tempest', 'Ceramic Tempest', S, U, 'crack', ALL, { c: 1, k: 3, w: 1, ex: true }, { c: 1, k: 4, w: 2, ex: true }),
  defCard('kiln-stance', 'Kiln Stance', P, U, 'kiln', SELF, { c: 1, tg: 2 }, { c: 1, tg: 3 }),
  defCard('gilded-mantle', 'Gilded Mantle', P, U, 'ward', SELF, { c: 1, gpt: 3 }, { c: 1, gpt: 4 }),
  defCard('rupture-resonance', 'Rupture Resonance', P, U, 'crack', SELF, { c: 1, cpt: 1 }, { c: 0, cpt: 1 }),
  defCard('kiln-overdrive', 'Kiln Overdrive', P, U, 'glaze', SELF, { c: 1, dpt: 1 }, { c: 0, dpt: 1 }),
  defCard('molten-cascade', 'Molten Cascade', A, U, 'kiln', ONE, { c: 1, d: 6, h: 2, su: 20 }, { c: 1, d: 8, h: 2, su: 25 }),
  defCard('porcelain-spire', 'Porcelain Spire', S, U, 'ward', SELF, { c: 1, b: 10, su: 25 }, { c: 1, b: 14, su: 30 }),
  defCard('cobalt-lash', 'Cobalt Lash', A, U, 'strike', ONE, { c: 0, d: 5, dr: 1, k: 1 }, { c: 0, d: 7, dr: 1, k: 2 }),
  defCard('gilded-repose', 'Gilded Repose', S, U, 'ward', SELF, { c: 1, g: 7, b: 4 }, { c: 1, g: 9, b: 6 }),
  defCard('cinnabar-storm', 'Cinnabar Storm', A, U, 'kiln', ALL, { c: 1, d: 7, h: 2 }, { c: 1, d: 9, h: 2 }),
  defCard('seam-weaver', 'Seam Weaver', S, U, 'glaze', ONE, { c: 1, k: 4, dr: 1 }, { c: 1, k: 5, dr: 2 }),
  defCard('vitrify-armor', 'Vitrify Armor', P, U, 'ward', SELF, { c: 1, bpt: 4 }, { c: 1, bpt: 6 }),
  defCard('surge-conduit', 'Surge Conduit', S, U, 'kiln', SELF, { c: 0, su: 35, dr: 1 }, { c: 0, su: 45, dr: 1 }),
  defCard('crack-chain', 'Crack Chain', A, U, 'crack', ALL, { c: 1, d: 6, k: 2 }, { c: 1, d: 9, k: 3 }),
  defCard('jade-mirror', 'Jade Mirror', S, U, 'glaze', SELF, { c: 1, b: 7, g: 3, dr: 1 }, { c: 1, b: 10, g: 4, dr: 1 }),
  defCard('firing-ritual', 'Firing Ritual', S, U, 'kiln', SELF, { c: 1, e: 2, ex: true }, { c: 0, e: 2, ex: true }),
  defCard('crimson-glaze', 'Crimson Glaze', A, U, 'strike', ONE, { c: 2, d: 16, g: 4 }, { c: 2, d: 21, g: 6 }),
  defCard('kiln-harmony', 'Kiln Harmony', P, U, 'glaze', SELF, { c: 1, gpt: 2, tg: 1 }, { c: 1, gpt: 3, tg: 2 }),

  defCard('imperial-sever', 'Imperial Sever', A, R, 'sovereign', ONE, { c: 2, d: 22, k: 2 }, { c: 2, d: 28, k: 3 }),
  defCard('thousand-seams', 'Thousand Seams', A, R, 'crack', ALL, { c: 2, d: 10, h: 2, k: 2 }, { c: 2, d: 13, h: 2, k: 2 }),
  defCard('glaze-nova', 'Glaze Nova', A, R, 'kiln', ALL, { c: 2, d: 15, k: 3, ex: true }, { c: 2, d: 20, k: 4, ex: true }),
  defCard('golden-brazier', 'Golden Brazier', S, R, 'kiln', SELF, { c: 1, b: 12, g: 6, e: 1, ex: true }, { c: 1, b: 16, g: 8, e: 1, ex: true }),
  defCard('sovereign-phoenix', 'Sovereign Phoenix', A, R, 'sovereign', ALL, { c: 3, d: 20, g: 8, hl: 5, ex: true }, { c: 3, d: 26, g: 10, hl: 7, ex: true }),
  defCard('master-glaze', 'Master Glaze', P, R, 'sovereign', SELF, { c: 2, tg: 2, bpt: 4 }, { c: 2, tg: 3, bpt: 6 }),
  defCard('imperial-seal', 'Imperial Seal', P, R, 'glaze', SELF, { c: 2, shatterBonus: true }, { c: 1, shatterBonus: true }, () => 'Power: On Shatter, +1 E & +3 Gild.'),
  defCard('vault-of-shards', 'Vault of Shards', S, R, 'sovereign', SELF, { c: 1, dr: 3, b: 6 }, { c: 1, dr: 4, b: 9 }),
  defCard('dragon-kiln', 'Dragon Kiln', A, R, 'kiln', ALL, { c: 2, d: 14, su: 40, k: 2 }, { c: 2, d: 18, su: 50, k: 3 }),
  defCard('kintsugi-apotheosis', 'Golden Apotheosis', P, R, 'sovereign', SELF, { c: 2, tg: 3, gpt: 4 }, { c: 2, tg: 4, gpt: 6 }),
  defCard('empress-verdict', 'Empress Verdict', A, R, 'sovereign', ONE, { c: 2, d: 18, triggerShatterAt: 2 }, { c: 2, d: 24, triggerShatterAt: 1 }, (s) => `Shatters at ${s.triggerShatterAt}+ Crack.`),
  defCard('celestial-brush', 'Celestial Brush', S, R, 'glaze', SELF, { c: 1, dr: 3, e: 1, ex: true }, { c: 0, dr: 3, e: 1, ex: true }),
  defCard('aegis-of-gold', 'Aegis of Gold', S, R, 'ward', SELF, { c: 2, b: 18, g: 10 }, { c: 2, b: 24, g: 14 }),
  defCard('cinnabar-cataclysm', 'Cinnabar Cataclysm', A, R, 'strike', ONE, { c: 2, d: 12, h: 3, ex: true }, { c: 2, d: 15, h: 3, ex: true }),
  defCard('eternal-firing', 'Eternal Firing', P, R, 'kiln', SELF, { c: 1, dpt: 1, tg: 1 }, { c: 1, dpt: 1, tg: 2 }),
  defCard('fracture-singularity', 'Rupture Nova', S, R, 'crack', ALL, { c: 1, k: 5, w: 2, ex: true }, { c: 0, k: 6, w: 2, ex: true }),
]);

export function describeCardSpec(s, dmgText) {
  const parts = [];
  if (s.type === 'attack' && !s.damageFromArmor) parts.push(`Deal ${dmgText} dmg${s.hits > 1 ? ` ${s.hits}x` : ''}${s.target === 'all' ? ' to ALL' : ''}.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.gild) parts.push(`+${s.gild} Gild.`);
  if (s.crack) parts.push(`${s.crack} Crack${s.target === 'all' && s.type !== 'attack' ? ' ALL' : ''}.`);
  if (s.weak) parts.push(`${s.weak} Weak.`);
  if (s.energy) parts.push(`+${s.energy} E.`);
  if (s.draw) parts.push(`Draw ${s.draw}.`);
  if (s.heal) parts.push(`Heal ${s.heal}.`);
  if (s.surge) parts.push(`+${s.surge}% Surge.`);
  if (s.temperGain) parts.push(`Power: +${s.temperGain} Temper.`);
  if (s.gildPerTurn) parts.push(`Power: +${s.gildPerTurn} Gild/turn.`);
  if (s.crackPerTurn) parts.push(`Power: +${s.crackPerTurn} Crack/turn.`);
  if (s.blockPerTurn) parts.push(`Power: +${s.blockPerTurn} Block/turn.`);
  if (s.drawPerTurn) parts.push(`Power: +${s.drawPerTurn} Draw/turn.`);
  if (s.customText) parts.push(s.customText(s, dmgText));
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function createCardInstance(cardId, uid, upgraded = false, seal = null) {
  if (!CARD_CATALOG[cardId]) throw new Error(`Unknown card id: ${cardId}`);
  return { uid, id: cardId, upgraded, seal: seal || null };
}

export function getCardSpec(card) {
  const def = CARD_CATALOG[card.id];
  const stats = card.upgraded ? def.upgraded : def.base;
  return { ...def, ...stats, seal: card.seal || null, displayName: card.upgraded ? `${def.name}+` : def.name };
}

export function getRewardPoolIds(rarity) {
  return Object.values(CARD_CATALOG).filter((c) => c.rarity === rarity).map((c) => c.id);
}
