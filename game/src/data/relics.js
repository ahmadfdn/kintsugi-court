// Twenty-four original artisan relics with bespoke glyphs and live HUD counters.

const defR = (id, name, rarity, glyph, color, desc) => [id, { id, name, rarity, glyph, color, desc }];

export const RELIC_CATALOG = Object.fromEntries([
  defR('kiln-seal', 'Imperial Kiln Seal', 'starter', 'seal', '#e5b84b', 'Start battle with 4 Gild and +2 Block.'),
  defR('golden-brush', 'Golden Calligraphy Brush', 'common', 'brush', '#f2c95d', 'Every 4th Attack in a battle deals +5 dmg.'),
  defR('porcelain-mask', 'Cracked Porcelain Mask', 'common', 'mask', '#6ba4ff', 'Start combat with 2 Crack on ALL enemies.'),
  defR('cracked-bell', 'Resonant Cracked Bell', 'uncommon', 'bell', '#f2c95d', 'Shatter bursts deal +5 bonus damage.'),
  defR('jade-teacup', 'Celadon Teacup', 'common', 'cup', '#4ed1a1', 'Heal 4 HP at the end of every victory.'),
  defR('cinnabar-stamp', 'Cinnabar Maker Stamp', 'starter', 'stamp', '#ff7056', 'Start every battle with +1 Temper.'),
  defR('artisan-loupe', 'Artisan Brass Loupe', 'starter', 'loupe', '#f2c95d', 'Draw 1 extra card on Turn 1.'),
  defR('velvet-cushion', 'Indigo Silk Cushion', 'common', 'cushion', '#7ea8ff', 'Gain +7 Max HP upon claiming.'),
  defR('cobalt-compass', 'Cobalt Kiln Compass', 'rare', 'compass', '#6ba4ff', '+1 Energy on Turn 1 of every combat.'),
  defR('ember-tongs', 'Molten Ember Tongs', 'uncommon', 'tongs', '#ff7056', 'Whenever you Shatter, gain 3 Block.'),
  defR('gilded-abacus', 'Gilded Counting Abacus', 'common', 'abacus', '#e5b84b', 'Earn +20% bonus Gold from victories.'),
  defR('sovereign-shard', 'Sovereign Crown Shard', 'rare', 'crown', '#ffe07d', 'Whenever you gain Gild, also gain 2 Block.'),
  defR('vermilion-tassel', 'Vermilion Flow Tassel', 'uncommon', 'seal', '#ff7056', 'Once/turn, playing 4th card grants +1 Energy.'),
  defR('porcelain-hourglass', 'Porcelain Kiln Hourglass', 'rare', 'bell', '#4ed1a1', 'Start combat with 1 random Glaze Phial if open.'),
  defR('kiln-bellows', 'Brass Kiln Bellows', 'common', 'tongs', '#ff9642', 'Start combat with +20% Kiln Surge.'),
  defR('jade-seal', 'Jade Imperial Seal', 'uncommon', 'seal', '#4ed1a1', 'Every 3rd Skill grants +2 Block.'),
  defR('cinnabar-bead', 'Cinnabar Prayer Bead', 'common', 'stamp', '#ff7056', 'First Attack each turn deals +2 dmg.'),
  defR('lacquer-comb', 'Gilded Lacquer Comb', 'common', 'brush', '#f2c95d', 'Retain 3 Block into Turn 2.'),
  defR('cobalt-mirror', 'Cobalt Hand Mirror', 'uncommon', 'loupe', '#6ba4ff', 'First Crack applied each turn applies +1 extra.'),
  defR('gold-mortar', 'Gold Leaf Mortar', 'uncommon', 'cup', '#ffe07d', 'Using a Glaze Phial grants +10% Kiln Surge & 3 Gild.'),
  defR('crack-chisel', 'Artisan Crack Chisel', 'uncommon', 'tongs', '#f2c95d', 'Shatter bursts also apply 1 Weak.'),
  defR('imperial-fan', 'Silk Folding Fan', 'rare', 'crown', '#7ea8ff', 'Every 5th card played draws 1 card.'),
  defR('ash-urn', 'Vitrified Ash Urn', 'uncommon', 'cup', '#4ed1a1', 'Whenever a card Exhausts, gain 3 Block.'),
  defR('sovereign-bell', 'Bell of the Ninth Firing', 'rare', 'bell', '#ffe07d', 'Kiln Surge deals 8 dmg to ALL foes.'),
]);

export function getObtainableRelicIds(ownedRelicIds) {
  const owned = new Set(ownedRelicIds);
  return Object.keys(RELIC_CATALOG).filter((id) => !owned.has(id) && RELIC_CATALOG[id].rarity !== 'starter');
}

export function getRelicCounter(relicId, combat) {
  if (!combat) return null;
  if (relicId === 'golden-brush') return `${combat.attacksPlayedInBattle % 4}/4`;
  if (relicId === 'jade-seal') return `${combat.skillsPlayedInBattle % 3}/3`;
  if (relicId === 'imperial-fan') return `${combat.cardsPlayedInBattle % 5}/5`;
  return null;
}
