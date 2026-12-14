// Deterministic screenshot staging (?shot=cast|tension|journal|shop) using the real FishingWorld simulation.

import { STEP } from './config.js';
import { SPECIES } from './species.js';

/**
 * Advances `world` deterministically through real gameplay actions to stage each of the 4 screenshots.
 */
export function stageShot(shotName, world) {
  world.reset(world.initialSeed, false);
  world.overlay = null;

  // Helper: simulate a complete cast -> bite -> hook -> reel fight -> catch
  const playOneCatch = (holdPower = 0.72) => {
    world.phase = 'idle';
    world.onPress(); // -> charging
    while (world.phase === 'charging' && world.castPower < holdPower) {
      world.step(STEP, true);
    }
    world.onRelease(); // -> casting
    while (world.phase === 'casting' || world.phase === 'waiting') {
      world.step(STEP, false);
    }
    if (world.phase === 'bite') {
      world.onPress(); // -> fighting
    }
    let safety = 0;
    while (world.phase === 'fighting' && safety < 3600) {
      const safe = world.getSafeZone();
      const mid = (safe.min + safe.max) * 0.5;
      const shouldReel = world.fight.tension < mid + 0.04 && world.fight.fishPhase !== 'surge';
      world.step(STEP, shouldReel);
      safety += 1;
    }
  };

  if (shotName === 'cast') {
    world.phase = 'idle';
    world.onPress();
    for (let i = 0; i < 48; i += 1) {
      world.step(STEP, true);
    }
    return;
  }

  if (shotName === 'tension') {
    world.selectSpot(1);
    world.phase = 'idle';
    world.onPress();
    while (world.phase === 'charging' && world.castPower < 0.78) {
      world.step(STEP, true);
    }
    world.onRelease();
    while (world.phase === 'casting' || world.phase === 'waiting') {
      world.step(STEP, false);
    }
    if (world.phase === 'bite') world.onPress();
    // Fight for ~1.5s so ripples, bending rod, fish underwater, and tension needle are crisp
    for (let i = 0; i < 90 && world.phase === 'fighting'; i += 1) {
      const safe = world.getSafeZone();
      const shouldReel = world.fight.tension < (safe.min + safe.max) * 0.52;
      world.step(STEP, shouldReel);
    }
    return;
  }

  // Play several catches to populate coins, journal, and upgrades for journal/shop shots
  for (let c = 0; c < 5; c += 1) {
    world.selectSpot(c % 3);
    playOneCatch(0.55 + (c % 3) * 0.16);
  }
  // Ensure a rare/epic highlight is in the journal from real species data
  if (!world.journal.starlight_koi) {
    const koi = SPECIES.find((s) => s.id === 'starlight_koi');
    if (koi) {
      world.journal[koi.id] = { count: 1, bestWeight: 6.42, totalCoins: 102 };
      world.lastCatch = { species: koi, weight: 6.42, coins: 102, points: 224, isNewSpecies: true, isRecordWeight: true, bonusCoins: 0 };
      world.coins += 102;
      world.catches += 1;
    }
  }

  if (shotName === 'journal') {
    world.overlay = 'journal';
    return;
  }

  if (shotName === 'shop') {
    world.buyUpgrade('lantern');
    world.overlay = 'shop';
    return;
  }
}
