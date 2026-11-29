[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun rank · hakeno337](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hakeno337/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun reward · hakeno337](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hakeno337/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Emberfall Duel — a two-player fighting game

Two fighters on a rooftop deck at dusk: **Kaito** of the Ember School (fast, a
whipping flame kick) against **Vera**, Frost Warden (slower, a long overhead
glacier chop). Play a friend on one keyboard, or face Vera's CPU — she reads,
blocks and punishes. Best of three rounds, 60 seconds a round.

- **Player 1:** A/D move · W jump · S block · F light · G heavy · H special
- **Player 2:** ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special
- Light attacks are quick and short; heavy attacks reach far but recover
  slowly. Hold block to guard — blocked hits deal only chip damage.
- Landing and taking hits charges the **meter** under your health bar. At 50
  meter, loose your special: Kaito hurls an **Ember Bolt** fireball, Vera a
  **Glacier Shard** of ice — full-screen pressure no fist can match.
- Hits freeze the action for a beat (hitstop), sparks mark every connection,
  and a clean heavy shakes the screen.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
requests. `node main.ts` is the make.fun hand-in program: it copies `game/`
and `screenshots/` to the output directory and writes `dossier.json` with the
vendored library in `vendor/makefun-game.ts`.

## Layout

| File | Job |
|---|---|
| `game/src/config.js` | Arena, match rules, per-fighter frame data, key maps |
| `game/src/poses.js` | Keyframed poses (windup / strike / recover) and blending |
| `game/src/fighters.js` | Fighter state machine, movement, attacks, current pose |
| `game/src/combat.js` | Pose-driven hit resolution, projectiles and the spark field |
| `game/src/ai.js` | The CPU opponent, playing through the same input shape |
| `game/src/match.js` | Match flow: intros, timer, rounds, KO and results |
| `game/src/render.js` | Stage, fighters, HUD and screens (canvas 2D) |
| `game/src/input.js` | Keyboard levels and per-tick press edges |
| `game/src/audio.js` | Synthesized WebAudio sound effects |
| `game/src/shots.js` | Deterministic staged scenes for the screenshots |
| `game/src/main.js` | Boot and the fixed-timestep loop |

MIT licensed — see `LICENSE`.
