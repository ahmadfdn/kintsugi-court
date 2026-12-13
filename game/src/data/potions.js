// Eight original Glaze Phial potions usable during combat.

export const POTION_CATALOG = {
  'molten-tonic': { id: 'molten-tonic', name: 'Molten Tonic', color: '#e05b42', desc: 'Heal 18 HP.', heal: 18 },
  'fracture-vial': { id: 'fracture-vial', name: 'Fracture Vial', color: '#f2c14e', desc: 'Apply 4 Crack to ALL foes.', crackAll: 4 },
  'aegis-lacquer': { id: 'aegis-lacquer', name: 'Aegis Lacquer', color: '#4ea8de', desc: 'Gain 14 Block and 5 Gild.', block: 14, gild: 5 },
  'kiln-draught': { id: 'kiln-draught', name: 'Kiln Draught', color: '#ff9642', desc: 'Gain +2 Energy this turn.', energy: 2 },
  'shatter-elixir': { id: 'shatter-elixir', name: 'Shatter Elixir', color: '#ffd966', desc: 'Trigger Shatter on foes with 2+ Crack.', shatterAt: 2 },
  'celadon-mist': { id: 'celadon-mist', name: 'Celadon Mist', color: '#48b892', desc: 'Draw 3 cards.', draw: 3 },
  'gold-resin': { id: 'gold-resin', name: 'Gold Resin', color: '#ffe07d', desc: 'Gain 10 Gild and +2 Temper.', gild: 10, temper: 2 },
  'surge-oil': { id: 'surge-oil', name: 'Surge Oil', color: '#ff7056', desc: '+50% Kiln Surge and Draw 2.', surge: 50, draw: 2 },
};

export function getRandomPotionId(rng) {
  const ids = Object.keys(POTION_CATALOG);
  return ids[Math.floor(rng() * ids.length)];
}
