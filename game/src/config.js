// Core constants, palette, upgrade tiers, weather phases, and daily targets for MOONREEL.

export const VIEW = {
  width: 1280,
  height: 720,
  waterY: 368,
  pierX: 210,
  pierY: 342,
};

export const STEP = 1 / 60;

export const PALETTE = {
  skyTop: '#040b14',
  skyMid: '#0a1c2e',
  skyHorizon: '#123348',
  moonCore: '#f6f3dc',
  moonHalo: '#9cd2d8',
  pineFar: '#071522',
  pineNear: '#040e18',
  waterTop: '#0b2236',
  waterDeep: '#05111e',
  waterHighlight: '#4ab6c4',
  pierWood: '#2c1e16',
  pierTrim: '#422d21',
  lanternWarm: '#ffb347',
  lanternHot: '#ffe29a',
  hudBg: 'rgba(6, 16, 28, 0.86)',
  hudBorder: 'rgba(116, 198, 212, 0.35)',
  textMain: '#eaf6f8',
  textMuted: '#8fb4c2',
  gold: '#ffd166',
  safeGreen: '#38d399',
  warnAmber: '#f59e0b',
  dangerRed: '#ef4444',
  slackBlue: '#38bdf8',
};

export const RARITY_META = {
  common: { label: 'COMMON', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.18)', mult: 1.0 },
  rare: { label: 'RARE', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.2)', mult: 1.5 },
  epic: { label: 'EPIC', color: '#c084fc', bg: 'rgba(192, 132, 252, 0.22)', mult: 2.2 },
  legendary: { label: 'LEGENDARY', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.24)', mult: 3.5 },
};

export const WEATHER_PHASES = [
  { id: 'clear', name: 'Clear Moon', mistAlpha: 0.08, rareBonus: 0, fireflies: 14 },
  { id: 'mist', name: 'Silver Mist', mistAlpha: 0.24, rareBonus: 0.12, fireflies: 20 },
  { id: 'aurora', name: 'Moonlit Drift', mistAlpha: 0.14, rareBonus: 0.22, fireflies: 30 },
];

export const UPGRADES = {
  rod: [
    { name: 'Reed Pole', cost: 0, reelPower: 1.0, hookWindow: 1.15, desc: 'Basic balanced wooden rod' },
    { name: 'Willow Caster', cost: 45, reelPower: 1.25, hookWindow: 1.35, desc: '+25% reel pull & wider hook timing' },
    { name: 'Carbon Striker', cost: 130, reelPower: 1.55, hookWindow: 1.55, desc: '+55% reel pull for deep fighters' },
    { name: 'Moonwood Rod', cost: 280, reelPower: 1.9, hookWindow: 1.8, desc: 'Master rod for legendary catches' },
  ],
  line: [
    { name: 'Twine Line', cost: 0, safeWidth: 0.34, snapBuffer: 1.0, desc: 'Standard safe tension zone' },
    { name: 'Braided Silk', cost: 40, safeWidth: 0.42, snapBuffer: 1.35, desc: 'Wider green zone & +35% snap buffer' },
    { name: 'Fluorocarbon', cost: 120, safeWidth: 0.5, snapBuffer: 1.7, desc: 'Wide green zone & tough drag' },
    { name: 'Starweave Braid', cost: 260, safeWidth: 0.58, snapBuffer: 2.2, desc: 'Maximum tension control' },
  ],
  lure: [
    { name: 'Dough Pellet', cost: 0, rareWeight: 1.0, biteSpeed: 1.0, desc: 'Attracts shallow & common fish' },
    { name: 'Firefly Jig', cost: 50, rareWeight: 1.45, biteSpeed: 1.2, desc: 'Glows in dark water (+45% rarity)' },
    { name: 'Silver Spoon', cost: 140, rareWeight: 2.0, biteSpeed: 1.38, desc: 'Flashes moonlight (+100% rarity)' },
    { name: 'Moonstone Lure', cost: 300, rareWeight: 2.8, biteSpeed: 1.55, desc: 'Draws epic & legendary beasts' },
  ],
  lantern: [
    { name: 'Tallow Lamp', cost: 0, glowRadius: 145, coinMult: 1.0, desc: 'Warm pier light' },
    { name: 'Brass Lantern', cost: 35, glowRadius: 195, coinMult: 1.15, desc: '+15% coin value & wider glow' },
    { name: 'Teal Oil Lamp', cost: 110, glowRadius: 245, coinMult: 1.3, desc: '+30% coin value & mist clarity' },
    { name: 'Astral Beacon', cost: 240, glowRadius: 310, coinMult: 1.5, desc: '+50% coin value & bright pier aura' },
  ],
};

export const DAILY_TARGETS = [
  { id: 'catch5', label: 'Catch 5 fish', goal: 5, type: 'catches', reward: 40 },
  { id: 'earn120', label: 'Earn 120 coins', goal: 120, type: 'coins', reward: 55 },
  { id: 'rare1', label: 'Land a Rare+ fish', goal: 1, type: 'rarePlus', reward: 75 },
];
