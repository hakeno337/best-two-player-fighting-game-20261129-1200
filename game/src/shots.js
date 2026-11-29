// Emberfall Duel — deterministic staged scenes for the maker's screenshots.
// `?shot=cover|range|faceoff|ko` freezes a real moment of the game's own state
// (the same states, poses and sparks live play produces) so a screenshot can
// be taken of it. Nothing here draws anything the game itself would not.

export function setupShot(match, sparks, name) {
  const [f1, f2] = match.fighters;
  match.startMatch('versus');
  match.state = 'fight';
  match.stateT = 0;

  const pinFighter = (f, props) => Object.assign(f, props);

  switch (name) {
    case 'cover': {
      // Kaito has just loosed his Ember Bolt: palms still thrust out, the
      // fireball mid-flight, Vera bracing behind her guard as it comes in.
      // His meter shows the 50 he just spent; hers glows READY.
      match.ticksLeft = 47 * 60 + 20;
      match.coverStrip = true;
      pinFighter(f1, { x: 500, facing: 1, meter: 80 });
      f1.startAttack('special'); // the cast itself spends 50, leaving 30 showing
      f1.stateT = f1.attackDef.startup + 1;
      pinFighter(f2, { x: 918, facing: -1, health: 74, meter: 65, state: 'block', stateT: 2, blockDip: 3 });
      const bolt = { owner: 0, x: 796, y: 472, vx: 9.5, r: 15, age: 9 };
      match.projectiles = [bolt];
      sparks.burst(bolt.x + 20, bolt.y, f1.def.colors.accent, 8, 3.4, 18, 2.6);
      return (frame) => {
        f1.stateT = f1.attackDef.startup + 1;
        f2.stateT = 2;
        bolt.x = 796; bolt.age = 9 + (frame % 6);
        f1.breathT += 1; f2.breathT += 1;
        if (frame % 14 === 0) sparks.burst(bolt.x + 20, bolt.y, f1.def.colors.accent, 6, 3.2, 16, 2.4);
      };
    }
    case 'range': {
      // Vera's heavy chop at the very end of its reach, caught on Kaito's guard.
      match.ticksLeft = 38 * 60;
      pinFighter(f2, { x: 734, facing: -1, meter: 40 });
      f2.startAttack('heavy');
      f2.stateT = f2.attackDef.startup + 1;
      pinFighter(f1, { x: 610, facing: 1, health: 88, meter: 55, state: 'block', stateT: 2, blockDip: 4 });
      const pt = f2.strikePoint() || { x: 640, y: 506 };
      sparks.blockSparks(pt.x, pt.y);
      return (frame) => {
        f2.stateT = f2.attackDef.startup + 1;
        f1.stateT = 2;
        f1.breathT += 1; f2.breathT += 1;
        if (frame % 16 === 0) sparks.blockSparks(pt.x, pt.y);
      };
    }
    case 'faceoff': {
      // Round 2 about to start: Kaito already holds a round, both at full
      // health — and the meter each fighter banked in round 1 carried over.
      match.round = 2;
      match.wins = [1, 0];
      match.state = 'intro';
      match.stateT = 72; // the FIGHT! beat of the intro
      match.ticksLeft = 60 * 60;
      pinFighter(f1, { meter: 80 });
      pinFighter(f2, { meter: 35 });
      return () => {
        match.stateT = 72;
        f1.breathT += 1; f2.breathT += 1;
      };
    }
    case 'ko': {
      // The round is over: Vera flat on the deck, Kaito's fist in the air.
      match.wins = [1, 0];
      match.winner = 0;
      match.endKind = 'ko';
      match.state = 'roundEnd';
      match.stateT = 40;
      match.ticksLeft = 31 * 60;
      pinFighter(f1, { x: 520, facing: 1, health: 43, meter: 65, state: 'win', stateT: 20 });
      pinFighter(f2, { x: 768, facing: -1, health: 0, meter: 20, state: 'ko', stateT: 30, yOff: 0, vy: 0, koBounceDone: true });
      return () => {
        match.stateT = 40;
        f2.stateT = 30;
        f1.breathT += 1;
      };
    }
    default:
      return null;
  }
}
