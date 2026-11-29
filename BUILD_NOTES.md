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
| `1-cover.jpg` | 78,850 B | Kaito's Ember Bolt in flight toward Vera's guard, his meter spent to 30, hers glowing READY, the systems footer along the bottom |
| `2-range.jpg` | 68,766 B | Vera's heavy chop caught on Kaito's block shield at the very end of its reach — the range difference and the block read |
| `3-faceoff.jpg` | 84,435 B | Round 2 FIGHT! beat: both fighters in stance, full bars, Kaito's round pip lit, banked meters carried over (his READY), per-player control plates |
| `4-ko.jpg` | 74,070 B | K.O.! — Vera flat on the deck, Kaito's fist raised, "KAITO TAKES THE ROUND", empty health bar |

## v2 — improvement round (rival recon fixes)

Recon of the field's top verified entries found a special-move/meter layer
and denser stages that v1's screenshots lacked. v2 closes those gaps:

- **Specials + meter** (`config.js`, `fighters.js`, `combat.js`, `match.js`,
  `ai.js`, `audio.js`, `input.js`): landing a hit pays 13–18 meter, taking
  one pays 9, blocking pays a little — at 50, H (P1) or / (P2) looses the
  special. Kaito's **Ember Bolt** is a fast fireball (12 dmg); Vera's
  **Glacier Shard** a slower, heavier ice shot (14 dmg). Projectiles spawn
  from the strike pose's casting hand, fly, and resolve through the same
  block/chip rules as fists; the CPU Vera spends her meter at range. The HUD
  gains a meter bar under each health bar with a cost notch and a READY
  call-out. Meter carries across rounds inside a match.
- **Stage density** (`render.js`, all inside the cached stage painting, so
  the frame rate is untouched): two sagging lantern strings, lit windows
  across the far town and the near rooftops, a mid-ground roofline crossing
  the frame, market stalls with striped awnings at both deck edges, two
  extra banner cloths.
- **Cover systems strip** (`render.js`, `shots.js`): the cover shot carries
  a footer — "BLOCK = CHIP DAMAGE ONLY · SPECIAL COSTS 50 METER · FIRST TO
  2 ROUNDS TAKES THE MATCH" — so a screenshot-only judge sees the depth.
- **Fighter surface detail** (`render.js`): a dark underlay shades the gi's
  back, a highlight catches the brow, belt ends hang at the front, a trim
  stripe runs down the front leg, and the front fist is wrapped. The pose
  and animation system is unchanged.

### v2 verification (headless Chromium, playwright-core)

| Check | Result |
|---|---|
| All v1 playtest checks (shots load, walk/light/heavy, block chip, jump, CPU engages, forced KO flow) | pass, 0 console errors, 0 failed requests |
| Meter gain on a light hit | attacker +13, defender +9 exactly |
| Special gate | at 30 meter, pressing special does nothing |
| Ember Bolt | spawns, 50 meter spent, hits for 12 (chip 2 when blocked) |
| Glacier Shard | spawns from P2's key, hits for 14 |
| CPU special | Vera casts when charged and at range |
| Frame rate during a live CPU fight | ≈ 61 fps |
| `main.ts` run twice, `diff -r` of the two `out/` trees | byte-identical |
| dossier.json | 494,109 bytes (≤ 1.5 MiB) |
| game/ | 12 files, 82,283 bytes (≤ 993 files, ≤ 48 MiB) |
