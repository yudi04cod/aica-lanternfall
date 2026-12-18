// Deck building and the seeded shuffle. Pure functions, no DOM:
// the same seed always deals the same match, which the screenshots rely on.

import { MATCH, SUIT_ORDER, costForPower, nameForCard } from './config.js';

// Small fast PRNG (mulberry32) so a seed fully determines a match.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextCardUid = 1;

export function makeCard(suitId, power) {
  return {
    uid: nextCardUid++,
    suit: suitId,
    power,
    cost: costForPower(power),
    name: nameForCard(suitId, power),
  };
}

// 36 cards: every suit carries the same power spread, so suit choice,
// not luck of the draw, is what separates the two decks.
export function buildDeck() {
  const cards = [];
  for (const suitId of SUIT_ORDER) {
    for (const power of MATCH.powers) cards.push(makeCard(suitId, power));
  }
  return cards;
}

export function shuffleDeck(cards, rng) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function drawCards(fighter, count, log) {
  let drawn = 0;
  while (drawn < count && fighter.hand.length < MATCH.handLimit) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) break;
      fighter.deck = shuffleDeck(fighter.discard, fighter.rng);
      fighter.discard = [];
      if (log) log.push(`${fighter.title} shuffles the discard back in.`);
    }
    fighter.hand.push(fighter.deck.pop());
    drawn++;
  }
  return drawn;
}
