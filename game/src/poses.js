// Emberfall Duel — the pose library and blending math behind the animation.
// A pose is a set of joint positions in fighter-local space: origin at the feet,
// +x toward the opponent, y up (negative). Fighters are drawn from these joints,
// and combat reads the striking joint (handF / footF) from the same numbers, so
// what a screenshot shows reaching out is exactly what can land a hit.
//
// Attacks are keyframed in three beats — windup (anticipation), strike (the limb
// at full extension, with a small overshoot) and recovery (follow-through easing
// back to guard) — and fighters.js blends between them on the attack's own clock.

export const JOINTS = [
  'pelvis', 'chest', 'head',
  'elbowF', 'handF', 'elbowB', 'handB',
  'kneeF', 'footF', 'kneeB', 'footB',
];

function pose(pelvis, chest, head, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB) {
  return { pelvis, chest, head, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB };
}

export const POSES = {
  // Relaxed guard stance, weight settled, front hand high.
  idle: pose(
    [0, -86], [4, -126], [9, -153],
    [27, -107], [36, -95], [-25, -103], [-15, -90],
    [13, -46], [17, 0], [-11, -44], [-15, 0],
  ),
  // Both forearms crossed in front of the chest: a block that reads at a glance.
  block: pose(
    [0, -84], [2, -123], [6, -149],
    [24, -100], [27, -126], [15, -92], [22, -108],
    [12, -45], [16, 0], [-11, -43], [-15, 0],
  ),
  // Recoil: chest thrown back, head snapped away, guard broken open.
  hit: pose(
    [-3, -85], [-13, -124], [-21, -149],
    [10, -92], [-2, -76], [-32, -112], [-40, -96],
    [14, -45], [18, 0], [-9, -42], [-16, 0],
  ),
  // Airborne: knees tucked, arms lifted for balance.
  jump: pose(
    [0, -88], [5, -128], [10, -155],
    [30, -118], [42, -104], [-26, -122], [-34, -106],
    [20, -52], [12, -22], [-14, -48], [-24, -18],
  ),
  // Flat on the deck: the round is over for this fighter.
  ko: pose(
    [-26, -13], [-56, -15], [-79, -11],
    [-52, -26], [-38, -30], [-64, -4], [-80, -2],
    [16, -10], [52, -4], [8, -16], [44, -14],
  ),
  // Victory: front fist punched at the sky, stance wide.
  win: pose(
    [0, -87], [5, -128], [10, -155],
    [14, -150], [17, -182], [-22, -100], [-8, -84],
    [16, -46], [22, 0], [-14, -44], [-20, 0],
  ),
  // Light attack beats — a straight punch, the same skeleton for both fighters.
  lightWindup: pose(
    [0, -86], [1, -125], [6, -152],
    [4, -110], [-8, -102], [-26, -102], [-16, -90],
    [13, -46], [17, 0], [-11, -44], [-15, 0],
  ),
  lightStrike: pose(
    [2, -86], [10, -124], [15, -150],
    [33, -121], [60, -122], [-24, -104], [-14, -92],
    [15, -46], [19, 0], [-10, -44], [-14, 0],
  ),
  // Kaito's heavy: a chambered knee, then the leg whips out high and long.
  kaitoHeavyWindup: pose(
    [-2, -84], [-3, -124], [-2, -151],
    [18, -104], [8, -90], [-28, -106], [-20, -92],
    [27, -56], [8, -30], [-10, -44], [-14, 0],
  ),
  kaitoHeavyStrike: pose(
    [3, -88], [9, -126], [13, -152],
    [-6, -110], [-20, -96], [-30, -100], [-40, -88],
    [54, -98], [90, -106], [-12, -46], [-16, 0],
  ),
  // Vera's heavy: both arms rear overhead, then the front arm chops down long.
  veraHeavyWindup: pose(
    [-2, -85], [-4, -127], [-3, -156],
    [16, -152], [20, -176], [-14, -148], [-8, -168],
    [13, -45], [17, 0], [-11, -43], [-15, 0],
  ),
  veraHeavyStrike: pose(
    [3, -84], [13, -120], [17, -144],
    [36, -126], [64, -94], [-20, -128], [-26, -104],
    [17, -44], [22, 0], [-9, -43], [-13, 0],
  ),
  // Kaito's special (Ember Bolt): both palms drawn back to one hip, gathering
  // flame — then thrust out together to loose the fireball.
  kaitoSpecialWindup: pose(
    [-2, -85], [-4, -124], [-1, -151],
    [-12, -104], [-24, -92], [-24, -100], [-30, -88],
    [14, -46], [18, 0], [-11, -44], [-15, 0],
  ),
  kaitoSpecialStrike: pose(
    [3, -86], [11, -123], [15, -149],
    [32, -118], [56, -116], [24, -106], [42, -104],
    [15, -46], [19, 0], [-10, -44], [-14, 0],
  ),
  // Vera's special (Glacier Shard): the front arm rears high, frost gathering —
  // then snaps level, palm out, and the shard is away.
  veraSpecialWindup: pose(
    [-2, -85], [-4, -126], [-3, -154],
    [10, -146], [4, -170], [-24, -104], [-16, -90],
    [13, -45], [17, 0], [-11, -43], [-15, 0],
  ),
  veraSpecialStrike: pose(
    [3, -85], [12, -122], [16, -148],
    [34, -120], [60, -118], [-22, -106], [-14, -92],
    [15, -45], [19, 0], [-10, -43], [-14, 0],
  ),
};

export function clonePose(p) {
  const out = {};
  for (const j of JOINTS) out[j] = [p[j][0], p[j][1]];
  return out;
}

export function lerpPose(a, b, t) {
  const out = {};
  for (const j of JOINTS) {
    out[j] = [a[j][0] + (b[j][0] - a[j][0]) * t, a[j][1] + (b[j][1] - a[j][1]) * t];
  }
  return out;
}

export const easeInQuad = (t) => t * t;
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
