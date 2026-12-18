// Match state and the rules that change it. No DOM here: the browser
// renders this state, and a Node simulation can play whole matches on it.

import { MATCH, SUITS, energyForRound } from './config.js';
import { buildDeck, drawCards, makeRng, shuffleDeck } from './deck.js';

export function makeFighter(title, seed) {
  const rng = makeRng(seed);
  return {
    title,
    life: MATCH.startLife,
    shield: 0,
    energy: MATCH.baseEnergy,
    hand: [],
    deck: shuffleDeck(buildDeck(), rng),
    discard: [],
    table: [],        // cards played this match, newest last
    lastSuit: null,   // suit of the previous card this turn (combo chain)
    playedThisTurn: 0,
    rng,
  };
}

export function newMatch(seed = 1) {
  const state = {
    seed,
    round: 1,
    phase: 'title', // title | player | storm | won | lost
    keeper: makeFighter('The Keeper', seed * 7919 + 11),
    storm: makeFighter('The Storm', seed * 104729 + 7),
    selectedUid: null,
    intent: null,     // the Storm card telegraphed to the player
    log: [],
    banner: '',
    lastHit: null,    // { side, amount } for the damage flash
  };
  drawCards(state.keeper, MATCH.handSize, state.log);
  drawCards(state.storm, MATCH.handSize, state.log);
  return state;
}

export function startPlayerTurn(state) {
  const k = state.keeper;
  state.phase = 'player';
  k.energy = energyForRound(state.round);
  k.lastSuit = null;
  k.playedThisTurn = 0;
  drawCards(k, 1, state.log);
  state.banner = `Round ${state.round} — your light, Keeper`;
}

export function startStormTurn(state) {
  const s = state.storm;
  state.phase = 'storm';
  s.energy = energyForRound(state.round);
  s.lastSuit = null;
  s.playedThisTurn = 0;
  drawCards(s, 1, state.log);
  state.banner = 'The Storm answers…';
}

export function canAfford(fighter, card) {
  return card.cost <= fighter.energy;
}

// What a card would do right now, combo included. The UI previews this
// on the selected card; the AI scores with the same numbers.
export function previewCard(state, side, card) {
  const me = state[side];
  const chained = me.lastSuit === card.suit && me.playedThisTurn > 0;
  const out = { damage: 0, shield: 0, heal: 0, draw: 0, refund: 0, chained };
  if (card.suit === 'ember') out.damage = card.power + (chained ? MATCH.comboBonus : 0);
  if (card.suit === 'tide') out.shield = card.power + (chained ? MATCH.comboBonus : 0);
  if (card.suit === 'bloom') {
    out.heal = Math.ceil(card.power / 2) + (chained ? 1 : 0);
    if (card.power >= MATCH.bloomDrawAt) out.draw = 1;
  }
  if (card.suit === 'star') {
    out.damage = Math.max(1, card.power - 2) + (chained ? MATCH.comboBonus : 0);
    if (me.playedThisTurn > 0) out.refund = MATCH.starRefund;
    else out.draw = 1;
  }
  return out;
}

function applyDamage(state, targetSide, amount, sourceName) {
  const target = state[targetSide];
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.life = Math.max(0, target.life - through);
  state.lastHit = { side: targetSide, amount, through, blocked };
  const shieldNote = blocked > 0 ? ` (${blocked} soaked by shield)` : '';
  state.log.push(`${sourceName} hits ${target.title} for ${through}${shieldNote}.`);
  return through;
}

// Play one card from a hand. Returns a result summary, or null if illegal.
export function playCard(state, side, uid) {
  const me = state[side];
  const foeSide = side === 'keeper' ? 'storm' : 'keeper';
  const index = me.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return null;
  const card = me.hand[index];
  if (!canAfford(me, card)) return null;

  const fx = previewCard(state, side, card);
  me.hand.splice(index, 1);
  me.energy -= card.cost;
  me.table.push(card);
  if (me.table.length > 6) me.discard.push(me.table.shift());
  me.lastSuit = card.suit;
  me.playedThisTurn++;

  const suit = SUITS[card.suit];
  state.log.push(
    `${me.title} plays ${card.name} ${suit.glyph}${card.power}` +
    (fx.chained ? ' — suit chain!' : '') + '.',
  );
  if (fx.damage > 0) applyDamage(state, foeSide, fx.damage, card.name);
  if (fx.shield > 0) {
    me.shield = Math.min(12, me.shield + fx.shield);
    state.log.push(`${me.title} raises shield to ${me.shield}.`);
  }
  if (fx.heal > 0) {
    const before = me.life;
    me.life = Math.min(MATCH.maxLife, me.life + fx.heal);
    state.log.push(`${me.title} mends ${me.life - before} life (now ${me.life}).`);
  }
  if (fx.refund > 0) {
    me.energy += fx.refund;
    state.log.push(`${card.name} refunds ${fx.refund} energy.`);
  }
  if (fx.draw > 0) drawCards(me, fx.draw, state.log);

  if (state.storm.life <= 0) state.phase = 'won';
  else if (state.keeper.life <= 0) state.phase = 'lost';
  return { card, fx };
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player') return;
  state.selectedUid = null;
  startStormTurn(state);
}

export function endStormTurn(state) {
  if (state.phase === 'won' || state.phase === 'lost') return;
  state.round++;
  // The rising tide: from round 10 the sea itself bites both sides,
  // harder every round, so no match can stall behind shield and mend.
  if (state.round >= 10) {
    const surge = state.round - 9;
    state.keeper.life = Math.max(0, state.keeper.life - surge);
    state.storm.life = Math.max(0, state.storm.life - surge);
    state.log.push(`🌊 The tide surges: both lights lose ${surge} life.`);
    if (state.keeper.life <= 0) { state.phase = 'lost'; return; }
    if (state.storm.life <= 0) { state.phase = 'won'; return; }
  }
  startPlayerTurn(state);
}

export function matchOver(state) {
  return state.phase === 'won' || state.phase === 'lost';
}
