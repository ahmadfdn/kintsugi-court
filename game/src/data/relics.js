// Fourteen original artisan relics with bespoke SVG glyph keys and exact combat hooks.

export const RELIC_CATALOG = {
  'kiln-seal': { id: 'kiln-seal', name: 'Imperial Kiln Seal', rarity: 'starter', glyph: 'seal', color: '#e5b84b', desc: 'Start each battle with 4 Gild and +2 Block.' },
  'golden-brush': { id: 'golden-brush', name: 'Golden Calligraphy Brush', rarity: 'common', glyph: 'brush', color: '#f2c95d', desc: 'Every 4th Attack played in a battle deals +5 bonus damage.' },
  'porcelain-mask': { id: 'porcelain-mask', name: 'Cracked Porcelain Mask', rarity: 'common', glyph: 'mask', color: '#6ba4ff', desc: 'At start of combat, apply 2 Crack to ALL enemies.' },
  'cracked-bell': { id: 'cracked-bell', name: 'Resonant Cracked Bell', rarity: 'uncommon', glyph: 'bell', color: '#f2c95d', desc: 'Shatter bursts deal +5 bonus damage (15 total).' },
  'jade-teacup': { id: 'jade-teacup', name: 'Celadon Teacup', rarity: 'common', glyph: 'cup', color: '#4ed1a1', desc: 'Heal 4 HP at the end of every victorious combat.' },
  'cinnabar-stamp': { id: 'cinnabar-stamp', name: 'Cinnabar Maker Stamp', rarity: 'uncommon', glyph: 'stamp', color: '#ff7056', desc: 'Start every battle with +1 Temper.' },
  'artisan-loupe': { id: 'artisan-loupe', name: 'Artisan Brass Loupe', rarity: 'uncommon', glyph: 'loupe', color: '#f2c95d', desc: 'Draw 1 extra card on Turn 1 of every combat.' },
  'velvet-cushion': { id: 'velvet-cushion', name: 'Indigo Silk Cushion', rarity: 'common', glyph: 'cushion', color: '#7ea8ff', desc: 'Gain +7 Max HP immediately upon claiming.' },
  'cobalt-compass': { id: 'cobalt-compass', name: 'Cobalt Kiln Compass', rarity: 'rare', glyph: 'compass', color: '#6ba4ff', desc: '+1 Energy on Turn 1 of every combat.' },
  'ember-tongs': { id: 'ember-tongs', name: 'Molten Ember Tongs', rarity: 'uncommon', glyph: 'tongs', color: '#ff7056', desc: 'Whenever you trigger Shatter, gain 3 Block.' },
  'gilded-abacus': { id: 'gilded-abacus', name: 'Gilded Counting Abacus', rarity: 'common', glyph: 'abacus', color: '#e5b84b', desc: 'Earn +20% bonus Gold from all victorious battles.' },
  'sovereign-shard': { id: 'sovereign-shard', name: 'Sovereign Crown Shard', rarity: 'rare', glyph: 'crown', color: '#ffe07d', desc: 'Whenever you gain Gild, also gain 2 Block.' },
  'vermilion-tassel': { id: 'vermilion-tassel', name: 'Vermilion Flow Tassel', rarity: 'uncommon', glyph: 'seal', color: '#ff7056', desc: 'Once per turn, playing your 4th card grants +1 Energy.' },
  'porcelain-hourglass': { id: 'porcelain-hourglass', name: 'Porcelain Kiln Hourglass', rarity: 'rare', glyph: 'bell', color: '#4ed1a1', desc: 'At combat start, brew 1 Glaze Phial if a slot is empty.' },
};

export function getObtainableRelicIds(ownedRelicIds) {
  const owned = new Set(ownedRelicIds);
  return Object.keys(RELIC_CATALOG).filter((id) => id !== 'kiln-seal' && !owned.has(id));
}
