// LANTERNFALL — static tuning tables: suits, card names, match constants.
// A suit is told apart by colour AND by shape, never by its label alone.

export const SUITS = {
  ember: {
    id: 'ember', name: 'Ember', glyph: '▲', shape: 'triangle',
    colour: '#e2492f', soft: '#fde3da', verb: 'STRIKE',
    blurb: 'Deal its power as damage.',
  },
  tide: {
    id: 'tide', name: 'Tide', glyph: '●', shape: 'circle',
    colour: '#1d6fb8', soft: '#dceefb', verb: 'WARD',
    blurb: 'Gain shield equal to its power.',
  },
  bloom: {
    id: 'bloom', name: 'Bloom', glyph: '◆', shape: 'diamond',
    colour: '#1e8a57', soft: '#dcf3e6', verb: 'MEND',
    blurb: 'Heal half its power; big blooms draw a card.',
  },
  star: {
    id: 'star', name: 'Star', glyph: '★', shape: 'star',
    colour: '#8a4fb8', soft: '#efe2fa', verb: 'SPARK',
    blurb: 'Damage, and refund energy after another card.',
  },
};

export const SUIT_ORDER = ['ember', 'tide', 'bloom', 'star'];

// One name per suit and power band, so a card reads at a glance.
export const CARD_NAMES = {
  ember: ['Cinder', 'Kindling', 'Flare', 'Beaconfire', 'Pyre Song'],
  tide: ['Ripple', 'Undertow', 'Breaker', 'Deep Current', 'Tidal Wall'],
  bloom: ['Sprout', 'Hedgerow', 'Orchard', 'Verdant Arch', 'Worldroot'],
  star: ['Sparkle', 'Comet Tail', 'Northlight', 'Starfall', 'Dawn Herald'],
};

export const MATCH = {
  startLife: 30,
  maxLife: 34,
  handSize: 5,
  handLimit: 7,
  baseEnergy: 3,
  maxEnergy: 5,
  roundsPerEnergyStep: 3,
  comboBonus: 2,        // extra damage when chaining the same suit
  starRefund: 1,        // energy a Star returns mid-chain
  bloomDrawAt: 6,       // Bloom power that also draws
  deckCopiesPerSuit: 9, // 36-card deck, powers spread below
  powers: [2, 3, 3, 4, 5, 5, 6, 7, 9],
};

export function costForPower(power) {
  if (power <= 3) return 1;
  if (power <= 6) return 2;
  return 3;
}

export function nameForCard(suitId, power) {
  const band = power <= 3 ? 0 : power <= 4 ? 1 : power <= 6 ? 2 : power <= 7 ? 3 : 4;
  return CARD_NAMES[suitId][band];
}

export function energyForRound(round) {
  const steps = Math.floor((round - 1) / MATCH.roundsPerEnergyStep);
  return Math.min(MATCH.maxEnergy, MATCH.baseEnergy + steps);
}
