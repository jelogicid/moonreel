// Complete deterministic game state machine for MOONREEL.

import { DAILY_TARGETS, RARITY_META, UPGRADES, VIEW, WEATHER_PHASES } from './config.js';
import { SeededRandom } from './random.js';
import { SPECIES } from './species.js';

export const SPOTS = [
  { id: 'reeds', name: 'Shallow Reeds', depthBias: 0.0, rareBonus: 0.0, biteMult: 1.18 },
  { id: 'channel', name: 'Moonlit Channel', depthBias: 0.2, rareBonus: 0.25, biteMult: 1.0 },
  { id: 'abyss', name: 'Abyssal Drop-Off', depthBias: 0.42, rareBonus: 0.6, biteMult: 0.85 },
];

const SAVE_KEY = 'moonreel_save_v1';

export class FishingWorld {
  constructor(seed = 1, sound = null, enableStorage = true) {
    this.initialSeed = seed;
    this.rng = new SeededRandom(seed);
    this.sound = sound;
    this.enableStorage = enableStorage;
    this.uiRegions = [];
    this.reset(seed, false);
    if (enableStorage) this.loadProgress();
  }

  reset(seed = this.initialSeed, clearSave = false) {
    this.rng = new SeededRandom(seed);
    this.time = 0;
    this.phase = 'title'; // title | idle | charging | casting | waiting | bite | fighting | caught
    this.overlay = null; // null | 'journal' | 'shop'
    this.spotIndex = 1;
    this.weatherIndex = 0;

    this.coins = 35;
    this.score = 0;
    this.catches = 0;
    this.streak = 0;
    this.bestFish = null;

    this.gear = { rod: 0, line: 0, lure: 0, lantern: 0 };
    this.journal = {}; // id -> { count, bestWeight, totalCoins }
    this.daily = { catches: 0, coins: 0, rarePlus: 0, claimed: {} };

    this.castPower = 0;
    this.castDir = 1;
    this.castDist = 0.5;
    this.bobber = { x: VIEW.pierX + 60, y: VIEW.pierY - 12, startX: 0, startY: 0, targetX: 0, t: 0, dur: 0.65 };

    this.waitTimer = 0;
    this.hookTimer = 0;
    this.activeFish = null;
    this.fight = {
      tension: 0.48,
      lineStress: 0,
      slackTimer: 0,
      fishDist: 0.7,
      stamina: 50,
      maxStamina: 50,
      fishPhase: 'steady', // steady | surge | tired
      phaseTimer: 1.2,
      fishAngle: 0,
      splashTimer: 0,
    };

    this.lastCatch = null;
    this.toast = null; // { text, color, timer }
    this.ripples = [];
    this.stars = this._initStars();
    this.fireflies = this._initFireflies();

    if (clearSave && this.enableStorage) {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  _initStars() {
    const stars = [];
    for (let i = 0; i < 64; i += 1) {
      stars.push({
        x: this.rng.range(20, VIEW.width - 20),
        y: this.rng.range(16, VIEW.waterY - 58),
        r: this.rng.range(0.7, 2.0),
        phase: this.rng.range(0, Math.PI * 2),
      });
    }
    return stars;
  }

  _initFireflies() {
    const list = [];
    for (let i = 0; i < 32; i += 1) {
      list.push({
        x: this.rng.range(30, VIEW.width - 40),
        y: this.rng.range(VIEW.waterY - 140, VIEW.waterY + 12),
        vx: this.rng.range(-12, 12),
        vy: this.rng.range(-8, 8),
        phase: this.rng.range(0, Math.PI * 2),
      });
    }
    return list;
  }

  saveProgress() {
    if (!this.enableStorage) return;
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          coins: this.coins,
          score: this.score,
          catches: this.catches,
          gear: this.gear,
          journal: this.journal,
          daily: this.daily,
          bestFish: this.bestFish,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.coins === 'number') this.coins = data.coins;
      if (typeof data.score === 'number') this.score = data.score;
      if (typeof data.catches === 'number') this.catches = data.catches;
      if (data.gear) this.gear = { ...this.gear, ...data.gear };
      if (data.journal) this.journal = data.journal;
      if (data.daily) this.daily = { ...this.daily, ...data.daily };
      if (data.bestFish) this.bestFish = data.bestFish;
    } catch {
      // Ignore invalid save
    }
  }

  setToast(text, color = '#eaf6f8', duration = 2.4) {
    this.toast = { text, color, timer: duration };
  }

  addRipple(x, y, maxR = 46, color = 'rgba(156, 210, 216, 0.55)') {
    this.ripples.push({ x, y, r: 4, maxR, color, alpha: 0.9 });
  }

  getGearStats() {
    return {
      rod: UPGRADES.rod[this.gear.rod],
      line: UPGRADES.line[this.gear.line],
      lure: UPGRADES.lure[this.gear.lure],
      lantern: UPGRADES.lantern[this.gear.lantern],
    };
  }

  getSafeZone() {
    const { line } = this.getGearStats();
    const half = line.safeWidth / 2;
    return { min: 0.5 - half, max: 0.5 + half };
  }

  selectSpot(index) {
    if (index < 0 || index >= SPOTS.length) return;
    if (this.phase === 'fighting' || this.phase === 'casting') return;
    this.spotIndex = index;
    if (this.phase === 'waiting' || this.phase === 'bite') {
      this.phase = 'idle';
    }
    this.setToast(`Spot: ${SPOTS[index].name}`, '#9cd2d8', 1.6);
  }

  buyUpgrade(category) {
    const tiers = UPGRADES[category];
    const current = this.gear[category];
    if (!tiers || current >= tiers.length - 1) return false;
    const nextTier = tiers[current + 1];
    if (this.coins < nextTier.cost) {
      this.setToast(`Need ${nextTier.cost} coins for ${nextTier.name}`, '#f59e0b', 1.8);
      return false;
    }
    this.coins -= nextTier.cost;
    this.gear[category] = current + 1;
    this.sound?.buy();
    this.setToast(`Equipped ${nextTier.name}!`, '#38d399', 2.0);
    this.saveProgress();
    return true;
  }

  handleAction(action) {
    if (action.type === 'toggleJournal') {
      if (this.phase === 'title') this.phase = 'idle';
      this.overlay = this.overlay === 'journal' ? null : 'journal';
      return;
    }
    if (action.type === 'toggleShop') {
      if (this.phase === 'title') this.phase = 'idle';
      this.overlay = this.overlay === 'shop' ? null : 'shop';
      return;
    }
    if (action.type === 'closeOverlay') {
      this.overlay = null;
      return;
    }
    if (action.type === 'toggleMute') {
      const muted = this.sound?.toggleMute();
      this.setToast(muted ? 'Sound Muted' : 'Sound On', '#8fb4c2', 1.4);
      return;
    }
    if (action.type === 'spot') {
      this.selectSpot(action.index);
      return;
    }
    if (action.type === 'press') {
      this.onPress();
    } else if (action.type === 'release') {
      this.onRelease();
    }
  }

  handleClickAt(x, y) {
    for (let i = this.uiRegions.length - 1; i >= 0; i -= 1) {
      const r = this.uiRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        r.onClick();
        return true;
      }
    }
    this.onPress();
    return false;
  }

  onPress() {
    if (this.overlay) return;
    if (this.phase === 'title') {
      this.phase = 'idle';
      return;
    }
    if (this.phase === 'caught') {
      this.phase = 'idle';
      this.lastCatch = null;
      return;
    }
    if (this.phase === 'idle') {
      this.phase = 'charging';
      this.castPower = 0.12;
      this.castDir = 1;
      return;
    }
    if (this.phase === 'bite') {
      this._hookFish();
    }
  }

  onRelease() {
    if (this.overlay) return;
    if (this.phase === 'charging') {
      this._launchCast();
    }
  }

  _launchCast() {
    this.castDist = Math.max(0.12, Math.min(1.0, this.castPower));
    const minX = VIEW.pierX + 120;
    const maxX = VIEW.width - 95;
    const targetX = minX + (maxX - minX) * this.castDist;
    this.bobber = {
      x: VIEW.pierX + 68,
      y: VIEW.pierY - 28,
      startX: VIEW.pierX + 68,
      startY: VIEW.pierY - 28,
      targetX,
      t: 0,
      dur: 0.45 + this.castDist * 0.3,
    };
    this.phase = 'casting';
    this.sound?.cast();
  }

  _rollFish(dist) {
    const spot = SPOTS[this.spotIndex];
    const { lure } = this.getGearStats();
    const weather = WEATHER_PHASES[this.weatherIndex];
    const effectiveDist = Math.min(1.0, dist + spot.depthBias * 0.35);

    const rarityWeights = {
      common: 62,
      rare: (25 + effectiveDist * 14) * lure.rareWeight * (1 + spot.rareBonus + weather.rareBonus),
      epic: (8 + effectiveDist * 14) * lure.rareWeight * (1 + spot.rareBonus + weather.rareBonus),
      legendary: (1.5 + effectiveDist * 6.5) * lure.rareWeight * (1 + spot.rareBonus * 1.3 + weather.rareBonus),
    };

    const pool = SPECIES.filter((s) => effectiveDist >= s.minDist && effectiveDist <= s.maxDist + 0.15);
    const candidates = pool.length > 0 ? pool : SPECIES.slice(0, 4);

    let totalWeight = 0;
    const weights = candidates.map((s) => {
      const w = rarityWeights[s.rarity] || 10;
      totalWeight += w;
      return w;
    });

    let roll = this.rng.range(0, totalWeight);
    for (let i = 0; i < candidates.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return candidates[i];
    }
    return candidates[0];
  }

  _hookFish() {
    if (!this.activeFish) return;
    const f = this.activeFish;
    this.phase = 'fighting';
    this.fight = {
      tension: 0.48,
      lineStress: 0,
      slackTimer: 0,
      fishDist: Math.max(0.35, this.castDist),
      stamina: f.stamina,
      maxStamina: f.stamina,
      fishPhase: 'steady',
      phaseTimer: this.rng.range(1.1, 1.9),
      fishAngle: 0,
      splashTimer: 0,
    };
    this.addRipple(this.bobber.x, VIEW.waterY + 12, 60, 'rgba(56, 211, 153, 0.7)');
    this.setToast(`Hooked! Keep TENSION in the green zone!`, '#38d399', 2.0);
  }

  _completeCatch() {
    const species = this.activeFish;
    const { lantern } = this.getGearStats();
    const weight = Number(this.rng.range(species.minWeight, species.maxWeight).toFixed(2));
    const weightRatio = (weight - species.minWeight) / Math.max(0.1, species.maxWeight - species.minWeight);
    const coinValue = Math.round(species.baseValue * (0.85 + weightRatio * 0.45) * lantern.coinMult);

    const prev = this.journal[species.id];
    const isNewSpecies = !prev;
    const isRecordWeight = !prev || weight > prev.bestWeight;

    this.journal[species.id] = {
      count: (prev?.count || 0) + 1,
      bestWeight: prev ? Math.max(prev.bestWeight, weight) : weight,
      totalCoins: (prev?.totalCoins || 0) + coinValue,
    };

    this.coins += coinValue;
    this.catches += 1;
    this.streak += 1;
    const pts = Math.round(coinValue * RARITY_META[species.rarity].mult * (1 + Math.min(0.5, this.streak * 0.05)));
    this.score += pts;

    if (!this.bestFish || coinValue > this.bestFish.coins) {
      this.bestFish = { name: species.name, weight, coins: coinValue, rarity: species.rarity };
    }

    // Daily targets
    this.daily.catches += 1;
    this.daily.coins += coinValue;
    if (species.rarity !== 'common') this.daily.rarePlus += 1;
    let bonusCoins = 0;
    for (const target of DAILY_TARGETS) {
      if (!this.daily.claimed[target.id] && this.daily[target.type] >= target.goal) {
        this.daily.claimed[target.id] = true;
        bonusCoins += target.reward;
      }
    }
    if (bonusCoins > 0) {
      this.coins += bonusCoins;
      this.setToast(`Daily Target Complete! +${bonusCoins} bonus coins`, '#ffd166', 2.8);
    }

    // Gentle weather progression every 4 catches
    if (this.catches % 4 === 0) {
      this.weatherIndex = (this.weatherIndex + 1) % WEATHER_PHASES.length;
    }

    this.lastCatch = {
      species,
      weight,
      coins: coinValue,
      points: pts,
      isNewSpecies,
      isRecordWeight,
      bonusCoins,
    };
    this.phase = 'caught';
    this.sound?.catchSuccess(species.rarity);
    this.saveProgress();
  }

  _failFight(reason) {
    this.streak = 0;
    this.activeFish = null;
    this.phase = 'idle';
    this.sound?.snap();
    this.setToast(reason, '#ef4444', 2.4);
  }

  step(dt, actionHeld = false) {
    this.time += dt;

    // Update ambient fireflies
    for (const f of this.fireflies) {
      f.x += f.vx * dt;
      f.y += f.vy * dt + Math.sin(this.time * 1.8 + f.phase) * 4 * dt;
      if (f.x < 20) f.x = VIEW.width - 30;
      if (f.x > VIEW.width - 20) f.x = 30;
      if (f.y < VIEW.waterY - 160) f.vy = Math.abs(f.vy);
      if (f.y > VIEW.waterY + 14) f.vy = -Math.abs(f.vy);
    }

    // Update water ripples
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      const r = this.ripples[i];
      r.r += 34 * dt;
      r.alpha = Math.max(0, 1 - r.r / r.maxR);
      if (r.r >= r.maxR) this.ripples.splice(i, 1);
    }

    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }

    if (this.overlay) return;

    if (this.phase === 'charging') {
      this.castPower += this.castDir * 0.95 * dt;
      if (this.castPower >= 1.0) {
        this.castPower = 1.0;
        this.castDir = -1;
      } else if (this.castPower <= 0.1) {
        this.castPower = 0.1;
        this.castDir = 1;
      }
    } else if (this.phase === 'casting') {
      this.bobber.t += dt / this.bobber.dur;
      const p = Math.min(1, this.bobber.t);
      this.bobber.x = this.bobber.startX + (this.bobber.targetX - this.bobber.startX) * p;
      const arc = Math.sin(p * Math.PI) * (95 + this.castDist * 70);
      const waterSurface = VIEW.waterY + 14;
      this.bobber.y = this.bobber.startY + (waterSurface - this.bobber.startY) * p - arc;
      if (p >= 1) {
        this.bobber.y = waterSurface;
        this.phase = 'waiting';
        const { lure } = this.getGearStats();
        const spot = SPOTS[this.spotIndex];
        this.waitTimer = this.rng.range(1.6, 3.6) / (lure.biteSpeed * spot.biteMult);
        this.addRipple(this.bobber.x, this.bobber.y, 44);
        this.sound?.splash();
      }
    } else if (this.phase === 'waiting') {
      this.waitTimer -= dt;
      if (this.rng.next() < 0.025) {
        this.addRipple(this.bobber.x, VIEW.waterY + 14, 24, 'rgba(156, 210, 216, 0.35)');
      }
      if (this.waitTimer <= 0) {
        this.activeFish = this._rollFish(this.castDist);
        const { rod } = this.getGearStats();
        this.hookTimer = rod.hookWindow;
        this.phase = 'bite';
        this.addRipple(this.bobber.x, VIEW.waterY + 14, 52, 'rgba(255, 209, 102, 0.75)');
        this.sound?.bite();
      }
    } else if (this.phase === 'bite') {
      this.hookTimer -= dt;
      if (this.hookTimer <= 0) {
        this.activeFish = null;
        this.phase = 'idle';
        this.setToast('Fish slipped the hook!', '#f59e0b', 1.8);
      }
    } else if (this.phase === 'fighting') {
      this._stepFight(dt, actionHeld);
    }
  }

  _stepFight(dt, reeling) {
    const f = this.activeFish;
    const fg = this.fight;
    const { rod, line } = this.getGearStats();
    const safe = this.getSafeZone();

    // Update fish pull state
    fg.phaseTimer -= dt;
    if (fg.phaseTimer <= 0) {
      if (fg.fishPhase === 'surge') {
        fg.fishPhase = fg.stamina < fg.maxStamina * 0.35 ? 'tired' : 'steady';
        fg.phaseTimer = this.rng.range(1.1, 2.0);
      } else if (this.rng.next() < f.burstChance) {
        fg.fishPhase = 'surge';
        fg.phaseTimer = this.rng.range(0.9, 1.55);
        this.addRipple(this.bobber.x, VIEW.waterY + 14, 48, 'rgba(239, 68, 68, 0.6)');
      } else {
        fg.fishPhase = fg.stamina < fg.maxStamina * 0.3 ? 'tired' : 'steady';
        fg.phaseTimer = this.rng.range(1.0, 1.8);
      }
    }

    const phaseMult = fg.fishPhase === 'surge' ? 1.0 + f.burstPower : fg.fishPhase === 'tired' ? 0.42 : 0.78;
    const fishTensionPush = f.pullStrength * phaseMult;

    if (reeling) {
      fg.tension += (0.58 + fishTensionPush * 0.42) * dt;
      this.sound?.reelTick(fg.tension);
    } else {
      const decay = fg.fishPhase === 'surge' ? 0.28 : 0.62;
      fg.tension -= decay * dt;
    }
    fg.tension = Math.max(0, Math.min(1, fg.tension));

    const inSafe = fg.tension >= safe.min && fg.tension <= safe.max;
    const overMax = fg.tension > safe.max;
    const tooSlack = fg.tension < 0.14;

    if (reeling && inSafe) {
      const pullRate = (0.14 * rod.reelPower) / (0.65 + f.pullStrength * 0.6);
      fg.fishDist -= pullRate * dt;
      fg.stamina -= 14 * rod.reelPower * dt;
    } else if (reeling && overMax) {
      fg.fishDist -= 0.08 * rod.reelPower * dt;
      fg.stamina -= 10 * dt;
    } else if (fg.fishPhase === 'surge' && !reeling) {
      fg.fishDist += 0.055 * dt;
    } else if (tooSlack) {
      fg.fishDist += 0.06 * dt;
    }
    fg.fishDist = Math.max(0, Math.min(1.0, fg.fishDist));

    // Line stress & slack check
    if (overMax) {
      const excess = (fg.tension - safe.max) / Math.max(0.08, 1 - safe.max);
      fg.lineStress += ((0.45 + excess * 0.85) / line.snapBuffer) * dt;
    } else {
      fg.lineStress = Math.max(0, fg.lineStress - 0.35 * dt);
    }

    if (tooSlack) {
      fg.slackTimer += dt;
    } else {
      fg.slackTimer = Math.max(0, fg.slackTimer - 0.8 * dt);
    }

    // Move bobber / fish position visually toward pier
    const minX = VIEW.pierX + 100;
    const maxX = VIEW.width - 95;
    this.bobber.x = minX + (maxX - minX) * fg.fishDist;
    this.bobber.y = VIEW.waterY + 18 + Math.sin(this.time * (fg.fishPhase === 'surge' ? 18 : 8)) * 5;

    fg.splashTimer -= dt;
    if (fg.splashTimer <= 0) {
      fg.splashTimer = fg.fishPhase === 'surge' ? 0.28 : 0.65;
      this.addRipple(this.bobber.x, VIEW.waterY + 14, 34);
    }

    if (fg.lineStress >= 1.0) {
      this._failFight('SNAP! Tension hit the red zone!');
      return;
    }
    if (fg.slackTimer >= 2.6) {
      this._failFight('Too slack! The fish shook the hook!');
      return;
    }
    if (fg.fishDist <= 0.04 || (fg.stamina <= 0 && fg.fishDist <= 0.16)) {
      this._completeCatch();
    }
  }
}
