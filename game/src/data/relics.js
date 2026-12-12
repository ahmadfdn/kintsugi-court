// Twelve original artisan relics with bespoke SVG emblem keys and exact mechanical hooks.

export const RELIC_CATALOG = {
  'kiln-seal': {
    id: 'kiln-seal',
    name: 'Imperial Kiln Seal',
    rarity: 'starter',
    glyph: 'seal',
    color: '#d4a138',
    desc: 'Start each battle with 4 Gild and +2 Block.',
  },
  'golden-brush': {
    id: 'golden-brush',
    name: 'Golden Calligraphy Brush',
    rarity: 'common',
    glyph: 'brush',
    color: '#e5b84b',
    desc: 'Every 4th Attack played in a battle deals +5 bonus damage.',
  },
  'porcelain-mask': {
    id: 'porcelain-mask',
    name: 'Cracked Porcelain Mask',
    rarity: 'common',
    glyph: 'mask',
    color: '#31579a',
    desc: 'At start of combat, apply 2 Crack to ALL enemies.',
  },
  'cracked-bell': {
    id: 'cracked-bell',
    name: 'Resonant Cracked Bell',
    rarity: 'uncommon',
    glyph: 'bell',
    color: '#d4a138',
    desc: 'Shatter bursts deal +5 bonus damage (15 total).',
  },
  'jade-teacup': {
    id: 'jade-teacup',
    name: 'Celadon Teacup',
    rarity: 'common',
    glyph: 'cup',
    color: '#2d8a6e',
    desc: 'Heal 4 HP at the end of every victorious combat.',
  },
  'cinnabar-stamp': {
    id: 'cinnabar-stamp',
    name: 'Cinnabar Maker Stamp',
    rarity: 'uncommon',
    glyph: 'stamp',
    color: '#c8422b',
    desc: 'Start every battle with +1 Temper.',
  },
  'artisan-loupe': {
    id: 'artisan-loupe',
    name: 'Artisan Brass Loupe',
    rarity: 'uncommon',
    glyph: 'loupe',
    color: '#e5b84b',
    desc: 'Draw 1 extra card on Turn 1 of every combat.',
  },
  'velvet-cushion': {
    id: 'velvet-cushion',
    name: 'Indigo Silk Cushion',
    rarity: 'common',
    glyph: 'cushion',
    color: '#31579a',
    desc: 'Gain +7 Max HP immediately upon claiming.',
  },
  'cobalt-compass': {
    id: 'cobalt-compass',
    name: 'Cobalt Kiln Compass',
    rarity: 'rare',
    glyph: 'compass',
    color: '#254a8a',
    desc: '+1 Max Energy on Turn 1 of every combat.',
  },
  'ember-tongs': {
    id: 'ember-tongs',
    name: 'Molten Ember Tongs',
    rarity: 'uncommon',
    glyph: 'tongs',
    color: '#c8422b',
    desc: 'Whenever you trigger Shatter, gain 3 Block.',
  },
  'gilded-abacus': {
    id: 'gilded-abacus',
    name: 'Gilded Counting Abacus',
    rarity: 'common',
    glyph: 'abacus',
    color: '#d4a138',
    desc: 'Earn +20% bonus Gold from all victorious battles.',
  },
  'sovereign-shard': {
    id: 'sovereign-shard',
    name: 'Sovereign Crown Shard',
    rarity: 'rare',
    glyph: 'crown',
    color: '#f2c95d',
    desc: 'Whenever you gain Gild, also gain 2 Block.',
  },
};

export function getObtainableRelicIds(ownedRelicIds) {
  const owned = new Set(ownedRelicIds);
  return Object.keys(RELIC_CATALOG).filter(
    (id) => id !== 'kiln-seal' && !owned.has(id)
  );
}
