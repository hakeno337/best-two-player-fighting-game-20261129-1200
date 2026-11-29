// Emberfall Duel — boot and the fixed-timestep loop. One tick is 1/60 s of
// game time; rendering happens every animation frame and only reads state.

import { KEYMAPS, VIEW_H, VIEW_W } from './config.js';
import { Keyboard, IDLE_INPUT } from './input.js';
import { Sfx } from './audio.js';
import { SparkField } from './combat.js';
import { Match } from './match.js';
import { Renderer, titleOptionAt } from './render.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const keyboard = new Keyboard(window);
const sfx = new Sfx();
const sparks = new SparkField();
const match = new Match(sfx, sparks);
const renderer = new Renderer();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

window.addEventListener('keydown', () => sfx.unlock(), { passive: true });
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
  if (match.state === 'title') {
    const opt = titleOptionAt(x, y);
    if (opt) { sfx.select(); match.startMatch(opt.mode); }
  } else if (match.state === 'matchEnd') {
    match.startMatch(match.mode);
  }
});

function tick() {
  if (match.state === 'title') {
    if (keyboard.wasPressed('Digit1')) { sfx.select(); match.startMatch('cpu'); }
    else if (keyboard.wasPressed('Digit2')) { sfx.select(); match.startMatch('versus'); }
    else if (keyboard.wasPressed('Enter')) { sfx.select(); match.startMatch(match.titleSel === 0 ? 'cpu' : 'versus'); }
    if (keyboard.wasPressed('ArrowDown') || keyboard.wasPressed('KeyS')) match.titleSel = 1;
    if (keyboard.wasPressed('ArrowUp') || keyboard.wasPressed('KeyW')) match.titleSel = 0;
    match.tick(IDLE_INPUT, IDLE_INPUT);
  } else if (match.state === 'matchEnd') {
    if (keyboard.wasPressed('Enter')) match.startMatch(match.mode);
    else if (keyboard.wasPressed('KeyT')) {
      match.fighters[0].reset();
      match.fighters[1].reset();
      match.state = 'title';
      match.stateT = 0;
    }
    match.tick(IDLE_INPUT, IDLE_INPUT);
  } else {
    match.tick(keyboard.read(KEYMAPS[0]), keyboard.read(KEYMAPS[1]));
  }
  if (keyboard.wasPressed('KeyM')) sfx.muted = !sfx.muted;
  keyboard.endTick();
}

// Staged screenshot mode (?shot=...): freeze the staged moment, keep the
// sparks and breathing alive, and never advance the match.
const shotName = new URLSearchParams(location.search).get('shot');
const shotPin = shotName ? setupShot(match, sparks, shotName) : null;
if (shotPin && shotName === 'cover') renderer.ghost = [100, 88]; // show the lagging damage bar mid-drain
if (shotPin && shotName !== 'cover') renderer.ghost = match.fighters.map((f) => f.health);

let last = performance.now();
let acc = 0;
let frame = 0;
function loop(now) {
  requestAnimationFrame(loop);
  frame += 1;
  if (shotPin) {
    shotPin(frame);
    sparks.update();
    renderer.draw(ctx, match, sparks, frame);
    return;
  }
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    tick();
    acc -= 1000 / 60;
  }
  renderer.draw(ctx, match, sparks, frame);
  if (frame % 60 === 0 && status) {
    const [a, b] = match.fighters;
    status.textContent = `Emberfall Duel. ${a.def.name} ${a.health} health, ${b.def.name} ${b.health} health. Round ${match.round}, ${match.secondsLeft} seconds left.`;
  }
}
requestAnimationFrame(loop);

// A handle for the maker's own playtests: state reads and a match starter.
window.__emberfall = { match, sparks, renderer, startMatch: (mode) => match.startMatch(mode) };
