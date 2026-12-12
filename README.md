# LAST CONNECTION

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jackrichies/last-connection-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jackrichies/last-connection-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) — every badge above leads back to that bounty page.

**Play your hand in rising cost order to build a x5 connection combo — a cheaper card breaks it.**

A daytime train-poster roguelike deckbuilder. You are the last conductor on a
line whose stations vanish one by one. Punch tickets, read every foe's intent,
draft your deck at every stop, and reach the Terminus Engine before the last
connection leaves without you.

## The twist

Cards are train tickets. Play them in equal-or-rising cost order and the
CONNECTION builds: the first card runs at x1, the next at x2, then x3, x4, x5 —
the multiplier strengthens that card's damage and block. Play a cheaper card
than the previous one and the connection breaks: it runs at x1 and starts a
new line. Cheap 0-cost cards are staircase steps toward one enormous x5
Terminus Bell. Every card in hand wears its badge before you commit:
`→ x3` connects, `✕ BREAK` breaks.

## What's inside

- **36 cards** — 14 attacks, 14 skills, 8 powers, all data-driven with
  generated rules text and `+` upgrades; 10-card starter deck
- **12 relics** with real hooks (revive token, break-block key, combo stamp…)
- **10 foe kinds + 3 bosses** — signal keepers, ticket inspectors, daylight
  ghost passengers, rival locomotives with phase-2 intent patterns
- **15 stations** — 3 acts × 5, branching platforms: combat, elite, rest,
  shop, event, boss terminus
- **4 statuses** — Weak, Vulnerable, Strength, Soot; readable numbered intents
- Draft 1 of 3 after every combat, gold and a shop, rest to heal or upgrade,
  one vanishing-station event with three costly choices
- Cream paper, vermilion, teal and mustard poster art — procedural CSS/SVG,
  no external assets, no network

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts   # then open http://localhost:8080
```

Mouse: click a card, then its target. Keyboard: `1`–`5` select a card,
`E` ends the turn, `H` opens help.

## Handing in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. All aboard.
