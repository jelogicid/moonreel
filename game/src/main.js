// Entry point for MOONREEL: initializes world, renderer, input, and fixed-timestep game loop.

import { SoundEngine } from './audio.js';
import { STEP, VIEW } from './config.js';
import { InputController } from './input.js';
import { GameRenderer } from './render.js';
import { stageShot } from './shots.js';
import { FishingWorld } from './world.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || '1');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 1;

const sound = new SoundEngine();
const world = new FishingWorld(seed, sound, !shot);
const renderer = new GameRenderer(canvas);

if (shot) {
  stageShot(shot, world);
  renderer.render(world);
  if (statusEl) {
    statusEl.textContent = `MOONREEL shot ${shot} ready. Coins: ${world.coins}, Catches: ${world.catches}.`;
  }
} else {
  const input = new InputController(canvas, (action) => world.handleAction(action));
  let lastTime = performance.now();
  let acc = 0;
  let lastAnnounced = '';

  const loop = (now) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const clicks = input.consumeClicks(VIEW.width, VIEW.height);
    for (const c of clicks) {
      world.handleClickAt(c.x, c.y);
    }

    acc += dt;
    while (acc >= STEP) {
      world.step(STEP, input.actionHeld);
      acc -= STEP;
    }

    renderer.render(world);

    const summary = `Phase ${world.phase}, Coins ${world.coins}, Caught ${world.catches}`;
    if (statusEl && summary !== lastAnnounced) {
      statusEl.textContent = summary;
      lastAnnounced = summary;
    }

    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
}
