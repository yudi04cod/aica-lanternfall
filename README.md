# LANTERNFALL — Keeper vs the Storm

![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/yudi04cod/aica-lanternfall/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/yudi04cod/aica-lanternfall/reward.svg)

An original 1v1 card duel built for the make.fun bounty
[Make the best card game](https://make.fun/c/best-card-game-20261218-0000).
You keep the last lighthouse; the Storm plays cards to snuff it out.
Repository: `yudi04cod/aica-lanternfall`. Referral code: 38m33ybw

## How to play

- Each round you gain energy (3, growing to 5). Click a card, then **PLAY**
  (or double-click it). **END TURN** hands over to the Storm.
- Four suits, told apart by colour and shape:
  - ▲ **Ember** (red triangle) — deal its power as damage.
  - ● **Tide** (blue circle) — raise shield that soaks damage.
  - ◆ **Bloom** (green diamond) — heal; big blooms also draw a card.
  - ★ **Star** (purple star) — strike, and refund energy when it follows
    another card (leading with it draws instead).
- Playing the same suit twice in a row **chains**: +2 to the second card.
  Order your hand like a sentence.
- The Storm telegraphs its opening card as **INTENT**. Ward a big Ember,
  or race it and strike first.
- Life totals start at 30. First light to 0 loses.
- Keys: `1`–`5` select, `Enter` play, `Space` end turn, `R` restart,
  `H` help, `M` sound (synthesised WebAudio, off by default).

## Layout

- `game/` — the static game (no build step, no network): `index.html`
  plus `src/` modules split by job — `config.js` (suits/tuning),
  `deck.js` (seeded shuffle), `state.js` (rules), `ai.js` (the Storm's
  readable brain), `render.js`, `input.js`, `audio.js`, `main.js`,
  `style.css`.
- `screenshots/` — cover, title, win and loss renders of the game itself.
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
  `vendor/makefun-game.ts`.
- `serve.ts` — tiny local static server: `node serve.ts`, then open the
  printed address.
- `shots.json` — the deterministic screenshot states used for the renders.

## Run it

```sh
node serve.ts            # play locally
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

MIT licensed — see `LICENSE`.
