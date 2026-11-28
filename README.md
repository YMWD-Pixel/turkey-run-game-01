[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/YMWD-Pixel/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/YMWD-Pixel/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble Run — The Great Thanksgiving Escape

An entry for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

You are the turkey. The farmer wants you for Thanksgiving dinner. Run 1000 metres from the farmyard, through the barn and across the kitchen, to the safety of the woods — dodging fences, hay bales, puddles, swinging carving knives, the oven, rolling pins and pots, while the farmer chases, searches and corners you.

## How to play

- **Space / ↑ / Click** — jump
- **↓ near a haystack** — hide from the farmer (he stops and searches; you slip away)
- **Shift** — dash
- **P** — pause, **M** — mute, **R** — run again after the end

Grab corn (+10) and pumpkin pie (+25); a feather gives you a shield against one hit. Every stumble costs a life and lets the farmer close in — lose all 3 lives, or let him catch you, and you are dinner. Reach 1000m and you escape.

## Run it

No build step, no network. Serve `game/` with any static server and open `game/index.html`:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly from disk. Sound is synthesized with WebAudio — no audio files.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning, stages, palette
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — WebAudio sound effects
- `game/src/input.js` — keyboard and mouse
- `game/src/farmer.js` — the farmer's chase / search / sprint AI
- `game/src/world.js` — the run: physics, spawning, stages, collisions
- `game/src/render.js` — all canvas art, HUD and menus
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|kitchen|end`)
- `game/src/main.js` — game loop and screens
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game in a browser (title, farmyard run, kitchen run, caught)

## License

MIT — see [LICENSE](LICENSE).
