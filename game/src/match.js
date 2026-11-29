// Emberfall Duel — match flow: title, round intros, the fight itself, round
// endings (KO or time) and the match result. Best of three rounds; a round is
// 60 seconds; hitstop freezes the fight for a beat on every clean hit.

import { FIGHTER_DEFS, ROUND_SECONDS, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighters.js';
import { AiController } from './ai.js';
import { resolveStrike } from './combat.js';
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
  }

  get secondsLeft() { return Math.max(0, Math.ceil(this.ticksLeft / 60)); }

  startMatch(mode) {
    this.mode = mode;
    this.wins = [0, 0];
    this.round = 1;
    this.matchWinner = -1;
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
    this.state = 'intro';
    this.stateT = 0;
  }

  beginRoundEnd(winner, kind) {
    this.winner = winner;
    this.endKind = kind;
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
