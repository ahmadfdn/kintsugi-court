// Interactive Curio encounters on ? rooms with clear trade-offs and deterministic outcomes.

export const CURIO_EVENTS = [
  {
    id: 'imperial-tea-table',
    title: 'The Cracked Tea Table',
    body: 'A master potter offers a cup of golden-rimmed celadon beside an anvil still glowing from the morning firing.',
    choices: [
      {
        id: 'drink',
        label: 'Sip the Celadon Brew',
        detail: 'Heal 18 HP and gain 15 Gold.',
        effect: { heal: 18, gold: 15 },
      },
      {
        id: 'forge',
        label: 'Refire a Card in the Kiln',
        detail: 'Upgrade 1 random card and lose 6 HP.',
        effect: { upgradeRandom: 1, hpCost: 6 },
      },
      {
        id: 'bow',
        label: 'Leave a Copper Coin',
        detail: 'Gain +4 Max HP.',
        effect: { maxHp: 4 },
      },
    ],
  },
  {
    id: 'shattered-shrine',
    title: 'Shrine of the First Seam',
    body: 'Gold leaf pools inside a split porcelain altar. Reaching deep may claim an imperial relic—or scorch your hands.',
    choices: [
      {
        id: 'claim-relic',
        label: 'Pull the Relic from Molten Gold',
        detail: 'Gain 1 random Relic and take 10 damage.',
        effect: { grantRelic: true, hpCost: 10 },
      },
      {
        id: 'collect-gold',
        label: 'Skim the Cooled Gold Leaf',
        detail: 'Gain 55 Gold.',
        effect: { gold: 55 },
      },
      {
        id: 'mend-mask',
        label: 'Steady Your Breathing',
        detail: 'Heal 12 HP.',
        effect: { heal: 12 },
      },
    ],
  },
  {
    id: 'wandering-appraiser',
    title: 'The Travelling Appraiser',
    body: 'A cobalt-robed archivist inspects your deck with a brass loupe, offering rare seals or clean pruning.',
    choices: [
      {
        id: 'rare-card',
        label: 'Commission an Imperial Seal',
        detail: 'Add 1 Rare card to your deck (costs 40 Gold).',
        requiresGold: 40,
        effect: { addRareCard: true, goldCost: 40 },
      },
      {
        id: 'purge-card',
        label: 'Discard a Flawed Vessel',
        detail: 'Remove 1 starter Brush Strike or Ward.',
        effect: { purgeStarter: true },
      },
      {
        id: 'trade-notes',
        label: 'Share Kiln Sketches',
        detail: 'Gain 30 Gold.',
        effect: { gold: 30 },
      },
    ],
  },
  {
    id: 'silent-belfry',
    title: 'The Silent Porcelain Belfry',
    body: 'Three hanging ceramic bells hum softly. Striking the golden bell sharpens your craft for the ascent ahead.',
    choices: [
      {
        id: 'strike-bell',
        label: 'Ring the Molten Bell',
        detail: 'Upgrade 1 card and gain 25 Gold.',
        effect: { upgradeRandom: 1, gold: 25 },
      },
      {
        id: 'rest-belfry',
        label: 'Meditate Beneath the Bells',
        detail: 'Heal 16 HP.',
        effect: { heal: 16 },
      },
    ],
  },
];
