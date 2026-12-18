// Rendering: builds the table DOM from match state. Cards are real DOM
// elements (crisp text at thumbnail size), animated with CSS classes:
// deal-in slide, play snap, damage flash, win flourish.

import { SUITS, SUIT_ORDER } from './config.js';
import { canAfford, previewCard } from './state.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function effectLine(card, fx) {
  const parts = [];
  if (fx && fx.damage) parts.push(`Deal ${fx.damage}`);
  if (fx && fx.shield) parts.push(`Shield +${fx.shield}`);
  if (fx && fx.heal) parts.push(`Heal ${fx.heal}`);
  if (fx && fx.draw) parts.push('Draw 1');
  if (fx && fx.refund) parts.push(`Energy +${fx.refund}`);
  if (!parts.length) parts.push(SUITS[card.suit].blurb);
  return parts.join(' · ');
}

// One face-up card. size: 'hand' | 'table' | 'intent' | 'title'
export function cardElement(state, side, card, size, ui) {
  const suit = SUITS[card.suit];
  const node = el('div', `card size-${size} suit-${card.suit}`);
  node.style.setProperty('--suit', suit.colour);
  node.style.setProperty('--suit-soft', suit.soft);
  node.dataset.uid = String(card.uid);
  if (ui && ui.justPlayedUid === card.uid) node.classList.add('just-played');
  if (state.selectedUid === card.uid) node.classList.add('selected');
  if (size === 'hand' && state.phase === 'player' && !canAfford(state.keeper, card)) {
    node.classList.add('unaffordable');
  }

  const band = el('div', 'card-band');
  band.append(el('span', 'card-glyph', suit.glyph), el('span', 'card-verb', suit.verb));
  const cost = el('div', 'card-cost', String(card.cost));
  cost.title = `Costs ${card.cost} energy`;
  const power = el('div', 'card-power');
  power.append(el('span', 'power-glyph', suit.glyph), el('span', 'power-num', String(card.power)));
  const name = el('div', 'card-name', card.name);
  const fx = previewCard(state, side, card);
  const effect = el('div', 'card-effect', effectLine(card, fx));
  if (fx.chained && size === 'hand') effect.classList.add('chained');
  node.append(band, cost, power, name, effect);
  return node;
}

export function cardBackElement(label) {
  const node = el('div', 'card-back');
  node.append(el('div', 'back-lantern', '✦'), el('div', 'back-label', label));
  return node;
}

function fighterPanel(state, side, ui) {
  const f = state[side];
  const panel = el('div', `fighter fighter-${side}`);
  if (ui.flashSide === side) panel.classList.add('flash-hit');
  const portrait = el('div', 'portrait', side === 'keeper' ? '☀' : '☁');
  const info = el('div', 'fighter-info');
  info.append(el('div', 'fighter-name', f.title));
  const vitals = el('div', 'vitals');
  const life = el('span', 'life', `♥ ${f.life}`);
  life.title = 'Life total';
  vitals.append(life);
  if (f.shield > 0) vitals.append(el('span', 'shield', `⛨ ${f.shield}`));
  vitals.append(el('span', 'deck-count', `▦ ${f.deck.length}`));
  info.append(vitals);
  const lifeBar = el('div', 'life-bar');
  const fill = el('div', 'life-fill');
  fill.style.width = `${Math.max(0, Math.min(100, (f.life / 30) * 100))}%`;
  lifeBar.append(fill);
  info.append(lifeBar);
  panel.append(portrait, info);
  return panel;
}

function energyPips(fighter) {
  const wrap = el('div', 'energy');
  wrap.append(el('span', 'energy-label', 'ENERGY'));
  for (let i = 0; i < 5; i++) {
    wrap.append(el('span', `pip${i < fighter.energy ? ' pip-on' : ''}`, '◆'));
  }
  wrap.append(el('span', 'energy-num', String(fighter.energy)));
  return wrap;
}

function tableRow(state, side, ui) {
  const row = el('div', `table-row table-${side}`);
  const cards = state[side].table.slice(-6);
  if (!cards.length) {
    row.append(el('div', 'table-empty',
      side === 'keeper' ? 'Your played cards land here' : 'The Storm has played nothing yet'));
  }
  for (const card of cards) row.append(cardElement(state, side, card, 'table', ui));
  return row;
}

function stormHandRow(state) {
  const row = el('div', 'storm-hand');
  for (let i = 0; i < state.storm.hand.length; i++) row.append(cardBackElement('STORM'));
  row.append(el('div', 'hand-count', `${state.storm.hand.length} cards`));
  return row;
}

function intentBadge(state, ui) {
  const wrap = el('div', 'intent');
  wrap.append(el('div', 'intent-label', '⚠ STORM INTENT'));
  if (state.intent && state.phase !== 'won' && state.phase !== 'lost') {
    wrap.append(cardElement(state, 'storm', state.intent, 'intent', ui));
    wrap.append(el('div', 'intent-note', 'It opens with this — ward or race it.'));
  } else {
    wrap.append(el('div', 'intent-note', 'No threat telegraphed.'));
  }
  return wrap;
}

function keeperHandRow(state, ui, handlers) {
  const row = el('div', 'keeper-hand');
  state.keeper.hand.forEach((card, index) => {
    const node = cardElement(state, 'keeper', card, 'hand', ui);
    node.style.setProperty('--deal-delay', `${index * 70}ms`);
    node.classList.add('dealt');
    const key = el('div', 'key-hint', String(index + 1));
    node.append(key);
    node.addEventListener('click', () => handlers.onCardClick(card.uid));
    node.addEventListener('dblclick', () => handlers.onCardPlay(card.uid));
    row.append(node);
  });
  return row;
}

function logPanel(state) {
  const panel = el('aside', 'log-panel');
  panel.append(el('div', 'log-title', '⚓ SHIP’S LOG'));
  const list = el('div', 'log-list');
  for (const line of state.log.slice(-11)) list.append(el('div', 'log-line', line));
  panel.append(list);
  const legend = el('div', 'suit-legend');
  for (const id of SUIT_ORDER) {
    const s = SUITS[id];
    const row = el('div', 'legend-row');
    const glyph = el('span', 'legend-glyph', s.glyph);
    glyph.style.color = s.colour;
    row.append(glyph, el('span', '', `${s.name} — ${s.blurb}`));
    legend.append(row);
  }
  panel.append(legend);
  return panel;
}

function titleOverlay(state, handlers) {
  const overlay = el('div', 'overlay overlay-title');
  const box = el('div', 'title-box');
  box.append(el('div', 'title-lantern', '☀'));
  box.append(el('h1', 'game-title', 'LANTERNFALL'));
  box.append(el('p', 'game-subtitle',
    'You keep the last lighthouse. The Storm plays cards to snuff it out.'));
  const showcase = el('div', 'title-showcase');
  const demo = [
    { uid: -1, suit: 'ember', power: 7, cost: 3, name: 'Beaconfire' },
    { uid: -2, suit: 'tide', power: 6, cost: 2, name: 'Deep Current' },
    { uid: -3, suit: 'bloom', power: 5, cost: 2, name: 'Orchard' },
    { uid: -4, suit: 'star', power: 9, cost: 3, name: 'Dawn Herald' },
  ];
  for (const card of demo) showcase.append(cardElement(state, 'keeper', card, 'title', {}));
  box.append(showcase);
  box.append(el('p', 'title-rules',
    'Spend energy each round · chain the same suit for +2 · read the Storm’s intent and counter it · first light to 0 loses.'));
  const start = el('button', 'big-button', '▶  LIGHT THE LAMP');
  start.addEventListener('click', handlers.onStart);
  box.append(start);
  box.append(el('p', 'title-keys', 'Mouse or keys 1–5 select · Enter play · Space end turn · R restart · H help'));
  overlay.append(box);
  return overlay;
}

function helpOverlay(handlers) {
  const overlay = el('div', 'overlay overlay-help');
  const box = el('div', 'help-box');
  box.append(el('h2', '', 'How to keep the light'));
  const lines = [
    'Each round you gain energy (3, growing to 5). Click a card, then PLAY — or double-click it.',
    '▲ Ember deals damage. ● Tide raises shield that soaks damage. ◆ Bloom heals, and big blooms draw. ★ Star strikes and refunds energy when it follows another card.',
    'Playing the same suit twice in a row chains: +2 to the second card. Order your hand like a sentence.',
    'The Storm telegraphs its opening card as INTENT. Ward a big Ember, or race it and strike first.',
    'Shield lasts until soaked (max 12). From round 10 the rising tide bites both lights harder every round — finish it before the sea does. Life at 0 ends the match. Keys: 1–5 select, Enter play, Space end turn, R restart, H help, M sound.',
  ];
  for (const line of lines) box.append(el('p', 'help-line', line));
  const close = el('button', 'big-button', 'BACK TO THE TABLE');
  close.addEventListener('click', handlers.onToggleHelp);
  box.append(close);
  overlay.append(box);
  return overlay;
}

function endOverlay(state, handlers) {
  const won = state.phase === 'won';
  const overlay = el('div', `overlay ${won ? 'overlay-win' : 'overlay-loss'}`);
  const box = el('div', 'end-box');
  box.append(el('div', 'end-icon', won ? '☀' : '☁'));
  box.append(el('h1', 'end-title', won ? 'THE LIGHT HOLDS!' : 'THE LIGHT GOES OUT'));
  box.append(el('p', 'end-subtitle', won
    ? `The Storm breaks on your rocks in round ${state.round}. Ships pass safely tonight.`
    : `The Storm snuffs the lamp in round ${state.round}. The coast goes dark… this time.`));
  const score = el('div', 'end-score');
  score.append(
    el('span', 'end-life', `♥ Keeper ${state.keeper.life}`),
    el('span', 'end-vs', '—'),
    el('span', 'end-life', `♥ Storm ${state.storm.life}`),
  );
  box.append(score);
  if (won) {
    const sparks = el('div', 'win-sparks');
    for (let i = 0; i < 14; i++) {
      const spark = el('span', 'spark', '✦');
      spark.style.setProperty('--spark-x', `${(i * 67) % 560 - 280}px`);
      spark.style.setProperty('--spark-delay', `${i * 90}ms`);
      sparks.append(spark);
    }
    box.append(sparks);
  }
  const again = el('button', 'big-button', won ? '▶  KEEP ANOTHER NIGHT (R)' : '▶  RELIGHT THE LAMP (R)');
  again.addEventListener('click', handlers.onRestart);
  box.append(again);
  overlay.append(box);
  return overlay;
}

export function renderAll(root, state, ui, handlers) {
  root.replaceChildren();
  const app = el('div', 'app');

  const header = el('header', 'topbar');
  header.append(el('div', 'brand', '☀ LANTERNFALL'));
  header.append(el('div', 'banner', state.banner || 'Keeper vs the Storm'));
  header.append(el('div', 'round-badge', `ROUND ${state.round}`));
  const helpBtn = el('button', 'tool-button', '? HELP');
  helpBtn.addEventListener('click', handlers.onToggleHelp);
  const soundBtn = el('button', 'tool-button', ui.soundOn ? '♪ SOUND ON' : '♪ SOUND OFF');
  soundBtn.addEventListener('click', handlers.onToggleSound);
  const restartBtn = el('button', 'tool-button', '↻ RESTART');
  restartBtn.addEventListener('click', handlers.onRestart);
  header.append(helpBtn, soundBtn, restartBtn);
  app.append(header);

  const main = el('div', 'main-grid');
  const table = el('section', 'table');

  const stormBar = el('div', 'side-bar');
  stormBar.append(fighterPanel(state, 'storm', ui), stormHandRow(state), intentBadge(state, ui));
  table.append(stormBar);
  table.append(tableRow(state, 'storm', ui));

  const divider = el('div', 'sea-divider', '≈ ≈ ≈  the harbour mouth  ≈ ≈ ≈');
  table.append(divider);
  table.append(tableRow(state, 'keeper', ui));

  const keeperBar = el('div', 'side-bar keeper-bar');
  keeperBar.append(fighterPanel(state, 'keeper', ui), energyPips(state.keeper));
  const actions = el('div', 'actions');
  const selected = state.keeper.hand.find((c) => c.uid === state.selectedUid);
  const playBtn = el('button', 'action-button play-button',
    selected ? `▶ PLAY ${selected.name.toUpperCase()}` : '▶ PLAY CARD');
  playBtn.disabled = !(state.phase === 'player' && selected && canAfford(state.keeper, selected));
  playBtn.addEventListener('click', () => selected && handlers.onCardPlay(selected.uid));
  const endBtn = el('button', 'action-button end-button', 'END TURN ⏭');
  endBtn.disabled = state.phase !== 'player';
  endBtn.addEventListener('click', handlers.onEndTurn);
  actions.append(playBtn, endBtn);
  keeperBar.append(actions);
  table.append(keeperBar);
  table.append(keeperHandRow(state, ui, handlers));

  main.append(table, logPanel(state));
  app.append(main);

  if (state.phase === 'title') app.append(titleOverlay(state, handlers));
  if (ui.helpOpen) app.append(helpOverlay(handlers));
  if (state.phase === 'won' || state.phase === 'lost') app.append(endOverlay(state, handlers));
  root.append(app);
}
