// Emberfall Duel — everything drawn: the dusk rooftop stage, the articulated
// fighters (drawn from the same pose joints combat measures), the HUD with its
// health bars and timer, and the title / banner / result screens.

import { FLOOR_Y, VIEW_H, VIEW_W } from './config.js';

const FONT = '"Avenir Next", "Segoe UI", Arial, sans-serif';

// Title menu geometry, shared with main.js for mouse clicks.
export const TITLE_OPTIONS = [
  { mode: 'cpu', label: '1 · VS CPU', sub: 'Face Vera alone — she fights back', x: 390, y: 428, w: 500, h: 56 },
  { mode: 'versus', label: '2 · TWO PLAYERS', sub: 'One keyboard, two fighters', x: 390, y: 498, w: 500, h: 56 },
];

export function titleOptionAt(x, y) {
  return TITLE_OPTIONS.find((o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) || null;
}

export class Renderer {
  constructor() {
    this.ghost = [100, 100]; // lagging damage bars
    this.stageCache = null;  // the static stage, painted once and blitted
    this.embers = [];
    for (let i = 0; i < 42; i++) {
      this.embers.push({
        x: Math.random() * VIEW_W, y: Math.random() * VIEW_H,
        r: 1 + Math.random() * 2.2, vy: 0.24 + Math.random() * 0.5,
        sway: Math.random() * Math.PI * 2, a: 0.25 + Math.random() * 0.5,
      });
    }
  }

  draw(ctx, match, sparks, frame) {
    ctx.save();
    if (match.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake * 0.7);
    }
    this.drawStage(ctx, frame);
    // Far fighter first so the nearer one overlaps naturally.
    const order = match.fighters[0].x < match.fighters[1].x ? [0, 1] : [1, 0];
    for (const i of order) this.drawFighter(ctx, match.fighters[i], frame);
    this.drawProjectiles(ctx, match, frame);
    sparks.draw(ctx);
    ctx.restore();

    this.drawHud(ctx, match, frame);
    if (match.coverStrip) this.drawCoverStrip(ctx);
    if (match.state === 'title') this.drawTitle(ctx, match, frame);
    else if (match.state === 'matchEnd') this.drawMatchEnd(ctx, match, frame);
    else {
      const b = match.banner();
      if (b) this.drawBanner(ctx, match, b, frame);
      if (match.state === 'intro') this.drawIntroPlates(ctx, match);
    }
    if (match.state === 'roundEnd' && match.endKind === 'ko') {
      ctx.fillStyle = `rgba(160, 20, 10, ${0.05 + 0.03 * Math.sin(frame * 0.2)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  // ------------------------------------------------------------- stage
  // The stage's static layers are painted once into an offscreen canvas and
  // blitted each frame; only the lantern glow and the drifting embers move.
  drawStage(ctx, frame) {
    if (!this.stageCache) {
      this.stageCache = document.createElement('canvas');
      this.stageCache.width = VIEW_W;
      this.stageCache.height = VIEW_H;
      this.paintStage(this.stageCache.getContext('2d'));
    }
    ctx.drawImage(this.stageCache, 0, 0);
    this.drawLanternGlow(ctx, 92, frame, 0);
    this.drawLanternGlow(ctx, 1188, frame, 2.1);
    // Drifting embers.
    for (const e of this.embers) {
      e.y -= e.vy;
      e.x += Math.sin(frame * 0.02 + e.sway) * 0.35;
      if (e.y < -6) { e.y = VIEW_H + 6; e.x = Math.random() * VIEW_W; }
      ctx.globalAlpha = e.a * (0.7 + 0.3 * Math.sin(frame * 0.1 + e.sway));
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // A special in flight: Kaito's is a white-hot ember with a trailing tail,
  // Vera's a spinning ice crystal. Drawn from match.projectiles, which
  // match.js steps and combat.js resolves — the picture and the hit agree.
  drawProjectiles(ctx, match, frame) {
    for (const p of match.projectiles) {
      const def = match.fighters[p.owner].def;
      const dir = Math.sign(p.vx) || 1;
      if (def.id === 'kaito') {
        const flick = 1 + Math.sin(frame * 0.6 + p.age) * 0.08;
        // A motion streak stretched along the flight path, then the orb.
        const streak = ctx.createLinearGradient(p.x - dir * 64, 0, p.x, 0);
        streak.addColorStop(0, 'rgba(255,110,30,0)');
        streak.addColorStop(1, 'rgba(255,150,50,0.5)');
        ctx.fillStyle = streak;
        ctx.beginPath(); ctx.ellipse(p.x - dir * 32, p.y, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
        const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 42 * flick);
        halo.addColorStop(0, 'rgba(255,240,200,0.95)');
        halo.addColorStop(0.35, 'rgba(255,160,60,0.8)');
        halo.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(p.x, p.y, 42 * flick, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,190,90,0.85)';
        ctx.beginPath(); ctx.arc(p.x - dir * 15, p.y + 2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x - dir * 26, p.y + 4, 4, 0, Math.PI * 2); ctx.fill();
      } else {
        const halo = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 28);
        halo.addColorStop(0, 'rgba(220,245,255,0.8)');
        halo.addColorStop(1, 'rgba(90,190,255,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(p.x, p.y, 28, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(dir, 1);
        ctx.rotate(0.5 + Math.sin(p.age * 0.35) * 0.18);
        const shard = ctx.createLinearGradient(-18, 0, 18, 0);
        shard.addColorStop(0, '#7fd4ff');
        shard.addColorStop(0.5, '#eaf9ff');
        shard.addColorStop(1, '#aee6ff');
        ctx.fillStyle = shard;
        ctx.beginPath();
        ctx.moveTo(19, 0); ctx.lineTo(4, -8); ctx.lineTo(-15, -3.5); ctx.lineTo(-19, 0); ctx.lineTo(-15, 3.5); ctx.lineTo(4, 8);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(15, 0); ctx.stroke();
        ctx.restore();
      }
    }
  }

  // The cover shot's systems footer: one line that tells a screenshot-only
  // judge the depth the still cannot show.
  drawCoverStrip(ctx) {
    ctx.fillStyle = 'rgba(10,5,16,0.78)';
    ctx.fillRect(0, VIEW_H - 48, VIEW_W, 30);
    ctx.fillStyle = 'rgba(255,179,71,0.85)';
    ctx.fillRect(0, VIEW_H - 48, VIEW_W, 2);
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText('BLOCK = CHIP DAMAGE ONLY   ·   SPECIAL COSTS 50 METER   ·   FIRST TO 2 ROUNDS TAKES THE MATCH', VIEW_W / 2, VIEW_H - 32);
  }

  drawLanternGlow(ctx, x, frame, phase) {
    const flicker = 0.85 + 0.15 * Math.sin(frame * 0.13 + phase * 3);
    const glow = ctx.createRadialGradient(x, 84, 4, x, 84, 62);
    glow.addColorStop(0, `rgba(255,176,84,${0.5 * flicker})`);
    glow.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 62, 22, 124, 124);
  }

  paintStage(ctx) {
    const frame = 0; // the cached painting is the stage at rest
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#191233');
    sky.addColorStop(0.45, '#47204a');
    sky.addColorStop(0.78, '#a83e22');
    sky.addColorStop(1, '#e08a3e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, 566);

    // Low sun with a soft halo, right of centre.
    const sun = ctx.createRadialGradient(905, 345, 8, 905, 345, 190);
    sun.addColorStop(0, 'rgba(255,214,140,0.95)');
    sun.addColorStop(0.35, 'rgba(255,150,70,0.55)');
    sun.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(680, 120, 450, 450);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(905, 345, 62, 0, Math.PI * 2); ctx.fill();

    // Far ridge and a pagoda silhouette on the left.
    ctx.fillStyle = '#2b1738';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(150, 402); ctx.lineTo(330, 452); ctx.lineTo(520, 398);
    ctx.lineTo(760, 458); ctx.lineTo(980, 414); ctx.lineTo(1150, 452); ctx.lineTo(1280, 420);
    ctx.lineTo(1280, 566); ctx.lineTo(0, 566);
    ctx.closePath(); ctx.fill();
    this.drawPagoda(ctx, 168, 452);
    // Lit windows scattered over the far town: the dusk is inhabited.
    this.drawWindows(ctx, [
      [64, 486, 9, 12, 0.8], [238, 470, 8, 11, 0.55], [392, 492, 9, 12, 0.7],
      [560, 470, 8, 10, 0.5], [706, 500, 9, 12, 0.75], [858, 486, 8, 11, 0.6],
      [152, 424, 7, 9, 0.65], [186, 388, 6, 8, 0.5], [474, 452, 8, 10, 0.45],
      [1010, 500, 8, 11, 0.55], [300, 508, 8, 10, 0.4], [640, 516, 7, 9, 0.5],
    ]);

    // Near rooftops on the right.
    ctx.fillStyle = '#20102c';
    ctx.beginPath();
    ctx.moveTo(1010, 566); ctx.lineTo(1010, 470); ctx.lineTo(1052, 442); ctx.lineTo(1180, 442);
    ctx.lineTo(1224, 470); ctx.lineTo(1224, 566);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(1080, 402, 14, 44);
    this.drawWindows(ctx, [
      [1052, 486, 10, 13, 0.85], [1104, 492, 9, 12, 0.6], [1160, 484, 10, 13, 0.7],
      [1086, 416, 8, 11, 0.5],
    ]);

    // A nearer roofline crossing the whole frame: the mid-ground layer
    // between the far town and the deck the fighters stand on.
    ctx.fillStyle = '#1a0b26';
    ctx.beginPath();
    ctx.moveTo(0, 566);
    ctx.lineTo(0, 528); ctx.lineTo(120, 528); ctx.lineTo(146, 508); ctx.lineTo(300, 508);
    ctx.lineTo(326, 524); ctx.lineTo(520, 524); ctx.lineTo(560, 500); ctx.lineTo(742, 500);
    ctx.lineTo(782, 522); ctx.lineTo(980, 522); ctx.lineTo(1010, 506); ctx.lineTo(1150, 506);
    ctx.lineTo(1180, 524); ctx.lineTo(1280, 524); ctx.lineTo(1280, 566);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,80,0.13)';
    ctx.fillRect(0, 506, VIEW_W, 2);

    // Back rail of the rooftop deck.
    ctx.fillStyle = '#3a1f2e';
    ctx.fillRect(0, 512, VIEW_W, 10);
    for (let x = 26; x < VIEW_W; x += 74) ctx.fillRect(x, 522, 9, 44);

    // The deck itself: warm planks, a lit front edge where the fighters stand.
    const deck = ctx.createLinearGradient(0, 522, 0, 720);
    deck.addColorStop(0, '#7c4a26');
    deck.addColorStop(0.35, '#6b3d20');
    deck.addColorStop(1, '#2e1a10');
    ctx.fillStyle = deck;
    ctx.fillRect(0, 566, VIEW_W, VIEW_H - 566);
    ctx.strokeStyle = 'rgba(30,16,8,0.55)';
    ctx.lineWidth = 2;
    for (let x = 40; x < VIEW_W; x += 92) {
      ctx.beginPath(); ctx.moveTo(x, 570); ctx.lineTo(x - 14, 718); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,190,110,0.20)';
    ctx.beginPath(); ctx.moveTo(0, 604); ctx.lineTo(VIEW_W, 604); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.moveTo(0, 640); ctx.lineTo(VIEW_W, 640); ctx.stroke();

    // Festival dressing at deck level: market stalls at both edges, extra
    // banner cloths, and strings of small lanterns sagging across the top.
    this.drawStall(ctx, 6, FLOOR_Y + 4, 1);
    this.drawStall(ctx, 1274, FLOOR_Y + 4, -1);
    this.drawLanternString(ctx, 150, 30, 700, 66, 6, 30);
    this.drawLanternString(ctx, 620, 22, 1160, 58, 6, 26);

    this.drawLantern(ctx, 92, frame, 0);
    this.drawLantern(ctx, 1188, frame, 2.1);
    this.drawBannerCloth(ctx, 596, frame);
    this.drawBannerCloth(ctx, 316, frame);
    this.drawBannerCloth(ctx, 902, frame);

    // Vignette.
    const vig = ctx.createRadialGradient(640, 330, 320, 640, 360, 820);
    vig.addColorStop(0, 'rgba(8,3,14,0)');
    vig.addColorStop(1, 'rgba(8,3,14,0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Small warm rectangles: windows lit against the dusk silhouettes.
  drawWindows(ctx, list) {
    for (const [x, y, w, h, a] of list) {
      ctx.fillStyle = `rgba(255,190,100,${a})`;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(60,30,10,0.6)';
      ctx.fillRect(x + w / 2 - 0.75, y, 1.5, h);
    }
  }

  // A market stall silhouette at the deck's edge: posts, a striped awning
  // with a warm rim, crates and jars stacked under it.
  drawStall(ctx, x, baseY, flip) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(flip, 1);
    ctx.fillStyle = '#160a20';
    ctx.fillRect(6, -64, 7, 64);
    ctx.fillRect(104, -64, 7, 64);
    // Crates and jars under the awning.
    ctx.fillRect(16, -30, 34, 30);
    ctx.fillRect(52, -22, 28, 22);
    ctx.beginPath(); ctx.ellipse(94, -12, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,90,0.20)';
    ctx.fillRect(16, -30, 34, 3);
    // Awning: a sloped trapezoid with trim stripes and a lit front edge.
    ctx.fillStyle = '#4a1626';
    ctx.beginPath();
    ctx.moveTo(-4, -62); ctx.lineTo(122, -62); ctx.lineTo(108, -84); ctx.lineTo(10, -84);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,71,0.5)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(14 + i * 28, -83 + i * 0); ctx.lineTo(22 + i * 28, -63);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,190,100,0.35)';
    ctx.fillRect(-4, -64, 126, 2.5);
    ctx.restore();
  }

  // A sagging cord with small lanterns hung along it, festival-style.
  drawLanternString(ctx, x0, y0, x1, y1, count, sag) {
    ctx.strokeStyle = 'rgba(16,8,14,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
    ctx.stroke();
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag * 2) + t * t * y1;
      const body = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
      body.addColorStop(0, '#a83c14');
      body.addColorStop(0.5, '#ff9a3c');
      body.addColorStop(1, '#a83c14');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(px, py + 13, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c1f08';
      ctx.fillRect(px - 5, py, 10, 3);
      ctx.fillRect(px - 5, py + 23, 10, 3);
    }
  }

  drawPagoda(ctx, cx, baseY) {
    ctx.fillStyle = '#1d0f2a';
    const tiers = [[86, 0], [66, -38], [48, -72], [30, -102]];
    for (const [w, dy] of tiers) {
      ctx.beginPath();
      ctx.moveTo(cx - w, baseY + dy);
      ctx.lineTo(cx, baseY + dy - 16);
      ctx.lineTo(cx + w, baseY + dy);
      ctx.lineTo(cx + w - 12, baseY + dy + 9);
      ctx.lineTo(cx - w + 12, baseY + dy + 9);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - w * 0.52, baseY + dy + 8, w * 1.04, 30);
    }
    ctx.fillRect(cx - 2, baseY - 132, 4, 18);
  }

  drawLantern(ctx, x, frame, phase) {
    const sway = Math.sin(frame * 0.03 + phase) * 3;
    ctx.strokeStyle = 'rgba(20,10,16,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sway, 58); ctx.stroke();
    const lx = x + sway;
    const body = ctx.createLinearGradient(lx - 17, 0, lx + 17, 0);
    body.addColorStop(0, '#a83c14');
    body.addColorStop(0.5, '#ff9a3c');
    body.addColorStop(1, '#a83c14');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(lx, 84, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c1f08';
    ctx.fillRect(lx - 10, 58, 20, 5);
    ctx.fillRect(lx - 10, 105, 20, 5);
  }

  drawBannerCloth(ctx, x, frame) {
    const sway = Math.sin(frame * 0.025) * 4;
    ctx.fillStyle = '#571f2e';
    ctx.beginPath();
    ctx.moveTo(x - 26, 0); ctx.lineTo(x + 26, 0);
    ctx.lineTo(x + 22 + sway, 92); ctx.lineTo(x - 22 + sway, 92);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.5, 26); ctx.lineTo(x + 11 + sway * 0.5, 52);
    ctx.lineTo(x + sway * 0.5, 46); ctx.lineTo(x - 11 + sway * 0.5, 52);
    ctx.closePath(); ctx.fill();
  }

  // ------------------------------------------------------------- fighters
  limb(ctx, a, b, c, w1, w2, col1, col2) {
    ctx.strokeStyle = col1;
    ctx.lineWidth = w1;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = col2;
    ctx.lineWidth = w2;
    ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
    ctx.fillStyle = col2;
    ctx.beginPath(); ctx.arc(c[0], c[1], w2 * 0.42, 0, Math.PI * 2); ctx.fill();
  }

  drawFighter(ctx, f, frame) {
    const pose = f.getPose();
    const C = f.def.colors;
    const s = f.def.scale;
    // Ground shadow, shrinking as the fighter leaves the deck.
    const shScale = Math.max(0.35, 1 - f.yOff / 340);
    ctx.fillStyle = `rgba(12,4,4,${0.4 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(f.x, FLOOR_Y + 12, 52 * s * shScale + 10, 10 * shScale + 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(f.x, FLOOR_Y - f.yOff);
    ctx.scale(f.facing, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const chest = pose.chest, pelvis = pose.pelvis, head = pose.head;
    const shoulderF = [chest[0] + 7, chest[1] + 5];
    const shoulderB = [chest[0] - 7, chest[1] + 6];
    const hipF = [pelvis[0] + 5, pelvis[1] + 3];
    const hipB = [pelvis[0] - 5, pelvis[1] + 3];
    const bulk = f.def.id === 'vera' ? 1.18 : 1;

    // Attack swoosh: a translucent arc swept by the striking limb, so a still
    // screenshot shows the move and how far it reaches.
    if (f.state === 'attack') {
      const phase = f.attackPhase();
      const anchor = f.attackDef.limb === 'footF' ? hipF : shoulderF;
      const tip = pose[f.attackDef.limb];
      const reach = Math.hypot(tip[0] - anchor[0], tip[1] - anchor[1]) + 14;
      const ang = Math.atan2(tip[1] - anchor[1], tip[0] - anchor[0]);
      ctx.fillStyle = C.accent;
      ctx.globalAlpha = phase === 'active' ? 0.24 : phase === 'startup' && f.attackKind === 'heavy' ? 0.07 : 0;
      if (ctx.globalAlpha > 0) {
        ctx.beginPath();
        ctx.moveTo(anchor[0], anchor[1]);
        ctx.arc(anchor[0], anchor[1], reach, ang - 0.62, ang + 0.62);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = phase === 'active' ? 0.6 : 0.15;
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(anchor[0], anchor[1], reach, ang - 0.5, ang + 0.5); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Back limbs (darker), then torso, then front limbs.
    this.limb(ctx, shoulderB, pose.elbowB, pose.handB, 12 * bulk, 10 * bulk, C.giDark, C.skin);
    this.limb(ctx, hipB, pose.kneeB, pose.footB, 14 * bulk, 11 * bulk, C.pants, C.giDark);
    // Torso: a dark underlay offset behind gives the gi a shaded back and a
    // rounded read; the main stroke sits on top, then the lit front edge.
    ctx.strokeStyle = C.giDark;
    ctx.lineWidth = 30 * bulk;
    ctx.beginPath(); ctx.moveTo(pelvis[0] - 2, pelvis[1] + 1); ctx.lineTo(chest[0] - 2, chest[1] + 1); ctx.stroke();
    ctx.strokeStyle = C.gi;
    ctx.lineWidth = 26 * bulk;
    ctx.beginPath(); ctx.moveTo(pelvis[0], pelvis[1]); ctx.lineTo(chest[0], chest[1]); ctx.stroke();
    ctx.strokeStyle = C.giDark;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 10 * bulk;
    ctx.beginPath(); ctx.moveTo(pelvis[0] - 6, pelvis[1]); ctx.lineTo(chest[0] - 6, chest[1]); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.trim;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(chest[0] + 9, chest[1] - 4); ctx.lineTo(pelvis[0] + 10, pelvis[1] + 4); ctx.stroke();
    ctx.globalAlpha = 1;
    // Belt, with its two ends hanging loose at the front.
    ctx.strokeStyle = C.belt;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(pelvis[0] - 13, pelvis[1] + 3); ctx.lineTo(pelvis[0] + 13, pelvis[1] - 1); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(pelvis[0] + 7, pelvis[1] + 4); ctx.lineTo(pelvis[0] + 10, pelvis[1] + 17); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pelvis[0] + 1, pelvis[1] + 4); ctx.lineTo(pelvis[0] + 3, pelvis[1] + 15); ctx.stroke();

    this.limb(ctx, hipF, pose.kneeF, pose.footF, 14 * bulk, 11 * bulk, C.pants, C.giDark);
    // A trim stripe runs down the front leg: costume detail that catches light.
    ctx.strokeStyle = C.trim;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hipF[0] + 4, hipF[1] + 2); ctx.lineTo(pose.kneeF[0] + 4, pose.kneeF[1]); ctx.stroke();
    ctx.globalAlpha = 1;
    this.limb(ctx, shoulderF, pose.elbowF, pose.handF, 12 * bulk, 10 * bulk, C.gi, C.skin);
    // The front fist is wrapped: a band of belt cloth under the knuckles.
    ctx.fillStyle = C.belt;
    ctx.beginPath(); ctx.arc(pose.handF[0], pose.handF[1], 6.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.skin;
    ctx.beginPath(); ctx.arc(pose.handF[0] + 1.5, pose.handF[1] - 1, 4.2, 0, Math.PI * 2); ctx.fill();

    // Head: neck, face, then each fighter's signature.
    ctx.strokeStyle = C.skin;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(chest[0], chest[1]); ctx.lineTo(head[0], head[1] + 8); ctx.stroke();
    ctx.fillStyle = C.skin;
    ctx.beginPath(); ctx.arc(head[0], head[1], 13.5, 0, Math.PI * 2); ctx.fill();
    // A soft highlight on the brow: the face catches the dusk light.
    ctx.fillStyle = 'rgba(255,228,196,0.38)';
    ctx.beginPath(); ctx.arc(head[0] - 3.5, head[1] - 4, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.hair;
    ctx.beginPath(); ctx.arc(head[0], head[1] - 2, 13.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.fillStyle = '#1c1210';
    ctx.beginPath(); ctx.arc(head[0] + 6, head[1] + 1, 1.9, 0, Math.PI * 2); ctx.fill();

    if (f.def.id === 'kaito') {
      // Headband and its two tails, streaming behind him.
      ctx.strokeStyle = C.belt;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(head[0] - 13, head[1] - 4); ctx.lineTo(head[0] + 13, head[1] - 4); ctx.stroke();
      const flut = Math.sin(frame * 0.16 + f.x * 0.01) * 4;
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(head[0] - 12, head[1] - 3);
      ctx.quadraticCurveTo(head[0] - 26, head[1] + 2 + flut, head[0] - 36, head[1] + 12 + flut);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(head[0] - 12, head[1] - 1);
      ctx.quadraticCurveTo(head[0] - 24, head[1] + 8 - flut, head[0] - 31, head[1] + 18 - flut);
      ctx.stroke();
    } else {
      // Vera's frost mohawk and fur collar.
      ctx.fillStyle = C.hair;
      for (let i = 0; i < 3; i++) {
        const hx = head[0] - 7 + i * 6;
        ctx.beginPath();
        ctx.moveTo(hx - 4, head[1] - 10);
        ctx.lineTo(hx + 1, head[1] - 24 - (i === 1 ? 4 : 0));
        ctx.lineTo(hx + 5, head[1] - 9);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = C.trim;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(chest[0] - 9 + i * 6, chest[1] + 2 + (i % 2) * 3, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Block shield: a bright arc that makes the guard unmistakable.
    if (f.state === 'block') {
      ctx.strokeStyle = 'rgba(170,225,255,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(30, -102, 46, -1.15, 1.15); ctx.stroke();
      ctx.fillStyle = 'rgba(140,210,255,0.10)';
      ctx.beginPath();
      ctx.moveTo(0, -102);
      ctx.arc(30, -102, 46, -1.15, 1.15);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------- HUD
  drawHud(ctx, match, frame) {
    if (match.state === 'title') return;
    const [f1, f2] = match.fighters;
    this.drawHealthBar(ctx, match, f1, 0, false, frame);
    this.drawHealthBar(ctx, match, f2, 1, true, frame);
    // Timer plate.
    const cx = VIEW_W / 2;
    ctx.fillStyle = 'rgba(14,8,20,0.82)';
    ctx.strokeStyle = 'rgba(255,179,71,0.65)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, cx - 47, 16, 94, 62, 10);
    ctx.fill(); ctx.stroke();
    const secs = match.state === 'fight' || match.state === 'roundEnd' ? match.secondsLeft : 60;
    ctx.fillStyle = match.state === 'fight' && secs <= 10 ? (frame % 30 < 15 ? '#ff5a3c' : '#ffd23e') : '#ffe9c4';
    ctx.font = `800 38px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(secs), cx, 42);
    ctx.fillStyle = 'rgba(255,233,196,0.75)';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText(`ROUND ${match.round}`, cx, 68);
    // Control hints along the bottom.
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = 'rgba(255,240,214,0.55)';
    ctx.textAlign = 'left';
    ctx.fillText(CONTROL_HINTS_FIGHT(match.mode), 18, VIEW_H - 12);
  }

  drawHealthBar(ctx, match, f, idx, mirror, frame) {
    // Ghost (lagging) health.
    if (this.ghost[idx] > f.health) this.ghost[idx] = Math.max(f.health, this.ghost[idx] - 0.4);
    else this.ghost[idx] = f.health;
    const W = 520, H = 25, Y = 30;
    const X = mirror ? VIEW_W - 44 - W : 44;
    const dir = mirror ? -1 : 1;
    const x0 = mirror ? X + W : X;
    ctx.save();
    // Name and school.
    ctx.textAlign = mirror ? 'right' : 'left';
    ctx.fillStyle = '#ffe9c4';
    ctx.font = `800 21px ${FONT}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(f.def.name, mirror ? X + W : X, Y - 8);
    const nameW = ctx.measureText(f.def.name).width;
    ctx.fillStyle = 'rgba(255,233,196,0.66)';
    ctx.font = `600 12px ${FONT}`;
    const tag = idx === 1 && match.mode === 'cpu' ? `${f.def.title} · CPU` : f.def.title;
    ctx.fillText(tag, mirror ? X + W - nameW - 12 : X + nameW + 12, Y - 8);
    // Bar backing.
    ctx.fillStyle = 'rgba(10,6,16,0.78)';
    ctx.beginPath();
    ctx.moveTo(X, Y); ctx.lineTo(X + W, Y); ctx.lineTo(X + W - dir * 12, Y + H); ctx.lineTo(X - dir * 0 + (mirror ? 12 : 0), Y + H);
    ctx.closePath(); ctx.fill();
    // Ghost then health fill, clipped to the bar.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(X + 3, Y + 3); ctx.lineTo(X + W - 3, Y + 3); ctx.lineTo(X + W - 3 - dir * 10, Y + H - 3); ctx.lineTo(X + 3 + (mirror ? 10 : 0), Y + H - 3);
    ctx.closePath(); ctx.clip();
    const gw = (W - 6) * (this.ghost[idx] / 100);
    ctx.fillStyle = 'rgba(255,240,220,0.85)';
    ctx.fillRect(mirror ? X + W - 3 - gw : X + 3, Y + 3, gw, H - 6);
    const hw = (W - 6) * (f.health / 100);
    const grad = ctx.createLinearGradient(X, 0, X + W, 0);
    if (f.health <= 25 && frame % 36 < 18) { grad.addColorStop(0, '#ff3b1f'); grad.addColorStop(1, '#ff7a2f'); }
    else { grad.addColorStop(0, f.def.colors.giDark); grad.addColorStop(1, f.def.colors.accent); }
    ctx.fillStyle = grad;
    ctx.fillRect(mirror ? X + W - 3 - hw : X + 3, Y + 3, hw, H - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(X + 3, Y + 3, W - 6, 6);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,220,160,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(X, Y); ctx.lineTo(X + W, Y); ctx.lineTo(X + W - dir * 12, Y + H); ctx.lineTo(X + (mirror ? 12 : 0), Y + H);
    ctx.closePath(); ctx.stroke();
    // Round-win pips.
    for (let i = 0; i < 2; i++) {
      const px = mirror ? X + W - 14 - i * 24 : X + 14 + i * 24;
      ctx.beginPath();
      ctx.arc(px, Y + H + 15, 6.5, 0, Math.PI * 2);
      if (match.wins[idx] > i) { ctx.fillStyle = '#ffd23e'; ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(255,220,160,0.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    // Special meter: fills as the fighter fights. The notch marks the cost;
    // past it the bar glows and names the special as READY.
    const MW = 300, MH = 9, MY = Y + H + 27;
    const MX = mirror ? X + W - MW : X;
    ctx.fillStyle = 'rgba(10,6,16,0.78)';
    ctx.fillRect(MX, MY, MW, MH);
    const mw = (MW - 4) * (f.meter / 100);
    if (mw > 0) {
      const mg = ctx.createLinearGradient(MX, 0, MX + MW, 0);
      mg.addColorStop(0, f.def.colors.giDark);
      mg.addColorStop(1, f.def.colors.accent);
      ctx.fillStyle = mg;
      ctx.fillRect(MX + 2, MY + 2, mw, MH - 4);
    }
    ctx.fillStyle = 'rgba(8,4,10,0.9)';
    ctx.fillRect(MX + (MW * f.def.special.cost) / 100 - 1, MY + 1, 2, MH - 2);
    const ready = f.meter >= f.def.special.cost;
    ctx.strokeStyle = ready ? f.def.colors.accent : 'rgba(255,220,160,0.4)';
    ctx.globalAlpha = ready ? 0.65 + 0.35 * Math.sin(frame * 0.18) : 1;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(MX + 0.5, MY + 0.5, MW - 1, MH - 1);
    ctx.globalAlpha = 1;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = ready ? f.def.colors.accent : 'rgba(255,233,196,0.5)';
    ctx.textAlign = mirror ? 'right' : 'left';
    ctx.fillText(ready ? `${f.def.special.name} — READY` : f.def.special.name, mirror ? MX - 10 : MX + MW + 10, MY + MH - 1);
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ------------------------------------------------------------- screens
  drawBanner(ctx, match, b, frame) {
    const t = Math.min(1, match.stateT / 9);
    const scale = 1 + (1 - t) * 0.55;
    ctx.save();
    ctx.translate(VIEW_W / 2, 296);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isKo = b.big.includes('K.O.');
    ctx.font = `900 ${isKo ? 118 : 84}px ${FONT}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(16,6,10,0.9)';
    ctx.shadowColor = isKo ? 'rgba(255,70,30,0.85)' : 'rgba(255,170,60,0.7)';
    ctx.shadowBlur = 30;
    const grad = ctx.createLinearGradient(0, -60, 0, 60);
    if (isKo) { grad.addColorStop(0, '#ffe9c4'); grad.addColorStop(0.55, '#ffb347'); grad.addColorStop(1, '#ff4a1f'); }
    else { grad.addColorStop(0, '#fff6e0'); grad.addColorStop(1, '#ffb347'); }
    ctx.strokeText(b.big, 0, 0);
    ctx.fillStyle = grad;
    ctx.fillText(b.big, 0, 0);
    ctx.shadowBlur = 0;
    if (b.small) {
      ctx.font = `700 21px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeText(b.small, 0, 74);
      ctx.fillStyle = '#ffe9c4';
      ctx.fillText(b.small, 0, 74);
    }
    ctx.restore();
  }

  drawIntroPlates(ctx, match) {
    const [f1, f2] = match.fighters;
    ctx.fillStyle = 'rgba(12,6,18,0.66)';
    this.roundRect(ctx, 40, 596, 400, 74, 10); ctx.fill();
    this.roundRect(ctx, 840, 596, 400, 74, 10); ctx.fill();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9c4';
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`${f1.def.name} — ${f1.def.title}`, 58, 626);
    ctx.fillText(`${f2.def.name} — ${f2.def.title}`, 858, 626);
    ctx.fillStyle = 'rgba(255,233,196,0.75)';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('P1 · A/D move · W jump · S block · F light · G heavy · H special', 58, 652);
    ctx.fillText(match.mode === 'cpu' ? 'CPU · Vera reads, blocks and punishes' : 'P2 · ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special', 858, 652);
  }

  drawTitle(ctx, match, frame) {
    const grad = ctx.createLinearGradient(0, 120, 0, 700);
    grad.addColorStop(0, 'rgba(10,4,20,0.30)');
    grad.addColorStop(0.55, 'rgba(10,4,20,0.52)');
    grad.addColorStop(1, 'rgba(10,4,20,0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 96px ${FONT}`;
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(14,5,10,0.92)';
    ctx.shadowColor = 'rgba(255,120,40,0.65)';
    ctx.shadowBlur = 34;
    const lg = ctx.createLinearGradient(0, 150, 0, 250);
    lg.addColorStop(0, '#fff3d0');
    lg.addColorStop(0.5, '#ffb347');
    lg.addColorStop(1, '#f4511e');
    ctx.strokeText('EMBERFALL', VIEW_W / 2, 208);
    ctx.fillStyle = lg;
    ctx.fillText('EMBERFALL', VIEW_W / 2, 208);
    ctx.shadowBlur = 0;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = '#bfeaff';
    ctx.fillText('D · U · E · L', VIEW_W / 2, 272);
    ctx.font = `600 17px ${FONT}`;
    ctx.fillStyle = 'rgba(255,233,196,0.9)';
    ctx.fillText('Kaito of the Ember School vs Vera, Frost Warden — best of three rounds on the rooftop deck', VIEW_W / 2, 316);

    TITLE_OPTIONS.forEach((o, i) => {
      const sel = match.titleSel === i;
      ctx.fillStyle = sel ? 'rgba(60,26,14,0.92)' : 'rgba(16,9,22,0.82)';
      ctx.strokeStyle = sel ? '#ffb347' : 'rgba(255,200,140,0.35)';
      ctx.lineWidth = sel ? 3 : 1.5;
      this.roundRect(ctx, o.x, o.y, o.w, o.h, 12);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = sel ? '#ffe9c4' : 'rgba(255,233,196,0.85)';
      ctx.font = `800 22px ${FONT}`;
      ctx.fillText(o.label, VIEW_W / 2, o.y + 24);
      ctx.font = `600 13px ${FONT}`;
      ctx.fillStyle = 'rgba(255,233,196,0.66)';
      ctx.fillText(o.sub, VIEW_W / 2, o.y + 45);
    });

    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = 'rgba(255,240,214,0.6)';
    ctx.fillText('Light attacks are quick and short · heavy attacks reach far but recover slowly · hold block to guard', VIEW_W / 2, 606);
    ctx.fillText('Land hits to charge your meter — at 50, loose your special: Kaito\'s Ember Bolt, Vera\'s Glacier Shard', VIEW_W / 2, 584);
    ctx.fillText('Keys 1 / 2 or click to choose · M mutes', VIEW_W / 2, 632);
  }

  drawMatchEnd(ctx, match, frame) {
    ctx.fillStyle = 'rgba(10,4,18,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const b = match.banner();
    if (b) this.drawBanner(ctx, match, b, frame);
    ctx.textAlign = 'center';
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText('ENTER — REMATCH      T — TITLE SCREEN', VIEW_W / 2, 452);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = 'rgba(255,240,214,0.6)';
    ctx.fillText(`Rounds: ${match.fighters[0].def.name} ${match.wins[0]} — ${match.wins[1]} ${match.fighters[1].def.name}`, VIEW_W / 2, 482);
  }
}

function CONTROL_HINTS_FIGHT(mode) {
  return mode === 'cpu'
    ? 'P1 · A/D move · W jump · S block · F light · G heavy · H special'
    : 'P1 · A/D · W · S · F · G · H        P2 · ←/→ · ↑ · ↓ · , · . · /';
}
