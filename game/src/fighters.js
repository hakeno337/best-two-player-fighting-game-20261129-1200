// Emberfall Duel — a fighter: state machine, movement, attacks and the pose
// it is in right now. Combat (combat.js) reads strikePoint() and the body box
// from here, so the animation and the hit detection can never disagree.

import { BODY_HALF, BODY_HEIGHT, FLOOR_Y, GRAVITY, JUMP_VELOCITY, MAX_HEALTH, MAX_METER, STAGE_MAX_X, STAGE_MIN_X } from './config.js';
import { POSES, clamp01, clonePose, easeInOut, easeInQuad, easeOutCubic, lerpPose } from './poses.js';

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.startX = x;
    this.startFacing = facing;
    this.meter = 0; // special-move meter; survives rounds, zeroed per match
    this.reset(x, facing);
  }

  reset(x = this.startX, facing = this.startFacing) {
    this.x = x;
    this.facing = facing;
    this.yOff = 0;            // height above the deck
    this.vy = 0;
    this.vx = 0;              // pushback / lunge velocity
    this.health = MAX_HEALTH;
    this.state = 'idle';      // idle | walk | block | attack | hit | ko | win
    this.stateT = 0;
    this.walkPhase = 0;
    this.breathT = Math.random() * 60;
    this.attackKind = null;   // 'light' | 'heavy' | 'special'
    this.attackDef = null;
    this.hasHit = false;
    this.castDone = false;    // the special's projectile has been released
    this.justCast = false;    // set on the release tick; match.js spawns the shot
    this.justStruck = false;  // set on the first active tick (the whoosh moment)
    this.stunLeft = 0;
    this.blockDip = 0;
    this.koBounceDone = false;
  }

  get grounded() { return this.yOff <= 0; }

  attackTotal() {
    const a = this.attackDef;
    return a ? a.startup + a.active + a.recover : 0;
  }

  attackPhase() {
    if (this.state !== 'attack') return null;
    const a = this.attackDef;
    const t = this.stateT;
    if (t < a.startup) return 'startup';
    if (t < a.startup + a.active) return 'active';
    return 'recover';
  }

  startAttack(kind) {
    // A special is gated on the meter: not enough charge, nothing comes out.
    if (kind === 'special') {
      if (this.meter < this.def.special.cost) return;
      this.meter -= this.def.special.cost;
    }
    this.state = 'attack';
    this.stateT = 0;
    this.attackKind = kind;
    this.attackDef = this.def[kind];
    this.hasHit = false;
    this.castDone = false;
    this.justStruck = false;
  }

  gainMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  // Called by combat.js when this fighter is on the receiving end.
  takeHit(attack, blocked) {
    const chip = attack.damage <= 6 ? 1 : 2;
    this.health = Math.max(0, this.health - (blocked ? chip : attack.damage));
    this.vx = attack.push * (this.x < attack.fromX ? -1 : 1) * (blocked ? 0.55 : 1);
    if (blocked) {
      this.state = 'block';
      this.stunLeft = attack.damage <= 6 ? 6 : 10;
      this.blockDip = 5;
    } else {
      this.state = this.health <= 0 ? 'ko' : 'hit';
      this.stunLeft = attack.hitstun;
      if (this.health <= 0) this.vy = Math.max(this.vy, 3.2); // a small launch on the KO blow
    }
    this.stateT = 0;
    this.attackKind = null;
    this.attackDef = null;
  }

  update(input, opponent) {
    this.breathT += 1;
    this.justStruck = false;
    this.justCast = false;
    if (this.blockDip > 0) this.blockDip -= 1;

    // Gravity and pushback always apply.
    if (!this.grounded || this.vy > 0) {
      this.vy -= GRAVITY;
      this.yOff += this.vy;
      if (this.yOff <= 0) {
        this.yOff = 0;
        if (this.state === 'ko' && this.vy < -5 && !this.koBounceDone) {
          this.vy = 2.4; // one dead bounce off the deck, then stillness
          this.koBounceDone = true;
        } else this.vy = 0;
      }
    }
    this.x += this.vx;
    this.vx *= this.grounded ? 0.72 : 0.92;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;
    this.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, this.x));
    // Fighters cannot walk through each other.
    if (this.state !== 'ko' && opponent.state !== 'ko' && Math.abs(this.x - opponent.x) < BODY_HALF * 1.5 && Math.abs(this.yOff - opponent.yOff) < 40) {
      const push = (BODY_HALF * 1.5 - Math.abs(this.x - opponent.x)) / 2;
      this.x += this.x < opponent.x ? -push : push;
      this.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, this.x));
    }

    if (this.state === 'ko' || this.state === 'win') return;
    this.stateT += 1;

    if (this.state === 'hit') {
      if (this.stateT >= this.stunLeft) { this.state = 'idle'; this.stateT = 0; }
      return;
    }

    if (this.state === 'attack') {
      const a = this.attackDef;
      const phase = this.attackPhase();
      if (phase === 'active' && !this.justStruck && this.stateT === a.startup) this.justStruck = true;
      // The special releases its projectile on the first active tick.
      if (this.attackKind === 'special' && phase === 'active' && !this.castDone) {
        this.castDone = true;
        this.justCast = true;
      }
      // A heavy attack lunges: the body travels with the strike.
      if (a.lunge && (phase === 'startup' && this.stateT >= a.startup - 4 || phase === 'active')) {
        this.x += this.facing * a.lunge;
        this.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, this.x));
      }
      if (this.stateT >= this.attackTotal()) { this.state = 'idle'; this.stateT = 0; this.attackKind = null; this.attackDef = null; }
      return;
    }

    if (this.state === 'block') {
      if (this.stunLeft > 0) { this.stunLeft -= 1; return; }
      if (!(input.block && this.grounded)) { this.state = 'idle'; this.stateT = 0; }
      else return;
    }

    // Neutral: face the opponent, then act on input.
    if (this.grounded && opponent.state !== 'ko') this.facing = opponent.x >= this.x ? 1 : -1;
    if (input.specialPressed) { this.startAttack('special'); return; }
    if (input.lightPressed) { this.startAttack('light'); return; }
    if (input.heavyPressed) { this.startAttack('heavy'); return; }
    if (input.block && this.grounded) { this.state = 'block'; this.stateT = 0; return; }
    if (input.jumpPressed && this.grounded) this.vy = -JUMP_VELOCITY;

    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    if (move !== 0) {
      this.x += move * this.def.walkSpeed * (this.grounded ? 1 : 0.45);
      this.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, this.x));
      if (this.grounded) { this.state = 'walk'; this.walkPhase += 0.17; }
    } else if (this.grounded) this.state = 'idle';
  }

  // The pose the renderer draws and combat measures, for this exact tick.
  getPose() {
    const s = this.def.scale;
    let p;
    switch (this.state) {
      case 'ko': {
        const t = easeOutCubic(clamp01(this.stateT / 16));
        p = lerpPose(POSES.hit, POSES.ko, t);
        break;
      }
      case 'win': {
        p = clonePose(POSES.win);
        const bob = Math.sin(this.breathT * 0.09) * 2;
        p.chest[1] += bob; p.head[1] += bob; p.handF[1] += bob;
        break;
      }
      case 'hit': {
        p = clonePose(POSES.hit);
        const shake = Math.max(0, 3.2 - this.stateT * 0.35);
        p.chest[0] += Math.sin(this.stateT * 2.2) * shake;
        p.head[0] += Math.sin(this.stateT * 2.2) * shake * 1.3;
        break;
      }
      case 'block': {
        p = clonePose(POSES.block);
        if (this.blockDip > 0) { p.pelvis[1] += this.blockDip * 0.5; p.chest[0] -= this.blockDip * 0.8; }
        break;
      }
      case 'attack': {
        const cap = this.attackKind[0].toUpperCase() + this.attackKind.slice(1);
        const windup = this.attackKind === 'light' ? POSES.lightWindup : POSES[`${this.def.id}${cap}Windup`];
        const strike = this.attackKind === 'light' ? POSES.lightStrike : POSES[`${this.def.id}${cap}Strike`];
        const a = this.attackDef;
        const phase = this.attackPhase();
        if (phase === 'startup') {
          p = lerpPose(POSES.idle, windup, easeInQuad(clamp01(this.stateT / a.startup)));
        } else if (phase === 'active') {
          const snap = easeOutCubic(clamp01((this.stateT - a.startup) / 2));
          p = lerpPose(windup, strike, snap);
          // Overshoot: the striking limb presses a touch past its mark mid-swing.
          const limb = a.limb;
          const over = Math.sin(Math.PI * clamp01((this.stateT - a.startup) / a.active)) * 7;
          p[limb][0] += over;
        } else {
          const t = clamp01((this.stateT - a.startup - a.active) / a.recover);
          const dip = clonePose(strike);
          dip[a.limb][1] += 7; dip[a.limb][0] += 3; // follow-through: the limb drops through
          p = t < 0.3 ? lerpPose(strike, dip, t / 0.3) : lerpPose(dip, POSES.idle, easeInOut((t - 0.3) / 0.7));
        }
        break;
      }
      case 'walk': {
        p = clonePose(POSES.idle);
        const sw = Math.sin(this.walkPhase);
        const sw2 = Math.sin(this.walkPhase + Math.PI);
        p.kneeF[0] += sw * 13; p.footF[0] += sw * 20; p.footF[1] -= Math.max(0, sw2) * 7;
        p.kneeB[0] += sw2 * 13; p.footB[0] += sw2 * 20; p.footB[1] -= Math.max(0, sw) * 7;
        p.handF[0] += sw2 * 5; p.handB[0] += sw * 5;
        const bob = Math.abs(Math.sin(this.walkPhase)) * 3;
        p.pelvis[1] += bob; p.chest[1] += bob; p.head[1] += bob;
        break;
      }
      default: {
        if (!this.grounded) {
          p = clonePose(POSES.jump);
          if (this.vy < -3) { p.footF[1] += 10; p.footB[1] += 12; p.kneeF[1] += 6; p.kneeB[1] += 8; }
        } else {
          p = clonePose(POSES.idle);
          const b = Math.sin(this.breathT * 0.075) * 1.7;
          p.chest[1] += b; p.head[1] += b; p.handF[1] += b * 0.7; p.handB[1] += b * 0.7;
        }
      }
    }
    if (s !== 1) for (const j of Object.keys(p)) { p[j][0] *= s; p[j][1] *= s; }
    return p;
  }

  jointWorld(pose, joint) {
    return {
      x: this.x + pose[joint][0] * this.facing,
      y: FLOOR_Y - this.yOff + pose[joint][1],
    };
  }

  // World position of the striking limb while the attack is live, else null.
  // A special has no melee strike — its projectile does the hitting.
  strikePoint() {
    if (this.attackKind === 'special') return null;
    if (this.state !== 'attack' || this.attackPhase() !== 'active' || this.hasHit) return null;
    const pose = this.getPose();
    const pt = this.jointWorld(pose, this.attackDef.limb);
    pt.radius = 17 * this.def.scale;
    return pt;
  }

  bodyBox() {
    return {
      x0: this.x - BODY_HALF * this.def.scale,
      x1: this.x + BODY_HALF * this.def.scale,
      y0: FLOOR_Y - this.yOff - BODY_HEIGHT * this.def.scale,
      y1: FLOOR_Y - this.yOff + 4,
    };
  }
}
