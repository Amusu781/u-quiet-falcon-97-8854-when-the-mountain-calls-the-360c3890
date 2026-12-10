# u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Amusu781/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Amusu781/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

When the Mountain Calls — an original ASCII roguelike: cross a seeded 9-region mountain pass as @, follow the true clue to one quest (recover the Sunstone, break the Pale Chapel curse, or drive out Ghorrmaw), spend gear to get past danger, and find the pass changed when you turn back. Death ends the run.

**9 regions · 3 quests · 6 gear · 1 mountain**

## How it plays

- **Move:** arrow keys or WASD, one keyboard turn at a time. **Wait:** `.` or Space.
- **The quest:** each seed sets exactly one — recover the relic, break the curse, or drive out the beast. A clue tablet in region 1 names the true target region and the gear it needs.
- **Gear gates danger:** torch (dark), rope (chasm, 1 charge per crossing), ward (curse tiles — and breaking the curse), pick (rubble), herbs (H to heal 4), bell (lure a beast away).
- **Ordinary encounters are a choice:** every beast meeting offers FIGHT (a counted HP cost — a torch lowers it), LURE (1 bell, no HP), or SLIP PAST (2 turns, 50% noticed, −2 HP). A choice you lack the gear for shows greyed, so the missing gear's value is on screen.
- **The pass changes behind you:** reaching region 6 shifts the mountain — visited regions rebuild, the old stair is buried under collapsed stone, a new stair opens elsewhere, and a fresh beast moves in.
- **Death ends the run** with a full outcome report (cause, quest, regions reached, turns, gear found). Win by completing the quest and returning to the Low Gate. Restart with R (new seed) or S (same seed).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no libraries, no network requests. Screenshots are staged mid-play moments of the game's own code via `?shot=cover|return|end|choice&seed=20261210`.

## Layout

- `game/index.html`, `game/src/main.js` — page and game loop
- `game/src/regions.js` — the nine seeded regions
- `game/src/quest.js` — the one quest per seed, and its true clue
- `game/src/gear.js` — the six gear types and what danger each opens
- `game/src/beasts.js`, `game/src/encounter.js` — beasts and the fight/lure/slip choice
- `game/src/world.js` — the pass, and how it changes on the way back
- `game/src/render.js`, `game/src/input.js`, `game/src/config.js`, `game/src/random.js` — drawing, keys, tuning, seeding
- `game/src/shots.js` — staged screenshot moments
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=8a2dzbnc&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
