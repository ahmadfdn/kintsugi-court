// Seventy-six original cards across Fracture, Gild, Flow, and Surge archetypes (+ upgrades).

export const STARTER_DECK_IDS = [
  'brush-strike', 'brush-strike', 'brush-strike', 'brush-strike',
  'lacquer-ward', 'lacquer-ward', 'lacquer-ward', 'lacquer-ward',
  'hairline-split', 'gold-dusting',
];

const A = 'attack', S = 'skill', P = 'power';
const ST = 'starter', C = 'common', U = 'uncommon', R = 'rare';
const ONE = 'single', SELF = 'self', ALL = 'all';

function defCard(id, name, type, rarity, art, target, base, upgraded, customText = null) {
  return [id, { id, name, type, rarity, art: `card-${art}`, target, base, upgraded, customText }];
}

export const CARD_CATALOG = Object.fromEntries([
  defCard('brush-strike', 'Brush Strike', A, ST, 'strike', ONE, { cost: 1, damage: 6 }, { cost: 1, damage: 9 }),
  defCard('lacquer-ward', 'Lacquer Ward', S, ST, 'ward', SELF, { cost: 1, block: 5 }, { cost: 1, block: 8 }),
  defCard('hairline-split', 'Hairline Split', A, ST, 'crack', ONE, { cost: 1, damage: 5, crack: 2 }, { cost: 1, damage: 7, crack: 3 }),
  defCard('gold-dusting', 'Gold Dusting', S, ST, 'glaze', SELF, { cost: 1, block: 4, gild: 3 }, { cost: 1, block: 6, gild: 4 }),

  defCard('faultline-cut', 'Faultline Cut', A, C, 'crack', ONE, { cost: 1, damage: 7, crack: 2 }, { cost: 1, damage: 10, crack: 3 }),
  defCard('kiln-hammer', 'Kiln Hammer', A, C, 'crack', ONE, { cost: 2, damage: 12, crackBonusMult: 2 }, { cost: 2, damage: 16, crackBonusMult: 2 }, () => 'Crack bonus is doubled.'),
  defCard('cinnabar-sweep', 'Cinnabar Sweep', A, C, 'strike', ALL, { cost: 1, damage: 6, crack: 1 }, { cost: 1, damage: 9, crack: 2 }),
  defCard('shard-barrage', 'Shard Barrage', A, C, 'crack', ONE, { cost: 1, damage: 3, hits: 3 }, { cost: 1, damage: 4, hits: 3 }),
  defCard('celadon-stroke', 'Celadon Stroke', A, C, 'glaze', ONE, { cost: 0, damage: 4, draw: 1 }, { cost: 0, damage: 6, draw: 1 }),
  defCard('cinnabar-needle', 'Cinnabar Needle', A, C, 'strike', ONE, { cost: 0, damage: 3, crack: 2 }, { cost: 0, damage: 5, crack: 3 }),
  defCard('ceramic-lance', 'Ceramic Lance', A, C, 'strike', ONE, { cost: 1, damage: 9, ignoreBlock: true }, { cost: 1, damage: 13, ignoreBlock: true }, () => 'Pierces Block.'),
  defCard('molten-aegis', 'Molten Aegis', S, C, 'ward', SELF, { cost: 1, block: 7, gild: 3 }, { cost: 1, block: 10, gild: 4 }),
  defCard('porcelain-wall', 'Porcelain Wall', S, C, 'ward', SELF, { cost: 2, block: 14, gild: 4 }, { cost: 2, block: 19, gild: 5 }),
  defCard('glaze-shift', 'Glaze Shift', S, C, 'glaze', SELF, { cost: 1, block: 6, draw: 1 }, { cost: 1, block: 9, draw: 1 }),
  defCard('seam-stress', 'Seam Stress', S, C, 'crack', ONE, { cost: 0, crack: 3, weak: 1 }, { cost: 0, crack: 4, weak: 2 }),
  defCard('ember-polish', 'Ember Polish', S, C, 'kiln', SELF, { cost: 0, energy: 1, gild: 2, exhaust: true }, { cost: 0, energy: 2, gild: 2, exhaust: true }),
  defCard('ink-whirl', 'Ink Whirl', S, C, 'glaze', SELF, { cost: 0, block: 3, draw: 1, flowBonusDraw: 1 }, { cost: 0, block: 5, draw: 1, flowBonusDraw: 1 }, () => 'Flow 3+: +1 Draw.'),
  defCard('glaze-slash', 'Glaze Slash', A, C, 'strike', ONE, { cost: 1, damage: 7, block: 3 }, { cost: 1, damage: 10, block: 5 }),
  defCard('kiln-spark', 'Kiln Spark', A, C, 'kiln', ONE, { cost: 0, damage: 4, surge: 15 }, { cost: 0, damage: 6, surge: 20 }),
  defCard('cobalt-brace', 'Cobalt Brace', S, C, 'ward', SELF, { cost: 1, block: 8, surge: 15 }, { cost: 1, block: 11, surge: 20 }),
  defCard('fissure-tap', 'Fissure Tap', A, C, 'crack', ONE, { cost: 1, damage: 5, crack: 3 }, { cost: 1, damage: 7, crack: 4 }),
  defCard('gold-rim', 'Gold Rim', S, C, 'ward', SELF, { cost: 1, gild: 5, draw: 1 }, { cost: 1, gild: 7, draw: 1 }),
  defCard('ember-sweep', 'Ember Sweep', A, C, 'kiln', ALL, { cost: 1, damage: 5, surge: 15 }, { cost: 1, damage: 8, surge: 20 }),
  defCard('ceramic-feint', 'Ceramic Feint', S, C, 'glaze', ONE, { cost: 1, block: 6, crack: 2 }, { cost: 1, block: 8, crack: 3 }),
  defCard('tempered-blow', 'Tempered Blow', A, C, 'strike', ONE, { cost: 1, damage: 8, temperTemp: 1 }, { cost: 1, damage: 11, temperTemp: 2 }, (s) => `+${s.temperTemp} Temper.`),
  defCard('kiln-draft', 'Kiln Draft', S, C, 'glaze', SELF, { cost: 1, draw: 2, surge: 15 }, { cost: 1, draw: 3, surge: 20 }),
  defCard('shard-toss', 'Shard Toss', A, C, 'crack', ALL, { cost: 0, damage: 3, crack: 1 }, { cost: 0, damage: 5, crack: 2 }),
  defCard('ward-of-clay', 'Ward of Clay', S, C, 'ward', SELF, { cost: 0, block: 4, gild: 1 }, { cost: 0, block: 6, gild: 2 }),
  defCard('stoked-edge', 'Stoked Edge', A, C, 'kiln', ONE, { cost: 1, damage: 9, weak: 1 }, { cost: 1, damage: 12, weak: 1 }),
  defCard('brush-parry', 'Brush Parry', S, C, 'glaze', SELF, { cost: 1, block: 7, temperTemp: 1 }, { cost: 1, block: 10, temperTemp: 1 }, (s) => `+${s.temperTemp} Temper.`),

  defCard('kiln-flare', 'Kiln Flare', A, U, 'kiln', ALL, { cost: 2, damage: 13, crack: 2 }, { cost: 2, damage: 17, crack: 3 }),
  defCard('kiln-cleave', 'Kiln Cleave', A, U, 'strike', ONE, { cost: 2, damage: 14, bonusIfCrack: 6 }, { cost: 2, damage: 18, bonusIfCrack: 9 }, (s) => `+${s.bonusIfCrack} if 3+ Crack.`),
  defCard('seam-burst', 'Seam Burst', A, U, 'crack', ONE, { cost: 1, damage: 8, triggerShatterAt: 3 }, { cost: 1, damage: 11, triggerShatterAt: 2 }, (s) => `Shatters at ${s.triggerShatterAt}+ Crack.`),
  defCard('kintsugi-rebuke', 'Kintsugi Rebuke', A, U, 'ward', ONE, { cost: 1, damageFromArmor: true, block: 3 }, { cost: 1, damageFromArmor: true, block: 6 }, (_s, d) => `Deals Block+Gild (${d}).`),
  defCard('gold-vein-lash', 'Gold Vein Lash', A, U, 'strike', ONE, { cost: 1, damage: 8, drawOnShatter: 2 }, { cost: 1, damage: 11, drawOnShatter: 2, energyOnShatter: 1 }, (s) => s.energyOnShatter ? 'Shatter: Draw 2, +1 E.' : 'Shatter: Draw 2.'),
  defCard('gilded-counter', 'Gilded Counter', A, U, 'ward', ONE, { cost: 1, damage: 7, addGildToDamage: true }, { cost: 1, damage: 10, addGildToDamage: true }, () => '+current Gild dmg.'),
  defCard('gold-leaf-parry', 'Gold Leaf Parry', S, U, 'ward', ONE, { cost: 1, block: 8, energyIfAttack: 1 }, { cost: 1, block: 11, energyIfAttack: 1 }, () => '+1 E if foe attacks.'),
  defCard('lacquer-bastion', 'Lacquer Bastion', S, U, 'ward', SELF, { cost: 2, block: 16, gild: 5 }, { cost: 2, block: 21, gild: 7 }),
  defCard('fracture-echo', 'Fracture Echo', S, U, 'crack', ONE, { cost: 1, doubleCrack: true, exhaust: true }, { cost: 0, doubleCrack: true, exhaust: true }, () => 'Double Crack & Shatter.'),
  defCard('kintsugi-mending', 'Kintsugi Mending', S, U, 'glaze', SELF, { cost: 1, heal: 5, gild: 4, exhaust: true }, { cost: 1, heal: 8, gild: 6, exhaust: true }),
  defCard('brushwork', 'Brushwork', S, U, 'glaze', SELF, { cost: 1, draw: 2, flowEnergyThreshold: 3 }, { cost: 0, draw: 2, flowEnergyThreshold: 3 }, () => 'Flow 3+: +1 Energy.'),
  defCard('gilded-vessel', 'Gilded Vessel', S, U, 'ward', SELF, { cost: 1, block: 5, gild: 6 }, { cost: 1, block: 7, gild: 8 }),
  defCard('ceramic-tempest', 'Ceramic Tempest', S, U, 'crack', ALL, { cost: 1, crack: 3, weak: 1, exhaust: true }, { cost: 1, crack: 4, weak: 2, exhaust: true }),
  defCard('kiln-stance', 'Kiln Stance', P, U, 'kiln', SELF, { cost: 1, temperGain: 2 }, { cost: 1, temperGain: 3 }),
  defCard('gilded-mantle', 'Gilded Mantle', P, U, 'ward', SELF, { cost: 1, gildPerTurn: 3 }, { cost: 1, gildPerTurn: 4 }),
  defCard('rupture-resonance', 'Rupture Resonance', P, U, 'crack', SELF, { cost: 1, crackPerTurn: 1 }, { cost: 0, crackPerTurn: 1 }),
  defCard('kiln-overdrive', 'Kiln Overdrive', P, U, 'glaze', SELF, { cost: 1, drawPerTurn: 1 }, { cost: 0, drawPerTurn: 1 }),
  defCard('molten-cascade', 'Molten Cascade', A, U, 'kiln', ONE, { cost: 1, damage: 6, hits: 2, surge: 20 }, { cost: 1, damage: 8, hits: 2, surge: 25 }),
  defCard('porcelain-spire', 'Porcelain Spire', S, U, 'ward', SELF, { cost: 1, block: 10, surge: 25 }, { cost: 1, block: 14, surge: 30 }),
  defCard('cobalt-lash', 'Cobalt Lash', A, U, 'strike', ONE, { cost: 0, damage: 5, draw: 1, crack: 1 }, { cost: 0, damage: 7, draw: 1, crack: 2 }),
  defCard('gilded-repose', 'Gilded Repose', S, U, 'ward', SELF, { cost: 1, gild: 7, block: 4 }, { cost: 1, gild: 9, block: 6 }),
  defCard('cinnabar-storm', 'Cinnabar Storm', A, U, 'kiln', ALL, { cost: 1, damage: 7, hits: 2 }, { cost: 1, damage: 9, hits: 2 }),
  defCard('seam-weaver', 'Seam Weaver', S, U, 'glaze', ONE, { cost: 1, crack: 4, draw: 1 }, { cost: 1, crack: 5, draw: 2 }),
  defCard('vitrify-armor', 'Vitrify Armor', P, U, 'ward', SELF, { cost: 1, blockPerTurn: 4 }, { cost: 1, blockPerTurn: 6 }),
  defCard('surge-conduit', 'Surge Conduit', S, U, 'kiln', SELF, { cost: 0, surge: 35, draw: 1 }, { cost: 0, surge: 45, draw: 1 }),
  defCard('crack-chain', 'Crack Chain', A, U, 'crack', ALL, { cost: 1, damage: 6, crack: 2 }, { cost: 1, damage: 9, crack: 3 }),
  defCard('jade-mirror', 'Jade Mirror', S, U, 'glaze', SELF, { cost: 1, block: 7, gild: 3, draw: 1 }, { cost: 1, block: 10, gild: 4, draw: 1 }),
  defCard('firing-ritual', 'Firing Ritual', S, U, 'kiln', SELF, { cost: 1, energy: 2, exhaust: true }, { cost: 0, energy: 2, exhaust: true }),
  defCard('crimson-glaze', 'Crimson Glaze', A, U, 'strike', ONE, { cost: 2, damage: 16, gild: 4 }, { cost: 2, damage: 21, gild: 6 }),
  defCard('kiln-harmony', 'Kiln Harmony', P, U, 'glaze', SELF, { cost: 1, gildPerTurn: 2, temperGain: 1 }, { cost: 1, gildPerTurn: 3, temperGain: 2 }),

  defCard('imperial-sever', 'Imperial Sever', A, R, 'sovereign', ONE, { cost: 2, damage: 22, crack: 2 }, { cost: 2, damage: 28, crack: 3 }),
  defCard('thousand-seams', 'Thousand Seams', A, R, 'crack', ALL, { cost: 2, damage: 10, hits: 2, crack: 2 }, { cost: 2, damage: 13, hits: 2, crack: 2 }),
  defCard('glaze-nova', 'Glaze Nova', A, R, 'kiln', ALL, { cost: 2, damage: 15, crack: 3, exhaust: true }, { cost: 2, damage: 20, crack: 4, exhaust: true }),
  defCard('golden-brazier', 'Golden Brazier', S, R, 'kiln', SELF, { cost: 1, block: 12, gild: 6, energy: 1, exhaust: true }, { cost: 1, block: 16, gild: 8, energy: 1, exhaust: true }),
  defCard('sovereign-phoenix', 'Sovereign Phoenix', A, R, 'sovereign', ALL, { cost: 3, damage: 20, gild: 8, heal: 5, exhaust: true }, { cost: 3, damage: 26, gild: 10, heal: 7, exhaust: true }),
  defCard('master-glaze', 'Master Glaze', P, R, 'sovereign', SELF, { cost: 2, temperGain: 2, blockPerTurn: 4 }, { cost: 2, temperGain: 3, blockPerTurn: 6 }),
  defCard('imperial-seal', 'Imperial Seal', P, R, 'glaze', SELF, { cost: 2, shatterBonus: true }, { cost: 1, shatterBonus: true }, () => 'Power: On Shatter, +1 E & +3 Gild.'),
  defCard('vault-of-shards', 'Vault of Shards', S, R, 'sovereign', SELF, { cost: 1, draw: 3, block: 6 }, { cost: 1, draw: 4, block: 9 }),
  defCard('dragon-kiln', 'Dragon Kiln', A, R, 'kiln', ALL, { cost: 2, damage: 14, surge: 40, crack: 2 }, { cost: 2, damage: 18, surge: 50, crack: 3 }),
  defCard('kintsugi-apotheosis', 'Golden Apotheosis', P, R, 'sovereign', SELF, { cost: 2, temperGain: 3, gildPerTurn: 4 }, { cost: 2, temperGain: 4, gildPerTurn: 6 }),
  defCard('empress-verdict', 'Empress Verdict', A, R, 'sovereign', ONE, { cost: 2, damage: 18, triggerShatterAt: 2 }, { cost: 2, damage: 24, triggerShatterAt: 1 }, (s) => `Shatters at ${s.triggerShatterAt}+ Crack.`),
  defCard('celestial-brush', 'Celestial Brush', S, R, 'glaze', SELF, { cost: 1, draw: 3, energy: 1, exhaust: true }, { cost: 0, draw: 3, energy: 1, exhaust: true }),
  defCard('aegis-of-gold', 'Aegis of Gold', S, R, 'ward', SELF, { cost: 2, block: 18, gild: 10 }, { cost: 2, block: 24, gild: 14 }),
  defCard('cinnabar-cataclysm', 'Cinnabar Cataclysm', A, R, 'strike', ONE, { cost: 2, damage: 12, hits: 3, exhaust: true }, { cost: 2, damage: 15, hits: 3, exhaust: true }),
  defCard('eternal-firing', 'Eternal Firing', P, R, 'kiln', SELF, { cost: 1, drawPerTurn: 1, temperGain: 1 }, { cost: 1, drawPerTurn: 1, temperGain: 2 }),
  defCard('fracture-singularity', 'Rupture Nova', S, R, 'crack', ALL, { cost: 1, crack: 5, weak: 2, exhaust: true }, { cost: 0, crack: 6, weak: 2, exhaust: true }),
]);

export function describeCardSpec(s, dmgText) {
  const parts = [];
  if (s.type === 'attack' && !s.damageFromArmor) {
    const scope = s.target === 'all' ? ' to ALL' : '';
    const times = s.hits > 1 ? ` ${s.hits}x` : '';
    parts.push(`Deal ${dmgText} dmg${times}${scope}.`);
  }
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

export function createCardInstance(cardId, uid, upgraded = false) {
  if (!CARD_CATALOG[cardId]) throw new Error(`Unknown card id: ${cardId}`);
  return { uid, id: cardId, upgraded };
}

export function getCardSpec(card) {
  const def = CARD_CATALOG[card.id];
  const stats = card.upgraded ? def.upgraded : def.base;
  return { ...def, ...stats, displayName: card.upgraded ? `${def.name}+` : def.name };
}

export function getRewardPoolIds(rarity) {
  return Object.values(CARD_CATALOG).filter((c) => c.rarity === rarity).map((c) => c.id);
}
