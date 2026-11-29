// Emberfall Duel — hit resolution and the spark field.
// Resolution is pose-driven: an attack lands when the attacker's striking joint
// (from fighters.js strikePoint) overlaps the defender's body box during the
// attack's active ticks. A defender in the block state takes chip damage and
// blockstun instead of hitstun — that difference is the game's defensive read.

export class SparkField {
  constructor() {
    this.parts = [];
  }

  burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      if (this.parts.length > 260) return;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.parts.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6,
        life: life * (0.6 + Math.random() * 0.7), maxLife: life,
        size: size * (0.6 + Math.random() * 0.8), color,
        drag: 0.94, grav: 0.12,
      });
    }
  }

  hitSparks(x, y, accent, heavy) {
    this.burst(x, y, '#ffffff', heavy ? 12 : 6, heavy ? 5.2 : 3.8, 16, 3.2);
    this.burst(x, y, accent, heavy ? 20 : 10, heavy ? 6.4 : 4.6, 22, 2.6);
    this.burst(x, y, '#ffd23e', heavy ? 8 : 4, 3.2, 13, 2.2);
  }

  blockSparks(x, y) {
    this.burst(x, y, '#bfeaff', 10, 3.6, 15, 2.6);
    this.burst(x, y, '#ffffff', 5, 2.6, 11, 2.2);
  }

  dust(x, y) {
    this.burst(x, y, 'rgba(214,186,150,0.7)', 5, 1.4, 20, 3.4);
  }

  update() {
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy;
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav;
      p.life -= 1;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.parts) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// Try to land attacker's live strike on defender. Returns an event object when
// something connects ({ blocked, heavy, ko, x, y }) or null.
export function resolveStrike(attacker, defender, sparks) {
  const pt = attacker.strikePoint();
  if (!pt) return null;
  const box = defender.bodyBox();
  const cx = Math.max(box.x0, Math.min(box.x1, pt.x));
  const cy = Math.max(box.y0, Math.min(box.y1, pt.y));
  const dx = pt.x - cx;
  const dy = pt.y - cy;
  if (dx * dx + dy * dy > pt.radius * pt.radius) return null;

  attacker.hasHit = true;
  const atk = { ...attacker.attackDef, fromX: attacker.x };
  const blocked = defender.state === 'block' && defender.grounded;
  defender.takeHit(atk, blocked);
  // Fighting charges the meter: landing a hit pays the most, taking one pays
  // a little, so a special is always a few exchanges away.
  attacker.gainMeter(blocked ? 6 : attacker.attackKind === 'heavy' ? 18 : 13);
  defender.gainMeter(blocked ? 4 : 9);
  if (blocked) sparks.blockSparks(cx, cy);
  else sparks.hitSparks(cx, cy, attacker.def.colors.accent, attacker.attackKind === 'heavy');
  return {
    blocked,
    heavy: attacker.attackKind === 'heavy',
    ko: defender.health <= 0,
    x: cx, y: cy,
    hitstop: blocked ? 2 : atk.hitstop,
  };
}

// Try to land a flying projectile on a fighter. Same event shape as
// resolveStrike, or null when it passes by.
export function resolveProjectile(proj, owner, defender, sparks) {
  const box = defender.bodyBox();
  const cx = Math.max(box.x0, Math.min(box.x1, proj.x));
  const cy = Math.max(box.y0, Math.min(box.y1, proj.y));
  const dx = proj.x - cx;
  const dy = proj.y - cy;
  if (dx * dx + dy * dy > proj.r * proj.r) return null;

  const atk = { ...owner.def.special, fromX: proj.x };
  const blocked = defender.state === 'block' && defender.grounded;
  defender.takeHit(atk, blocked);
  owner.gainMeter(blocked ? 3 : 8);
  defender.gainMeter(blocked ? 4 : 9);
  if (blocked) sparks.blockSparks(cx, cy);
  else sparks.hitSparks(cx, cy, owner.def.colors.accent, true);
  return {
    blocked,
    heavy: true,
    ko: defender.health <= 0,
    x: cx, y: cy,
    hitstop: blocked ? 2 : atk.hitstop,
  };
}
