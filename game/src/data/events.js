// Interactive Curio encounters on ? rooms with clear trade-offs and deterministic outcomes.

const ch = (label, detail, effect, requiresGold = 0) => ({ label, detail, effect, requiresGold });

export const CURIO_EVENTS = [
  {
    id: 'imperial-tea-table', title: 'The Cracked Tea Table',
    body: 'A master potter offers a cup of golden-rimmed celadon beside an anvil still glowing from the morning firing.',
    choices: [
      ch('Sip the Celadon Brew', 'Heal 18 HP and gain 15 Gold.', { heal: 18, gold: 15 }),
      ch('Refire a Card in the Kiln', 'Upgrade 1 random card and lose 6 HP.', { upgradeRandom: 1, hpCost: 6 }),
      ch('Leave a Copper Coin', 'Gain +4 Max HP.', { maxHp: 4 }),
    ],
  },
  {
    id: 'shattered-shrine', title: 'Shrine of the First Seam',
    body: 'Gold leaf pools inside a split porcelain altar. Reaching deep may claim an imperial relic—or scorch your hands.',
    choices: [
      ch('Pull the Relic from Molten Gold', 'Gain 1 random Relic and take 10 damage.', { grantRelic: true, hpCost: 10 }),
      ch('Skim the Cooled Gold Leaf', 'Gain 55 Gold.', { gold: 55 }),
      ch('Steady Your Breathing', 'Heal 12 HP.', { heal: 12 }),
    ],
  },
  {
    id: 'wandering-appraiser', title: 'The Travelling Appraiser',
    body: 'A cobalt-robed archivist inspects your deck with a brass loupe, offering rare seals or clean pruning.',
    choices: [
      ch('Commission an Imperial Seal', 'Add 1 Rare card to your deck (costs 40 Gold).', { addRareCard: true, goldCost: 40 }, 40),
      ch('Discard a Flawed Vessel', 'Remove 1 starter Brush Strike or Ward.', { purgeStarter: true }),
      ch('Share Kiln Sketches', 'Gain 30 Gold.', { gold: 30 }),
    ],
  },
  {
    id: 'silent-belfry', title: 'The Silent Porcelain Belfry',
    body: 'Three hanging ceramic bells hum softly. Striking the golden bell sharpens your craft for the ascent ahead.',
    choices: [
      ch('Ring the Molten Bell', 'Upgrade 1 card and gain 25 Gold.', { upgradeRandom: 1, gold: 25 }),
      ch('Meditate Beneath the Bells', 'Heal 16 HP.', { heal: 16 }),
    ],
  },
];
