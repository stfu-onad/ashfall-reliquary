[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/stfu-onad/ashfall-reliquary/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/stfu-onad/ashfall-reliquary/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

# Ashfall Reliquary

A roguelike deckbuilder in the browser, played offline from local files.
You are the Keeper, climbing nine floors of a burning reliquary with a
deck you draft as you go — every run seeded, every path branching,
every enemy intent shown before it hits you.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

- **Click a card** to play it; attack cards then ask for a target
- **1–9** play cards, **E** ends the turn, **D** deck, **M** map, **H** help
- 3 Energy and 5 cards a turn; Block resets each turn, Ward does not

## The game

- **Complete run**: a branching map of 9 floors — battles, elites,
  rest sites, shops, events, treasure — ending at the Ashfall Saint
- **31 original cards** (common / uncommon / rare, all upgradeable):
  Ember stacks that burn then fade, Ignite detonations, Momentum that
  rewards long turns, Retain, Exhaust, Powers, execution finishers
- **Enemies with readable intents**: Attack 13, Attack 4x2, Defend,
  Buff, Debuff — plan around exactly what is coming
- **Drafting**: pick 1 of 3 after every battle (or skip to stay lean),
  10 relics, gold, a merchant who sells cards/relics/healing/removal,
  rest-site upgrades, and three story events with real choices
- **Feel**: cards fan and lift on hover, damage numbers land, screens
  shake on big hits, embers drift, WebAudio synth for every action
- A bot play-test (blocks big intents, drafts by rarity, never shops)
  wins 3 of 6 seeded runs and reaches floor 7.5 on average — a real
  climb, and the Saint can fall

## Structure

- `game/index.html`, `game/style.css` — page and frame
- `game/src/cards.js` — every card, relic and enemy, as data
- `game/src/engine.js` — run state, branching map, combat rules
- `game/src/render.js` — all canvas art: keeper, enemies, cards, map
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/random.js` — seeded RNG, runs replay from their seed
- `game/src/main.js` — input, frame loop, `?shot=` screenshot presets
- `main.ts` — hands game + screenshots to `/output/dossier.json`
- `serve.ts` — local static server (port 8080)

## Screenshots

Four real renders from the game's own `?shot=` presets: an elite fight
with Ignite selected, the branching map, a relic + card draft, and the
Ashfall Saint. See `screenshots/` and `shots.json`.

Built for [best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600) on make.fun.
