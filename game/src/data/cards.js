// Original 42-card catalog across Fracture, Gild, and Kiln Flow archetypes with upgrades.

export const STARTER_DECK_IDS = [
  'brush-strike', 'brush-strike', 'brush-strike', 'brush-strike',
  'lacquer-ward', 'lacquer-ward', 'lacquer-ward', 'lacquer-ward',
  'hairline-split', 'gold-dusting',
];

export const CARD_CATALOG = {
  'brush-strike': { id: 'brush-strike', name: 'Brush Strike', type: 'attack', rarity: 'starter', art: 'card-strike', target: 'single', base: { cost: 1, damage: 6 }, upgraded: { cost: 1, damage: 9 }, describe: (s, d) => `Deal ${d} damage.` },
  'lacquer-ward': { id: 'lacquer-ward', name: 'Lacquer Ward', type: 'skill', rarity: 'starter', art: 'card-ward', target: 'self', base: { cost: 1, block: 5 }, upgraded: { cost: 1, block: 8 }, describe: (s) => `Gain ${s.block} Block.` },
  'hairline-split': { id: 'hairline-split', name: 'Hairline Split', type: 'attack', rarity: 'starter', art: 'card-crack', target: 'single', base: { cost: 1, damage: 5, crack: 2 }, upgraded: { cost: 1, damage: 7, crack: 3 }, describe: (s, d) => `Deal ${d} dmg. Apply ${s.crack} Crack.` },
  'gold-dusting': { id: 'gold-dusting', name: 'Gold Dusting', type: 'skill', rarity: 'starter', art: 'card-glaze', target: 'self', base: { cost: 1, block: 4, gild: 3 }, upgraded: { cost: 1, block: 6, gild: 4 }, describe: (s) => `Gain ${s.block} Block and ${s.gild} Gild.` },

  'faultline-cut': { id: 'faultline-cut', name: 'Faultline Cut', type: 'attack', rarity: 'common', art: 'card-crack', target: 'single', base: { cost: 1, damage: 7, crack: 2 }, upgraded: { cost: 1, damage: 10, crack: 3 }, describe: (s, d) => `Deal ${d} dmg. Apply ${s.crack} Crack.` },
  'kiln-hammer': { id: 'kiln-hammer', name: 'Kiln Hammer', type: 'attack', rarity: 'common', art: 'card-crack', target: 'single', base: { cost: 2, damage: 12, crackBonusMult: 2 }, upgraded: { cost: 2, damage: 16, crackBonusMult: 2 }, describe: (s, d) => `Deal ${d} dmg. Crack bonus is doubled.` },
  'cinnabar-sweep': { id: 'cinnabar-sweep', name: 'Cinnabar Sweep', type: 'attack', rarity: 'common', art: 'card-strike', target: 'all', base: { cost: 1, damage: 6, crack: 1 }, upgraded: { cost: 1, damage: 9, crack: 2 }, describe: (s, d) => `Deal ${d} dmg & ${s.crack} Crack to ALL.` },
  'shard-barrage': { id: 'shard-barrage', name: 'Shard Barrage', type: 'attack', rarity: 'common', art: 'card-crack', target: 'single', base: { cost: 1, damage: 3, hits: 3 }, upgraded: { cost: 1, damage: 4, hits: 3 }, describe: (s, d) => `Deal ${d} dmg ${s.hits} times.` },
  'celadon-stroke': { id: 'celadon-stroke', name: 'Celadon Stroke', type: 'attack', rarity: 'common', art: 'card-glaze', target: 'single', base: { cost: 0, damage: 4, draw: 1 }, upgraded: { cost: 0, damage: 6, draw: 1 }, describe: (s, d) => `Deal ${d} dmg. Draw ${s.draw} card.` },
  'cinnabar-needle': { id: 'cinnabar-needle', name: 'Cinnabar Needle', type: 'attack', rarity: 'common', art: 'card-strike', target: 'single', base: { cost: 0, damage: 3, crack: 2 }, upgraded: { cost: 0, damage: 5, crack: 3 }, describe: (s, d) => `Deal ${d} dmg. Apply ${s.crack} Crack.` },
  'ceramic-lance': { id: 'ceramic-lance', name: 'Ceramic Lance', type: 'attack', rarity: 'common', art: 'card-strike', target: 'single', base: { cost: 1, damage: 9, ignoreBlock: true }, upgraded: { cost: 1, damage: 13, ignoreBlock: true }, describe: (s, d) => `Deal ${d} dmg, piercing Block.` },
  'molten-aegis': { id: 'molten-aegis', name: 'Molten Aegis', type: 'skill', rarity: 'common', art: 'card-ward', target: 'self', base: { cost: 1, block: 7, gild: 3 }, upgraded: { cost: 1, block: 10, gild: 4 }, describe: (s) => `Gain ${s.block} Block and ${s.gild} Gild.` },
  'porcelain-wall': { id: 'porcelain-wall', name: 'Porcelain Wall', type: 'skill', rarity: 'common', art: 'card-ward', target: 'self', base: { cost: 2, block: 14, gild: 4 }, upgraded: { cost: 2, block: 19, gild: 5 }, describe: (s) => `Gain ${s.block} Block and ${s.gild} Gild.` },
  'glaze-shift': { id: 'glaze-shift', name: 'Glaze Shift', type: 'skill', rarity: 'common', art: 'card-glaze', target: 'self', base: { cost: 1, block: 6, draw: 1 }, upgraded: { cost: 1, block: 9, draw: 1 }, describe: (s) => `Gain ${s.block} Block. Draw ${s.draw} card.` },
  'seam-stress': { id: 'seam-stress', name: 'Seam Stress', type: 'skill', rarity: 'common', art: 'card-crack', target: 'single', base: { cost: 0, crack: 3, weak: 1 }, upgraded: { cost: 0, crack: 4, weak: 2 }, describe: (s) => `Apply ${s.crack} Crack & ${s.weak} Weak.` },
  'ember-polish': { id: 'ember-polish', name: 'Ember Polish', type: 'skill', rarity: 'common', art: 'card-kiln', target: 'self', base: { cost: 0, energy: 1, gild: 2, exhaust: true }, upgraded: { cost: 0, energy: 2, gild: 2, exhaust: true }, describe: (s) => `+${s.energy} Energy & ${s.gild} Gild. Exhaust.` },
  'ink-whirl': { id: 'ink-whirl', name: 'Ink Whirl', type: 'skill', rarity: 'common', art: 'card-glaze', target: 'self', base: { cost: 0, block: 3, draw: 1, flowBonusDraw: 1 }, upgraded: { cost: 0, block: 5, draw: 1, flowBonusDraw: 1 }, describe: (s) => `Gain ${s.block} Block. Draw 1 (2 on Flow 3+).` },

  'kiln-flare': { id: 'kiln-flare', name: 'Kiln Flare', type: 'attack', rarity: 'uncommon', art: 'card-kiln', target: 'all', base: { cost: 2, damage: 13, crack: 2 }, upgraded: { cost: 2, damage: 17, crack: 3 }, describe: (s, d) => `Deal ${d} dmg & ${s.crack} Crack to ALL.` },
  'kiln-cleave': { id: 'kiln-cleave', name: 'Kiln Cleave', type: 'attack', rarity: 'uncommon', art: 'card-strike', target: 'single', base: { cost: 2, damage: 14, bonusIfCrack: 6 }, upgraded: { cost: 2, damage: 18, bonusIfCrack: 9 }, describe: (s, d) => `Deal ${d} dmg (+${s.bonusIfCrack} if 3+ Crack).` },
  'seam-burst': { id: 'seam-burst', name: 'Seam Burst', type: 'attack', rarity: 'uncommon', art: 'card-crack', target: 'single', base: { cost: 1, damage: 8, triggerShatterAt: 3 }, upgraded: { cost: 1, damage: 11, triggerShatterAt: 2 }, describe: (s, d) => `Deal ${d} dmg. Shatters at ${s.triggerShatterAt}+ Crack.` },
  'kintsugi-rebuke': { id: 'kintsugi-rebuke', name: 'Kintsugi Rebuke', type: 'attack', rarity: 'uncommon', art: 'card-ward', target: 'single', base: { cost: 1, damageFromArmor: true, block: 3 }, upgraded: { cost: 1, damageFromArmor: true, block: 6 }, describe: (s, d) => `+${s.block} Block. Deal Block+Gild (${d}) dmg.` },
  'gold-vein-lash': { id: 'gold-vein-lash', name: 'Gold Vein Lash', type: 'attack', rarity: 'uncommon', art: 'card-strike', target: 'single', base: { cost: 1, damage: 8, drawOnShatter: 2 }, upgraded: { cost: 1, damage: 11, drawOnShatter: 2, energyOnShatter: 1 }, describe: (s, d) => s.energyOnShatter ? `Deal ${d} dmg. Shatter: Draw 2, +1 E.` : `Deal ${d} dmg. On Shatter, Draw 2.` },
  'gilded-counter': { id: 'gilded-counter', name: 'Gilded Counter', type: 'attack', rarity: 'uncommon', art: 'card-ward', target: 'single', base: { cost: 1, damage: 7, addGildToDamage: true }, upgraded: { cost: 1, damage: 10, addGildToDamage: true }, describe: (s, d) => `Deal ${d} dmg (+current Gild).` },
  'gold-leaf-parry': { id: 'gold-leaf-parry', name: 'Gold Leaf Parry', type: 'skill', rarity: 'uncommon', art: 'card-ward', target: 'single', base: { cost: 1, block: 8, energyIfAttack: 1 }, upgraded: { cost: 1, block: 11, energyIfAttack: 1 }, describe: (s) => `Gain ${s.block} Block. +1 Energy if foe attacks.` },
  'lacquer-bastion': { id: 'lacquer-bastion', name: 'Lacquer Bastion', type: 'skill', rarity: 'uncommon', art: 'card-ward', target: 'self', base: { cost: 2, block: 16, gild: 5 }, upgraded: { cost: 2, block: 21, gild: 7 }, describe: (s) => `Gain ${s.block} Block and ${s.gild} Gild.` },
  'fracture-echo': { id: 'fracture-echo', name: 'Fracture Echo', type: 'skill', rarity: 'uncommon', art: 'card-crack', target: 'single', base: { cost: 1, doubleCrack: true, exhaust: true }, upgraded: { cost: 0, doubleCrack: true, exhaust: true }, describe: () => `Double target Crack & Shatter. Exhaust.` },
  'kintsugi-mending': { id: 'kintsugi-mending', name: 'Kintsugi Mending', type: 'skill', rarity: 'uncommon', art: 'card-glaze', target: 'self', base: { cost: 1, heal: 5, gild: 4, exhaust: true }, upgraded: { cost: 1, heal: 8, gild: 6, exhaust: true }, describe: (s) => `Heal ${s.heal} HP & gain ${s.gild} Gild. Exhaust.` },
  'brushwork': { id: 'brushwork', name: 'Brushwork', type: 'skill', rarity: 'uncommon', art: 'card-glaze', target: 'self', base: { cost: 1, draw: 2, flowEnergyThreshold: 3 }, upgraded: { cost: 0, draw: 2, flowEnergyThreshold: 3 }, describe: () => `Draw 2 cards. Flow 3+: +1 Energy.` },
  'gilded-vessel': { id: 'gilded-vessel', name: 'Gilded Vessel', type: 'skill', rarity: 'uncommon', art: 'card-ward', target: 'self', base: { cost: 1, block: 5, gild: 6 }, upgraded: { cost: 1, block: 7, gild: 8 }, describe: (s) => `Gain ${s.block} Block and ${s.gild} Gild.` },
  'ceramic-tempest': { id: 'ceramic-tempest', name: 'Ceramic Tempest', type: 'skill', rarity: 'uncommon', art: 'card-crack', target: 'all', base: { cost: 1, crack: 3, weak: 1, exhaust: true }, upgraded: { cost: 1, crack: 4, weak: 2, exhaust: true }, describe: (s) => `${s.crack} Crack & ${s.weak} Weak to ALL. Exhaust.` },
  'kiln-stance': { id: 'kiln-stance', name: 'Kiln Stance', type: 'power', rarity: 'uncommon', art: 'card-kiln', target: 'self', base: { cost: 1, temperGain: 2 }, upgraded: { cost: 1, temperGain: 3 }, describe: (s) => `Power: Gain +${s.temperGain} Temper.` },
  'gilded-mantle': { id: 'gilded-mantle', name: 'Gilded Mantle', type: 'power', rarity: 'uncommon', art: 'card-ward', target: 'self', base: { cost: 1, gildPerTurn: 3 }, upgraded: { cost: 1, gildPerTurn: 4 }, describe: (s) => `Power: +${s.gildPerTurn} Gild each turn.` },
  'rupture-resonance': { id: 'rupture-resonance', name: 'Rupture Resonance', type: 'power', rarity: 'uncommon', art: 'card-crack', target: 'self', base: { cost: 1, crackPerTurn: 1 }, upgraded: { cost: 0, crackPerTurn: 1 }, describe: (s) => `Power: +${s.crackPerTurn} Crack to ALL each turn.` },
  'kiln-overdrive': { id: 'kiln-overdrive', name: 'Kiln Overdrive', type: 'power', rarity: 'uncommon', art: 'card-glaze', target: 'self', base: { cost: 1, drawPerTurn: 1 }, upgraded: { cost: 0, drawPerTurn: 1 }, describe: (s) => `Power: Draw +${s.drawPerTurn} card each turn.` },

  'imperial-sever': { id: 'imperial-sever', name: 'Imperial Sever', type: 'attack', rarity: 'rare', art: 'card-sovereign', target: 'single', base: { cost: 2, damage: 22, crack: 2 }, upgraded: { cost: 2, damage: 28, crack: 3 }, describe: (s, d) => `Deal ${d} dmg. Apply ${s.crack} Crack.` },
  'thousand-seams': { id: 'thousand-seams', name: 'Thousand Seams', type: 'attack', rarity: 'rare', art: 'card-crack', target: 'all', base: { cost: 2, damage: 10, hits: 2, crack: 2 }, upgraded: { cost: 2, damage: 13, hits: 2, crack: 2 }, describe: (s, d) => `Deal ${d} dmg twice & ${s.crack} Crack to ALL.` },
  'glaze-nova': { id: 'glaze-nova', name: 'Glaze Nova', type: 'attack', rarity: 'rare', art: 'card-kiln', target: 'all', base: { cost: 2, damage: 15, crack: 3, exhaust: true }, upgraded: { cost: 2, damage: 20, crack: 4, exhaust: true }, describe: (s, d) => `Deal ${d} dmg & ${s.crack} Crack ALL. Exhaust.` },
  'golden-brazier': { id: 'golden-brazier', name: 'Golden Brazier', type: 'skill', rarity: 'rare', art: 'card-kiln', target: 'self', base: { cost: 1, block: 12, gild: 6, energy: 1, exhaust: true }, upgraded: { cost: 1, block: 16, gild: 8, energy: 1, exhaust: true }, describe: (s) => `${s.block} Block, ${s.gild} Gild, +1 E. Exhaust.` },
  'sovereign-phoenix': { id: 'sovereign-phoenix', name: 'Sovereign Phoenix', type: 'attack', rarity: 'rare', art: 'card-sovereign', target: 'all', base: { cost: 3, damage: 20, gild: 8, heal: 5, exhaust: true }, upgraded: { cost: 3, damage: 26, gild: 10, heal: 7, exhaust: true }, describe: (s, d) => `${d} dmg ALL, +${s.gild} Gild, Heal ${s.heal}. Exhaust.` },
  'master-glaze': { id: 'master-glaze', name: 'Master Glaze', type: 'power', rarity: 'rare', art: 'card-sovereign', target: 'self', base: { cost: 2, temperGain: 2, blockPerTurn: 4 }, upgraded: { cost: 2, temperGain: 3, blockPerTurn: 6 }, describe: (s) => `Power: +${s.temperGain} Temper & +${s.blockPerTurn} Block/turn.` },
  'imperial-seal': { id: 'imperial-seal', name: 'Imperial Seal', type: 'power', rarity: 'rare', art: 'card-glaze', target: 'self', base: { cost: 2, shatterBonus: true }, upgraded: { cost: 1, shatterBonus: true }, describe: () => `Power: On Shatter, +1 Energy & +3 Gild.` },
  'vault-of-shards': { id: 'vault-of-shards', name: 'Vault of Shards', type: 'skill', rarity: 'rare', art: 'card-sovereign', target: 'self', base: { cost: 1, draw: 3, block: 6 }, upgraded: { cost: 1, draw: 4, block: 9 }, describe: (s) => `Gain ${s.block} Block. Draw ${s.draw} cards.` },
};

export function createCardInstance(cardId, uid, upgraded = false) {
  const def = CARD_CATALOG[cardId];
  if (!def) throw new Error(`Unknown card id: ${cardId}`);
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
