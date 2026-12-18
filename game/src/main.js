// LANTERNFALL entry point: wires state, AI, rendering, input and sound.
// Screenshot states (?shot=cover|title|win|loss&seed=N) build fixed,
// deterministic tables so the cover shows a rich mid-match at a glance.

import { chooseStormCard, telegraphIntent } from './ai.js';
import {
  playCardSound, playHitSound, playLossDrone, playTurnSound,
  playWinFlourish, soundEnabled, toggleSound,
} from './audio.js';
import { makeCard } from './deck.js';
import { attachKeyboard } from './input.js';
import { renderAll } from './render.js';
import {
  endPlayerTurn, endStormTurn, matchOver, newMatch, playCard, startPlayerTurn,
} from './state.js';

const root = document.getElementById('root');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let state = newMatch(seed);
const ui = { helpOpen: false, soundOn: false, justPlayedUid: null, flashSide: null };
let stormTimer = null;

function render() {
  ui.soundOn = soundEnabled();
  renderAll(root, state, ui, handlers);
}

function announceEndIfNeeded() {
  if (state.phase === 'won') playWinFlourish();
  if (state.phase === 'lost') playLossDrone();
}

function afterPlay(side, result) {
  ui.justPlayedUid = result.card.uid;
  ui.flashSide = state.lastHit && state.lastHit.amount > 0
    ? state.lastHit.side : null;
  playCardSound(result.card.suit);
  if (result.fx.damage >= 6) playHitSound(true);
  else if (result.fx.damage > 0) playHitSound(false);
  if (side === 'keeper') telegraphIntent(state);
  announceEndIfNeeded();
  render();
  setTimeout(() => { ui.flashSide = null; }, 600);
}

function runStormTurn() {
  const step = () => {
    if (matchOver(state)) { render(); return; }
    const card = chooseStormCard(state);
    if (!card) {
      endStormTurn(state);
      telegraphIntent(state);
      playTurnSound();
      render();
      return;
    }
    const result = playCard(state, 'storm', card.uid);
    if (result) afterPlay('storm', result);
    stormTimer = setTimeout(step, 820);
  };
  stormTimer = setTimeout(step, 650);
}

const handlers = {
  onStart() {
    state = newMatch(seed);
    startPlayerTurn(state);
    telegraphIntent(state);
    state.log.push('The lamp is lit. The Storm gathers its cards…');
    playTurnSound();
    render();
  },
  onRestart() {
    if (stormTimer) clearTimeout(stormTimer);
    ui.helpOpen = false;
    ui.justPlayedUid = null;
    handlers.onStart();
  },
  onCardClick(uid) {
    if (state.phase !== 'player') return;
    if (state.selectedUid === uid) { handlers.onCardPlay(uid); return; }
    state.selectedUid = uid;
    render();
  },
  onCardPlay(uid) {
    if (state.phase !== 'player') return;
    const result = playCard(state, 'keeper', uid);
    if (!result) return;
    state.selectedUid = null;
    afterPlay('keeper', result);
  },
  onPlaySelected() {
    if (state.selectedUid !== null) handlers.onCardPlay(state.selectedUid);
    else if (state.phase === 'title' || matchOver(state)) handlers.onRestart();
  },
  onSelectIndex(index) {
    if (state.phase !== 'player') return;
    const card = state.keeper.hand[index];
    if (card) { state.selectedUid = card.uid; render(); }
  },
  onEndTurn() {
    if (state.phase !== 'player') return;
    endPlayerTurn(state);
    render();
    runStormTurn();
  },
  onToggleHelp() { ui.helpOpen = !ui.helpOpen; render(); },
  onToggleSound() { toggleSound(); render(); },
  onEscape() { ui.helpOpen = false; state.selectedUid = null; render(); },
};

attachKeyboard(handlers);

// ---- deterministic screenshot tables -------------------------------------

function stagedHand(specs) {
  return specs.map(([suit, power]) => makeCard(suit, power));
}

function stageCover() {
  state = newMatch(seed);
  state.round = 6;
  state.phase = 'player';
  state.banner = 'Round 6 — chain a suit, or ward the intent?';
  state.keeper.life = 18;
  state.keeper.shield = 4;
  state.keeper.energy = 4;
  state.keeper.hand = stagedHand([
    ['ember', 7], ['ember', 5], ['tide', 6], ['bloom', 6], ['star', 9],
  ]);
  state.keeper.table = stagedHand([
    ['tide', 4], ['ember', 5], ['star', 5], ['bloom', 3],
  ]);
  state.keeper.lastSuit = 'bloom';
  state.keeper.playedThisTurn = 1;
  state.storm.life = 14;
  state.storm.shield = 3;
  state.storm.hand = stagedHand([
    ['ember', 9], ['tide', 3], ['bloom', 4], ['star', 5], ['ember', 3],
  ]);
  state.storm.table = stagedHand([
    ['ember', 6], ['star', 4], ['tide', 5], ['ember', 4],
  ]);
  state.selectedUid = state.keeper.hand[0].uid;
  ui.justPlayedUid = state.keeper.table[state.keeper.table.length - 1].uid;
  state.log = [
    'The Storm plays Breaker ●5.',
    'Breaker hits The Keeper for 0 (5 soaked by shield).',
    'The Keeper plays Sprout ◆3 — suit chain!',
    'The Keeper mends 3 life (now 18).',
    '⚠ Intent: Pyre Song ▲9 is coming. Ward it, or race it.',
  ];
  telegraphIntent(state);
}

function stageEnd(won) {
  state = newMatch(seed);
  state.round = won ? 9 : 8;
  state.phase = won ? 'won' : 'lost';
  state.banner = won ? 'The light holds!' : 'The light goes out';
  state.keeper.life = won ? 12 : 0;
  state.keeper.shield = won ? 5 : 0;
  state.storm.life = won ? 0 : 9;
  state.keeper.hand = stagedHand([['tide', 5], ['bloom', 4], ['star', 6]]);
  state.keeper.table = stagedHand([
    ['ember', 7], ['ember', 5], ['star', 9], ['tide', 6], ['bloom', 6],
  ]);
  state.storm.hand = stagedHand([['ember', 3], ['tide', 4]]);
  state.storm.table = stagedHand([
    ['ember', 6], ['star', 5], ['ember', 4], ['tide', 3],
  ]);
  state.log = won
    ? ['The Keeper plays Dawn Herald ★9 — suit chain!', 'Dawn Herald hits The Storm for 9.', 'The Storm breaks apart. Dawn!']
    : ['The Storm plays Pyre Song ▲9 — suit chain!', 'Pyre Song hits The Keeper for 11.', 'The lamp sputters… and dies.'];
  state.intent = null;
}

if (shot === 'cover') stageCover();
else if (shot === 'win') stageEnd(true);
else if (shot === 'loss') stageEnd(false);
else if (shot === 'title') { state.phase = 'title'; }
else {
  state.phase = 'title';
  telegraphIntent(state);
}
render();
