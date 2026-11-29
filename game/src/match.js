// Emberfall Duel — match flow: title, round intros, the fight itself, round
// endings (KO or time) and the match result. Best of three rounds; a round is
// 60 seconds; hitstop freezes the fight for a beat on every clean hit.

import { FIGHTER_DEFS, FLOOR_Y, ROUND_SECONDS, ROUNDS_TO_WIN, VIEW_W } from './config.js';
import { Fighter } from './fighters.js';
import { POSES } from './poses.js';
import { AiController } from './ai.js';
import { resolveProjectile, resolveStrike } from './combat.js';
import { IDLE_INPUT } from './input.js';

const P1_X = 430;
const P2_X = 850;
const INTRO_TICKS = 96;
const ROUND_END_TICKS = 185;

export class Match {
  constructor(sfx, sparks) {
    this.sfx = sfx;
    this.sparks = sparks;
    this.ai = new AiController(11);
    this.fighters = [
      new Fighter(FIGHTER_DEFS.kaito, P1_X, 1),
      new Fighter(FIGHTER_DEFS.vera, P2_X, -1),
    ];
    this.state = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.stateT = 0;
    this.mode = 'cpu';
    this.titleSel = 0;    // 0 = vs CPU, 1 = two players
    this.round = 1;
    this.wins = [0, 0];
    this.ticksLeft = ROUND_SECONDS * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.winner = -1;     // round winner index, -1 = draw / undecided
    this.matchWinner = -1;
    this.endKind = null;  // 'ko' | 'time'
    this.shotPin = null;  // staged-scene hook used by shots.js
    this.projectiles = []; // live special-move shots: { owner, x, y, vx, r, age }
    this.coverStrip = false; // cover-shot hook: draw the systems footer
  }

  get secondsLeft() { return Math.max(0, Math.ceil(this.ticksLeft / 60)); }

  startMatch(mode) {
    this.mode = mode;
    this.wins = [0, 0];
    this.round = 1;
    this.matchWinner = -1;
    this.fighters[0].meter = 0;
    this.fighters[1].meter = 0;
    this.ai.reset();
    this.startRound();
  }

  startRound() {
    this.fighters[0].reset(P1_X, 1);
    this.fighters[1].reset(P2_X, -1);
    this.ticksLeft = ROUND_SECONDS * 60;
    this.hitstop = 0;
    this.winner = -1;
    this.endKind = null;
    this.projectiles = [];
    this.state = 'intro';
    this.stateT = 0;
  }

  // A fighter's special releases: the shot leaves from where the casting
  // hand lands in the strike pose (the release tick still draws the windup,
  // a beat before the thrust the renderer settles into).
  spawnProjectile(ownerIdx) {
    const f = this.fighters[ownerIdx];
    const hand = POSES[`${f.def.id}SpecialStrike`].handF;
    this.projectiles.push({
      owner: ownerIdx,
      x: f.x + (hand[0] * f.def.scale + 16) * f.facing,
      y: FLOOR_Y - f.yOff + hand[1] * f.def.scale,
      vx: f.facing * f.def.special.speed,
      r: 15,
      age: 0,
    });
    this.sfx.cast(f.def.id === 'vera');
  }

  // Advance every live shot one tick; returns the first hit event, if any.
  stepProjectiles() {
    let event = null;
    const live = [];
    for (const p of this.projectiles) {
      p.age += 1;
      p.x += p.vx;
      if (p.age % 3 === 0) {
        const owner = this.fighters[p.owner];
        this.sparks.burst(p.x - Math.sign(p.vx) * p.r * 0.8, p.y, owner.def.colors.accent, 1, 0.7, 11, 2.4);
      }
      if (p.x < -40 || p.x > VIEW_W + 40) continue; // flew off the stage
      const ev = resolveProjectile(p, this.fighters[p.owner], this.fighters[1 - p.owner], this.sparks);
      if (ev) { if (!event) event = { ...ev, winner: p.owner }; continue; }
      live.push(p);
    }
    this.projectiles = live;
    return event;
  }

  beginRoundEnd(winner, kind) {
    this.winner = winner;
    this.endKind = kind;
    this.projectiles = [];
    if (winner >= 0) this.wins[winner] += 1;
    this.state = 'roundEnd';
    this.stateT = 0;
    if (kind === 'ko') {
      this.hitstop = 9;
      this.shake = 10;
      this.sfx.ko();
    } else {
      this.sfx.bell();
    }
  }

  matchDecided() {
    if (this.wins[0] >= ROUNDS_TO_WIN || this.wins[1] >= ROUNDS_TO_WIN) return true;
    return this.round >= 3 && this.wins[0] !== this.wins[1];
  }

  tick(p1Input, p2Input) {
    this.stateT += 1;
    this.shake *= 0.88;
    if (this.shake < 0.1) this.shake = 0;
    const [f1, f2] = this.fighters;

    switch (this.state) {
      case 'title':
      case 'matchEnd':
        f1.update(IDLE_INPUT, f2);
        f2.update(IDLE_INPUT, f1);
        this.sparks.update();
        break;

      case 'intro':
        f1.update(IDLE_INPUT, f2);
        f2.update(IDLE_INPUT, f1);
        this.sparks.update();
        if (this.stateT === INTRO_TICKS - 30) this.sfx.bell();
        if (this.stateT >= INTRO_TICKS) { this.state = 'fight'; this.stateT = 0; }
        break;

      case 'fight': {
        if (this.hitstop > 0) { this.hitstop -= 1; this.sparks.update(); break; }
        const in2 = this.mode === 'cpu' ? this.ai.input(f2, f1) : p2Input;
        f1.update(p1Input, f2);
        f2.update(in2, f1);
        if (f1.justStruck) this.sfx.whoosh(f1.attackKind === 'heavy');
        if (f2.justStruck) this.sfx.whoosh(f2.attackKind === 'heavy');
        const ev1 = resolveStrike(f1, f2, this.sparks);
        const ev2 = ev1 ? null : resolveStrike(f2, f1, this.sparks);
        const ev = ev1 || ev2;
        if (ev) {
          this.hitstop = Math.max(this.hitstop, ev.hitstop);
          if (ev.blocked) this.sfx.block();
          else { this.sfx.hit(ev.heavy); this.shake = Math.max(this.shake, ev.heavy ? 6 : 2.5); }
          if (ev.ko) { this.beginRoundEnd(ev1 ? 0 : 1, 'ko'); break; }
        }
        // Specials release, then the shots already flying advance.
        if (f1.justCast) this.spawnProjectile(0);
        if (f2.justCast) this.spawnProjectile(1);
        const pev = this.stepProjectiles();
        if (pev) {
          this.hitstop = Math.max(this.hitstop, pev.hitstop);
          if (pev.blocked) this.sfx.block();
          else { this.sfx.hit(true); this.shake = Math.max(this.shake, 6); }
          if (pev.ko) { this.beginRoundEnd(pev.winner, 'ko'); break; }
        }
        this.sparks.update();
        this.ticksLeft -= 1;
        if (this.ticksLeft <= 0) {
          const w = f1.health === f2.health ? -1 : (f1.health > f2.health ? 0 : 1);
          this.beginRoundEnd(w, 'time');
        }
        break;
      }

      case 'roundEnd': {
        if (this.hitstop > 0) { this.hitstop -= 1; this.sparks.update(); break; }
        f1.update(IDLE_INPUT, f2);
        f2.update(IDLE_INPUT, f1);
        if (this.stateT === 42 && this.winner >= 0) {
          const champ = this.fighters[this.winner];
          if (champ.state !== 'ko') champ.state = 'win';
        }
        this.sparks.update();
        if (this.stateT >= ROUND_END_TICKS) {
          if (this.matchDecided()) {
            this.matchWinner = this.wins[0] > this.wins[1] ? 0 : 1;
            const champ = this.fighters[this.matchWinner];
            if (champ.state !== 'ko') champ.state = 'win';
            this.state = 'matchEnd';
            this.stateT = 0;
          } else {
            this.round += 1;
            this.startRound();
          }
        }
        break;
      }
    }
  }

  // What the centre of the screen should be saying right now, if anything.
  banner() {
    switch (this.state) {
      case 'intro':
        return this.stateT < INTRO_TICKS - 30
          ? { big: `ROUND ${this.round}`, small: 'First to take 2 rounds takes the match' }
          : { big: 'FIGHT!', small: '' };
      case 'roundEnd': {
        const big = this.endKind === 'ko' ? 'K.O.!' : 'TIME UP';
        const small = this.winner >= 0
          ? `${this.fighters[this.winner].def.name} TAKES THE ROUND`
          : 'THE ROUND IS DRAWN';
        return { big, small };
      }
      case 'matchEnd':
        return { big: `${this.fighters[this.matchWinner].def.name} WINS`, small: 'THE MATCH IS DECIDED' };
      default:
        return null;
    }
  }
}
