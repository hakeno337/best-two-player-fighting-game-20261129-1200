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
      // Kaito's heavy kick at full extension, Vera reeling from it.
      match.ticksLeft = 47 * 60 + 20;
      pinFighter(f1, { x: 540, facing: 1 });
      f1.startAttack('heavy');
      f1.stateT = f1.attackDef.startup + 2;
      pinFighter(f2, { x: 672, facing: -1, health: 58, state: 'hit', stateT: 3, stunLeft: 99 });
      const pt = f1.strikePoint() || { x: 700, y: 500 };
      sparks.hitSparks(pt.x, pt.y, f1.def.colors.accent, true);
      return (frame) => {
        f1.stateT = f1.attackDef.startup + 2;
        f2.stateT = 3;
        f1.breathT += 1; f2.breathT += 1;
        if (frame % 16 === 0) sparks.hitSparks(pt.x, pt.y, f1.def.colors.accent, true);
      };
    }
    case 'range': {
      // Vera's heavy chop at the very end of its reach, caught on Kaito's guard.
      match.ticksLeft = 38 * 60;
      pinFighter(f2, { x: 734, facing: -1 });
      f2.startAttack('heavy');
      f2.stateT = f2.attackDef.startup + 1;
      pinFighter(f1, { x: 610, facing: 1, health: 88, state: 'block', stateT: 2, blockDip: 4 });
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
      // Round 2 about to start: Kaito already holds a round, both at full health.
      match.round = 2;
      match.wins = [1, 0];
      match.state = 'intro';
      match.stateT = 72; // the FIGHT! beat of the intro
      match.ticksLeft = 60 * 60;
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
      pinFighter(f1, { x: 520, facing: 1, health: 43, state: 'win', stateT: 20 });
      pinFighter(f2, { x: 768, facing: -1, health: 0, state: 'ko', stateT: 30, yOff: 0, vy: 0, koBounceDone: true });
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
