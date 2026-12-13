// Three playable Artisan Heroes with distinct starter decks, relics, and combat passives.

export const HERO_ORDER = ['mender', 'breaker', 'weaver'];

export const HERO_CATALOG = {
  mender: {
    id: 'mender',
    name: 'Sora the Mender',
    shortName: 'Sora',
    title: 'Imperial Porcelain Restorer',
    maxHp: 76,
    starterRelic: 'kiln-seal',
    passiveLabel: 'First Skill each turn grants +1 Gild',
    starterDeck: [
      'brush-strike', 'brush-strike', 'brush-strike', 'brush-strike',
      'lacquer-ward', 'lacquer-ward', 'lacquer-ward', 'lacquer-ward',
      'hairline-split', 'gold-dusting',
    ],
  },
  breaker: {
    id: 'breaker',
    name: 'Kuro the Kiln Breaker',
    shortName: 'Kuro',
    title: 'Cinnabar Hammer Artisan',
    maxHp: 82,
    starterRelic: 'cinnabar-stamp',
    passiveLabel: 'All Shatter bursts deal +3 bonus dmg',
    starterDeck: [
      'brush-strike', 'brush-strike', 'brush-strike', 'cinnabar-needle',
      'lacquer-ward', 'lacquer-ward', 'lacquer-ward',
      'hairline-split', 'faultline-cut', 'seam-stress',
    ],
  },
  weaver: {
    id: 'weaver',
    name: 'Aoi the Celadon Weaver',
    shortName: 'Aoi',
    title: 'Glaze Calligraphy Prodigy',
    maxHp: 70,
    starterRelic: 'artisan-loupe',
    passiveLabel: 'Flow 3+ draws 1 card once per turn',
    starterDeck: [
      'brush-strike', 'brush-strike', 'brush-strike', 'celadon-stroke',
      'lacquer-ward', 'lacquer-ward', 'lacquer-ward',
      'ink-whirl', 'gold-dusting', 'glaze-shift',
    ],
  },
};

export function getHeroById(heroId) {
  return HERO_CATALOG[heroId] || HERO_CATALOG.mender;
}
