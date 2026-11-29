# Emberfall Duel — build notes

A complete two-player fighting game, static files under `game/`, zero network
requests, system fonts only, playable in desktop Chrome with keyboard + mouse.

- **Fighters** (`game/src/fighters.js`, `poses.js`): two articulated fighters
  drawn from keyframed joint poses — Kaito (Ember School, crimson, headband
  tails, fast) and Vera (Frost Warden, teal, frost mohawk + fur collar, bulky
  and slower). Attacks are keyframed in three beats: windup (anticipation),
  strike at full extension with overshoot, follow-through recovery.
- **Combat** (`game/src/combat.js`, `config.js`): pose-driven hit detection —
  the striking joint the renderer draws is the one that can land. Light vs
  heavy differ in reach (74–80 vs 118–128), start-up (5–7 vs 13–16 ticks) and
  recovery (9–12 vs 20–24). Blocking takes chip damage + blockstun instead of
  full damage + hitstun. Hitstop freezes the fight 3–7 ticks per hit; heavy
  hits add screen shake; sparks mark every connection.
- **Match** (`game/src/match.js`): title screen (vs CPU / two players), round
  intros, 60-second rounds, best of three, KO and time-out endings, win poses,
  rematch / title flow.
- **CPU** (`game/src/ai.js`): plan-based opponent playing through the same
  input shape as a keyboard — approaches, mixes light/heavy by distance,
  blocks some incoming attacks, retreats and jumps in.
- **Presentation** (`game/src/render.js`, `audio.js`): dusk rooftop stage
  (pagoda silhouette, low sun, lanterns, drifting embers) painted once into a
  cached offscreen canvas; HUD with lagging damage ("ghost") health bars,
  round pips and a timer plate; synthesized WebAudio SFX (whoosh, hit, block,
  KO, bell) with no audio files.
- **Deterministic shots** (`?shot=cover|range|faceoff|ko`): staged real game
  states (heavy kick connecting, a heavy chop caught on a guard at full reach,
  the round-2 FIGHT! beat, the KO result) frozen for the maker's screenshots.

## Verification (headless Chromium, playwright-core)

| Check | Result |
|---|---|
| Shot scenes load (`?shot=` ×4) | 0 console errors, 0 failed requests |
| Versus playtest: walk + light (5 dmg) + heavy (11 dmg) land | pass |
| Block test: blocked light deals chip 1 only, guard state reads | pass |
| Jump: airborne yOff ≈ 120 px mid-jump | pass |
| CPU mode: AI closes distance and damages a passive P1 (100 → 44 in 7 s) | pass |
| Forced KO: roundEnd, winner credited, round-2 intro follows | pass |
| Frame rate during a live CPU fight (headless shell) | ≈ 59–61 fps |
| `main.ts` run twice, `diff -r` of the two `out/` trees | byte-identical |
| `out/` contents | only `game/`, `screenshots/`, `dossier.json` |
| dossier.json | 391,530 bytes (≤ 1.5 MiB) |
| game/ | 12 files, 64,224 bytes (≤ 993 files, ≤ 48 MiB) |
| Every game `.js` parses as an ES module | pass |

## Screenshots (1280×720, JPEG q82, real renders, never edited)

| File | Size | Shows |
|---|---|---|
| `1-cover.jpg` | 55,899 B | Kaito's heavy kick connecting at full extension, swoosh arc + sparks, Vera's health bar draining with its ghost segment, timer at 48 |
| `2-range.jpg` | 55,774 B | Vera's heavy chop caught on Kaito's block shield at the very end of its reach — the range difference and the block read |
| `3-faceoff.jpg` | 71,031 B | Round 2 FIGHT! beat: both fighters in stance, full bars, Kaito's round pip lit, per-player control plates |
| `4-ko.jpg` | 60,361 B | K.O.! — Vera flat on the deck, Kaito's fist raised, "KAITO TAKES THE ROUND", empty health bar |
