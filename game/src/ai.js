// The Storm's brain: readable on purpose. It scores every affordable card
// with the same preview the player sees, telegraphs its favourite as its
// intent, then plays greedily — so a Keeper who reads the intent can
// raise a Tide ward before the big Ember lands.

import { canAfford, playCard, previewCard } from './state.js';

export function scoreCardForStorm(state, card) {
  const storm = state.storm;
  const keeper = state.keeper;
  const fx = previewCard(state, 'storm', card);
  let score = 0;
  // Damage is worth more when it punches through shield, and most of all
  // when it ends the match.
  const through = Math.max(0, fx.damage - keeper.shield);
  score += through * 3 + Math.min(fx.damage, keeper.shield) * 1;
  if (through >= keeper.life && keeper.life > 0) score += 100;
  // Shield matters when the Keeper is healthy and hitting hard.
  score += fx.shield * (keeper.life > storm.life ? 1.6 : 1.1);
  if (storm.shield > 10) score -= fx.shield * 0.8;
  // Healing is precious when hurt, wasted at full life.
  const missing = 30 - storm.life;
  score += Math.min(fx.heal, missing) * (storm.life <= 12 ? 3.2 : 1.8);
  score += fx.draw * 2.4 + fx.refund * 2.2;
  if (fx.chained) score += 2.5;
  // Prefer spending energy efficiently, but keep a cheap card for chains.
  score -= card.cost * 0.35;
  return score;
}

export function rankStormHand(state) {
  return state.storm.hand
    .filter((card) => canAfford(state.storm, card))
    .map((card) => ({ card, score: scoreCardForStorm(state, card) }))
    .sort((a, b) => b.score - a.score);
}

// The card the Storm means to open with next turn. Shown face-up as its
// intent during the player's turn; recomputed whenever its hand changes.
export function telegraphIntent(state) {
  const ranked = rankStormHand(state);
  state.intent = ranked.length ? ranked[0].card : null;
  return state.intent;
}

// Play the Storm's whole turn at once (the UI animates the same choices
// one at a time via chooseStormCard). Returns the cards played.
export function chooseStormCard(state) {
  const ranked = rankStormHand(state);
  if (!ranked.length || ranked[0].score <= 0) return null;
  return ranked[0].card;
}

export function playStormTurn(state) {
  const played = [];
  let guard = 0;
  while (guard++ < 12) {
    const card = chooseStormCard(state);
    if (!card) break;
    const result = playCard(state, 'storm', card.uid);
    if (!result) break;
    played.push(result.card);
    if (state.phase === 'lost' || state.phase === 'won') break;
  }
  return played;
}

// A simple Keeper policy, used by the headless balance simulation:
// strike when ahead, ward against a telegraphed Ember, mend when low.
export function chooseKeeperCard(state) {
  const keeper = state.keeper;
  const intent = state.intent;
  let best = null;
  let bestScore = 0;
  for (const card of keeper.hand) {
    if (!canAfford(keeper, card)) continue;
    const fx = previewCard(state, 'keeper', card);
    let score = fx.damage * 3 + fx.shield * 1.2 + fx.draw * 2.4 + fx.refund * 2.2;
    score += Math.min(fx.heal, 30 - keeper.life) * (keeper.life <= 12 ? 3.2 : 1.8);
    if (intent && intent.suit === 'ember' && card.suit === 'tide') score += 4;
    if (fx.chained) score += 2.5;
    score -= card.cost * 0.35;
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}
