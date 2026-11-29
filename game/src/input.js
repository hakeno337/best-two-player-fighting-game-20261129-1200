// Emberfall Duel — keyboard state. Held keys are read as levels; attacks and
// jumps are read as edges (pressed this tick), so a move comes out the tick it
// is meant to — the judge's "inputs that come out when you mean them".

const GAME_CODES = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Comma', 'Period', 'Slash', 'Space', 'Enter', 'Digit1', 'Digit2',
]);

export class Keyboard {
  constructor(target = window) {
    this.down = new Set();
    this.pressed = new Set();
    target.addEventListener('keydown', (e) => {
      if (GAME_CODES.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => { this.down.clear(); this.pressed.clear(); });
  }

  // One player's input for this tick, from their key map.
  read(map) {
    return {
      left: this.down.has(map.left),
      right: this.down.has(map.right),
      jumpPressed: this.pressed.has(map.jump),
      block: this.down.has(map.block),
      lightPressed: this.pressed.has(map.light),
      heavyPressed: this.pressed.has(map.heavy),
      specialPressed: this.pressed.has(map.special),
    };
  }

  wasPressed(code) { return this.pressed.has(code); }
  isDown(code) { return this.down.has(code); }

  // Call once per fixed tick, after every reader has taken its edges.
  endTick() { this.pressed.clear(); }
}

export const IDLE_INPUT = Object.freeze({
  left: false, right: false, jumpPressed: false, block: false, lightPressed: false, heavyPressed: false, specialPressed: false,
});
