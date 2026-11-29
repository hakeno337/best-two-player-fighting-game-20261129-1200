// Emberfall Duel — the CPU opponent. It plays through the exact same input
// shape a keyboard produces, deciding in short plans: approach until a move is
// in range, mix light and heavy by distance, block some of what it sees coming,
// and back off now and then so a human can learn the match-up.

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EMPTY = { left: false, right: false, jumpPressed: false, block: false, lightPressed: false, heavyPressed: false, specialPressed: false };

export class AiController {
  constructor(seed = 7) {
    this.rand = mulberry32(seed);
    this.plan = 'approach';
    this.planT = 0;
    this.press = null; // 'light' | 'heavy' queued for this tick only
  }

  reset() {
    this.plan = 'approach';
    this.planT = 0;
    this.press = null;
  }

  pickPlan(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const r = this.rand();
    // React: the opponent just started an attack nearby — often worth a block.
    if (foe.state === 'attack' && dist < 190 && r < 0.55) return 'block';
    // A charged meter at projectile range: loose the special, sometimes.
    if (me.meter >= me.def.special.cost && dist > 250 && dist < 780 && r < 0.30) return 'special';
    if (dist > 330) return r < 0.14 ? 'jumpIn' : 'approach';
    if (dist > 170) {
      if (r < 0.55) return 'approach';
      if (r < 0.72) return 'heavy';
      if (r < 0.84) return 'jumpIn';
      return 'wait';
    }
    // In range: strike, mostly light (safe), heavy when it feels brave.
    if (r < 0.46) return 'light';
    if (r < 0.66) return 'heavy';
    if (r < 0.78) return 'block';
    if (r < 0.88) return 'retreat';
    return 'wait';
  }

  // Returns one tick of input for fighter `me` against `foe`.
  input(me, foe) {
    const out = { ...EMPTY };
    this.planT -= 1;
    if (this.planT <= 0) {
      this.plan = this.pickPlan(me, foe);
      this.planT = this.plan === 'block' ? 16 + this.rand() * 14
        : this.plan === 'wait' ? 12 + this.rand() * 12
        : this.plan === 'retreat' ? 14 + this.rand() * 10
        : 10 + this.rand() * 14;
    }
    const toward = foe.x >= me.x ? 'right' : 'left';
    const away = foe.x >= me.x ? 'left' : 'right';
    const dist = Math.abs(foe.x - me.x);
    const busy = me.state === 'attack' || me.state === 'hit';

    switch (this.plan) {
      case 'approach':
        out[toward] = true;
        if (dist < me.def.light.range + 46 && !busy && me.grounded) this.press = 'light';
        break;
      case 'retreat':
        out[away] = true;
        break;
      case 'block':
        out.block = true;
        break;
      case 'jumpIn':
        out[toward] = true;
        if (me.grounded && dist < 300 && this.planT % 9 === 0) out.jumpPressed = true;
        if (!me.grounded && dist < me.def.heavy.range + 40 && !busy) this.press = 'heavy';
        break;
      case 'light':
        if (dist > me.def.light.range + 34) out[toward] = true;
        else if (!busy && me.grounded) { this.press = 'light'; this.plan = 'wait'; this.planT = 10; }
        break;
      case 'heavy':
        if (dist > me.def.heavy.range + 26) out[toward] = true;
        else if (!busy && me.grounded) { this.press = 'heavy'; this.plan = 'wait'; this.planT = 16; }
        break;
      case 'special':
        if (dist < 230) out[away] = true; // keep the shot's range honest
        else if (!busy && me.grounded) { this.press = 'special'; this.plan = 'wait'; this.planT = 18; }
        break;
      default: // wait — hold ground, stay ready
        break;
    }
    if (this.press === 'light') { out.lightPressed = true; this.press = null; }
    if (this.press === 'heavy') { out.heavyPressed = true; this.press = null; }
    if (this.press === 'special') { out.specialPressed = true; this.press = null; }
    return out;
  }
}
