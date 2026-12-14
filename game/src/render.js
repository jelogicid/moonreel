// Procedural Canvas 2D renderer for MOONREEL: moonlit lake, pier, lantern, fish art, TENSION meter, journal, and shop.

import { DAILY_TARGETS, PALETTE, RARITY_META, UPGRADES, VIEW, WEATHER_PHASES } from './config.js';
import { SPECIES } from './species.js';
import { SPOTS } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Draws a procedural original fish sprite centered at (cx, cy). */
export function drawFishArt(ctx, species, cx, cy, scale = 1, silhouette = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const bodyCol = silhouette ? '#0f2233' : species.bodyColor;
  const bellyCol = silhouette ? '#0f2233' : species.bellyColor;
  const finCol = silhouette ? '#091826' : species.finColor;
  const stripeCol = silhouette ? '#152d42' : species.stripeColor;

  const isEel = species.shape === 'eel';
  const isDeep = species.shape === 'deep';
  const isPike = species.shape === 'pike';
  const isLev = species.shape === 'leviathan';

  const len = isEel ? 56 : isPike || isLev ? 50 : 40;
  const ht = isDeep ? 20 : isEel ? 9 : isLev ? 17 : 14;

  // Tail fin
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-len * 0.72, 0);
  ctx.lineTo(-len * 1.08, -ht * 0.85);
  ctx.lineTo(-len * 0.92, 0);
  ctx.lineTo(-len * 1.08, ht * 0.85);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin
  ctx.beginPath();
  if (isLev) {
    ctx.moveTo(-len * 0.45, -ht * 0.7);
    ctx.lineTo(-len * 0.25, -ht * 1.45);
    ctx.lineTo(0, -ht * 0.95);
    ctx.lineTo(len * 0.2, -ht * 1.35);
    ctx.lineTo(len * 0.35, -ht * 0.68);
  } else {
    ctx.moveTo(-len * 0.35, -ht * 0.65);
    ctx.lineTo(-len * 0.05, -ht * 1.28);
    ctx.lineTo(len * 0.28, -ht * 0.68);
  }
  ctx.closePath();
  ctx.fill();

  // Ventral fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.2, ht * 0.68);
  ctx.lineTo(-len * 0.32, ht * 1.15);
  ctx.lineTo(len * 0.02, ht * 0.72);
  ctx.closePath();
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(0, -ht, 0, ht);
  grad.addColorStop(0, bodyCol);
  grad.addColorStop(0.65, bodyCol);
  grad.addColorStop(1, bellyCol);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (isEel) {
    ctx.ellipse(0, 0, len * 0.8, ht * 0.95, 0, 0, Math.PI * 2);
  } else if (isPike) {
    ctx.moveTo(len * 0.88, 0);
    ctx.quadraticCurveTo(len * 0.35, -ht * 0.85, -len * 0.78, -ht * 0.32);
    ctx.lineTo(-len * 0.78, ht * 0.32);
    ctx.quadraticCurveTo(len * 0.35, ht * 0.85, len * 0.88, 0);
  } else {
    ctx.ellipse(0, 0, len * 0.78, ht, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  if (!silhouette) {
    // Stripes / spots
    ctx.fillStyle = stripeCol;
    ctx.globalAlpha = 0.55;
    for (let i = -2; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 11, -ht * 0.15, 2.5, ht * 0.52, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Pectoral fin
    ctx.fillStyle = finCol;
    ctx.beginPath();
    ctx.ellipse(len * 0.12, ht * 0.28, 9, 4.5, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(len * 0.48, -ht * 0.2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09111c';
    ctx.beginPath();
    ctx.arc(len * 0.5, -ht * 0.2, 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Whiskers for bullhead/carp
    if (species.shape === 'whisker' || species.shape === 'carp') {
      ctx.strokeStyle = stripeCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(len * 0.68, ht * 0.22);
      ctx.quadraticCurveTo(len * 0.86, ht * 0.55, len * 0.94, ht * 0.35);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(world) {
    const ctx = this.ctx;
    world.uiRegions = [];

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = this.canvas.clientWidth || VIEW.width;
    const ch = this.canvas.clientHeight || VIEW.height;
    if (this.canvas.width !== Math.round(cw * dpr) || this.canvas.height !== Math.round(ch * dpr)) {
      this.canvas.width = Math.round(cw * dpr);
      this.canvas.height = Math.round(ch * dpr);
    }

    ctx.save();
    const scaleX = this.canvas.width / VIEW.width;
    const scaleY = this.canvas.height / VIEW.height;
    ctx.scale(scaleX, scaleY);

    this._drawSkyAndMoon(ctx, world);
    this._drawPineHorizon(ctx, world);
    this._drawWater(ctx, world);
    this._drawPierAndAngler(ctx, world);
    this._drawLineAndBobber(ctx, world);
    this._drawFireflies(ctx, world);
    this._drawHUD(ctx, world);

    if (world.phase === 'title') this._drawTitleOverlay(ctx, world);
    if (world.phase === 'charging') this._drawCastMeter(ctx, world);
    if (world.phase === 'bite') this._drawBitePrompt(ctx, world);
    if (world.phase === 'fighting') this._drawTensionMeter(ctx, world);
    if (world.phase === 'caught' && world.lastCatch) this._drawCatchCard(ctx, world);

    if (world.overlay === 'journal') this._drawJournalOverlay(ctx, world);
    if (world.overlay === 'shop') this._drawShopOverlay(ctx, world);

    if (world.toast) this._drawToast(ctx, world.toast);

    ctx.restore();
  }

  _drawSkyAndMoon(ctx, world) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
    skyGrad.addColorStop(0, PALETTE.skyTop);
    skyGrad.addColorStop(0.55, PALETTE.skyMid);
    skyGrad.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.waterY);

    // Stars
    for (const s of world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(world.time * 2.1 + s.phase);
      ctx.fillStyle = `rgba(226, 244, 248, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Aurora / mist band
    const weather = WEATHER_PHASES[world.weatherIndex];
    if (weather.id === 'aurora') {
      const aurGrad = ctx.createLinearGradient(250, 40, 1080, 220);
      aurGrad.addColorStop(0, 'rgba(56, 211, 153, 0)');
      aurGrad.addColorStop(0.45, 'rgba(56, 211, 153, 0.12)');
      aurGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
      aurGrad.addColorStop(1, 'rgba(56, 211, 153, 0)');
      ctx.fillStyle = aurGrad;
      ctx.beginPath();
      ctx.moveTo(220, 140);
      ctx.quadraticCurveTo(640, 60 + Math.sin(world.time * 0.6) * 18, 1140, 130);
      ctx.lineTo(1140, 210);
      ctx.quadraticCurveTo(640, 150, 220, 200);
      ctx.closePath();
      ctx.fill();
    }

    // Large Moon
    const moonX = 910;
    const moonY = 128;
    const halo = ctx.createRadialGradient(moonX, moonY, 34, moonX, moonY, 175);
    halo.addColorStop(0, 'rgba(246, 243, 220, 0.42)');
    halo.addColorStop(0.35, 'rgba(156, 210, 216, 0.16)');
    halo.addColorStop(1, 'rgba(156, 210, 216, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 175, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.moonCore;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 48, 0, Math.PI * 2);
    ctx.fill();

    // Subtle moon craters
    ctx.fillStyle = 'rgba(176, 194, 198, 0.25)';
    ctx.beginPath();
    ctx.arc(moonX - 14, moonY - 10, 9, 0, Math.PI * 2);
    ctx.arc(moonX + 16, moonY + 12, 12, 0, Math.PI * 2);
    ctx.arc(moonX + 6, moonY - 18, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawPineHorizon(ctx, world) {
    // Distant hills
    ctx.fillStyle = '#091928';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.waterY);
    ctx.lineTo(0, VIEW.waterY - 48);
    ctx.quadraticCurveTo(220, VIEW.waterY - 95, 480, VIEW.waterY - 52);
    ctx.quadraticCurveTo(790, VIEW.waterY - 110, 1080, VIEW.waterY - 58);
    ctx.lineTo(VIEW.width, VIEW.waterY - 72);
    ctx.lineTo(VIEW.width, VIEW.waterY);
    ctx.closePath();
    ctx.fill();

    // Pine tree silhouettes along far shore
    ctx.fillStyle = PALETTE.pineNear;
    for (let x = -10; x < VIEW.width + 20; x += 26) {
      const h = 34 + ((x * 37) % 36);
      const base = VIEW.waterY + 2;
      ctx.beginPath();
      ctx.moveTo(x, base - h);
      ctx.lineTo(x - 14, base);
      ctx.lineTo(x + 14, base);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, base - h * 1.18);
      ctx.lineTo(x - 10, base - h * 0.45);
      ctx.lineTo(x + 10, base - h * 0.45);
      ctx.closePath();
      ctx.fill();
    }

    // Horizon mist
    const weather = WEATHER_PHASES[world.weatherIndex];
    const mistGrad = ctx.createLinearGradient(0, VIEW.waterY - 45, 0, VIEW.waterY + 12);
    mistGrad.addColorStop(0, 'rgba(156, 210, 216, 0)');
    mistGrad.addColorStop(1, `rgba(156, 210, 216, ${weather.mistAlpha})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, VIEW.waterY - 45, VIEW.width, 57);
  }

  _drawWater(ctx, world) {
    const waterGrad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
    waterGrad.addColorStop(0, PALETTE.waterTop);
    waterGrad.addColorStop(0.45, '#071929');
    waterGrad.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);

    // Moon reflection column on water
    const moonX = 910;
    for (let i = 0; i < 24; i += 1) {
      const y = VIEW.waterY + 10 + i * 13;
      const spread = 16 + i * 2.4;
      const sway = Math.sin(world.time * 2.2 + i * 0.7) * (6 + i * 0.4);
      const alpha = Math.max(0.05, 0.42 - i * 0.015);
      ctx.fillStyle = `rgba(246, 243, 220, ${alpha.toFixed(2)})`;
      roundRect(ctx, moonX - spread + sway, y, spread * 2, 4.5, 2);
      ctx.fill();
    }

    // Subtle wave lines
    ctx.strokeStyle = 'rgba(74, 182, 196, 0.14)';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 9; row += 1) {
      const y = VIEW.waterY + 26 + row * 36;
      const shift = Math.sin(world.time * 1.1 + row) * 18;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 64) {
        const wy = y + Math.sin(x * 0.015 + world.time * 1.6 + row) * 3;
        if (x === 0) ctx.moveTo(x + shift, wy);
        else ctx.lineTo(x + shift, wy);
      }
      ctx.stroke();
    }

    // Ripples
    for (const r of world.ripples) {
      ctx.save();
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Underwater hooked fish during fight
    if (world.phase === 'fighting' && world.activeFish) {
      const fx = world.bobber.x + 10;
      const fy = VIEW.waterY + 56 + Math.sin(world.time * 9) * 6;
      ctx.save();
      ctx.globalAlpha = 0.78;
      drawFishArt(ctx, world.activeFish, fx, fy, 0.85, false);
      ctx.restore();
    }
  }

  _drawPierAndAngler(ctx, world) {
    const px = VIEW.pierX;
    const py = VIEW.pierY;
    const { lantern } = world.getGearStats();

    // Lantern warm glow
    const lx = px - 28;
    const ly = py - 58;
    const glow = ctx.createRadialGradient(lx, ly, 6, lx, ly, lantern.glowRadius);
    glow.addColorStop(0, 'rgba(255, 226, 154, 0.65)');
    glow.addColorStop(0.35, 'rgba(255, 179, 71, 0.25)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, lantern.glowRadius, 0, Math.PI * 2);
    ctx.fill();

    // Lantern reflection in water
    ctx.fillStyle = 'rgba(255, 179, 71, 0.16)';
    for (let i = 0; i < 6; i += 1) {
      roundRect(ctx, lx - 14 + Math.sin(world.time * 2.5 + i) * 5, VIEW.waterY + 12 + i * 11, 28, 4, 2);
      ctx.fill();
    }

    // Pier posts
    ctx.fillStyle = '#1b120d';
    ctx.fillRect(36, py + 8, 16, 130);
    ctx.fillRect(118, py + 8, 16, 145);
    ctx.fillRect(px - 22, py + 8, 18, 165);

    // Pier deck
    ctx.fillStyle = PALETTE.pierWood;
    ctx.fillRect(0, py, px + 14, 18);
    ctx.fillStyle = PALETTE.pierTrim;
    ctx.fillRect(0, py, px + 14, 5);

    // Lantern post & lamp
    ctx.fillStyle = '#241811';
    ctx.fillRect(lx - 18, py - 78, 7, 78);
    ctx.fillRect(lx - 18, py - 78, 22, 5);
    ctx.fillStyle = PALETTE.lanternWarm;
    roundRect(ctx, lx - 6, py - 66, 14, 18, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.lanternHot;
    ctx.beginPath();
    ctx.arc(lx + 1, py - 57, 4, 0, Math.PI * 2);
    ctx.fill();

    // Angler silhouette + warm rim highlight
    const ax = px - 8;
    const ay = py;
    ctx.fillStyle = '#0c1926';
    // Legs
    ctx.fillRect(ax - 10, ay - 28, 8, 28);
    ctx.fillRect(ax + 2, ay - 28, 8, 28);
    // Torso
    roundRect(ctx, ax - 13, ay - 62, 26, 36, 6);
    ctx.fill();
    // Head + brimmed hat
    ctx.beginPath();
    ctx.arc(ax, ay - 73, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(ax - 15, ay - 80, 30, 4);
    roundRect(ctx, ax - 9, ay - 91, 18, 12, 4);
    ctx.fill();

    // Fishing rod (bends when fighting or charging)
    const bend =
      world.phase === 'fighting'
        ? 18 + world.fight.tension * 28
        : world.phase === 'charging'
          ? -12 - world.castPower * 16
          : 4;
    const handX = ax + 10;
    const handY = ay - 46;
    const tipX = handX + 74;
    const tipY = handY - 52 + bend;

    ctx.strokeStyle = '#c89b6e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo(handX + 44, handY - 40, tipX, tipY);
    ctx.stroke();

    this.rodTip = { x: tipX, y: tipY };
  }

  _drawLineAndBobber(ctx, world) {
    if (world.phase === 'title' || world.phase === 'idle' || world.phase === 'charging' || world.phase === 'caught') {
      return;
    }

    const tip = this.rodTip || { x: VIEW.pierX + 76, y: VIEW.pierY - 94 };
    const bx = world.bobber.x;
    const by =
      world.phase === 'waiting'
        ? world.bobber.y + Math.sin(world.time * 3.2) * 2.5
        : world.phase === 'bite'
          ? world.bobber.y + 7 + Math.sin(world.time * 24) * 3
          : world.bobber.y;

    // Fishing line
    ctx.strokeStyle = world.phase === 'fighting' && world.fight.tension > world.getSafeZone().max ? '#ef4444' : 'rgba(220, 245, 250, 0.78)';
    ctx.lineWidth = world.phase === 'fighting' ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = world.phase === 'fighting' ? 4 : 20;
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) + sag, bx, by);
    ctx.stroke();

    // Bobber
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(bx, by - 3, 6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(bx, by - 3, 6, 0, Math.PI);
    ctx.fill();
  }

  _drawFireflies(ctx, world) {
    const count = WEATHER_PHASES[world.weatherIndex].fireflies;
    for (let i = 0; i < Math.min(count, world.fireflies.length); i += 1) {
      const f = world.fireflies[i];
      const glow = 0.25 + 0.75 * Math.abs(Math.sin(world.time * 2.4 + f.phase));
      ctx.fillStyle = `rgba(255, 224, 110, ${(glow * 0.7).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawHUD(ctx, world) {
    // Top HUD bar
    ctx.fillStyle = PALETTE.hudBg;
    roundRect(ctx, 16, 14, VIEW.width - 32, 56, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Title & Stats
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('MOONREEL', 32, 42);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(WEATHER_PHASES[world.weatherIndex].name.toUpperCase(), 32, 58);

    // Coins, Score, Catches
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`${world.coins} Coins`, 175, 40);
    ctx.fillStyle = PALETTE.textMain;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Score ${world.score}  •  Caught ${world.catches}`, 175, 58);

    // Spot selector pills
    let sx = 415;
    for (let i = 0; i < SPOTS.length; i += 1) {
      const active = world.spotIndex === i;
      const w = 132;
      ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.24)' : 'rgba(255, 255, 255, 0.05)';
      roundRect(ctx, sx, 24, w, 36, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#38bdf8' : 'rgba(143, 180, 194, 0.25)';
      ctx.stroke();
      ctx.fillStyle = active ? '#eaf6f8' : '#8fb4c2';
      ctx.font = active ? 'bold 12px system-ui, sans-serif' : '12px system-ui, sans-serif';
      ctx.fillText(`[${i + 1}] ${SPOTS[i].name}`, sx + 10, 46);
      const idx = i;
      world.uiRegions.push({ x: sx, y: 24, w, h: 36, onClick: () => world.selectSpot(idx) });
      sx += w + 8;
    }

    // Right buttons: Journal [J], Shop [S], Mute [M]
    const btns = [
      { label: `Journal [J] (${Object.keys(world.journal).length}/${SPECIES.length})`, x: 846, w: 158, action: () => world.handleAction({ type: 'toggleJournal' }), active: world.overlay === 'journal' },
      { label: 'Shop [S]', x: 1014, w: 112, action: () => world.handleAction({ type: 'toggleShop' }), active: world.overlay === 'shop' },
      { label: world.sound?.muted ? 'Muted [M]' : 'Sound [M]', x: 1136, w: 112, action: () => world.handleAction({ type: 'toggleMute' }), active: false },
    ];
    for (const b of btns) {
      ctx.fillStyle = b.active ? 'rgba(255, 209, 102, 0.22)' : 'rgba(255, 255, 255, 0.07)';
      roundRect(ctx, b.x, 24, b.w, 36, 8);
      ctx.fill();
      ctx.strokeStyle = b.active ? PALETTE.gold : PALETTE.hudBorder;
      ctx.stroke();
      ctx.fillStyle = b.active ? PALETTE.gold : PALETTE.textMain;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(b.label, b.x + 12, 46);
      world.uiRegions.push({ x: b.x, y: 24, w: b.w, h: 36, onClick: b.action });
    }

    // Daily Target mini-pill (bottom-left)
    const activeTarget = DAILY_TARGETS.find((t) => !world.daily.claimed[t.id]) || DAILY_TARGETS[DAILY_TARGETS.length - 1];
    const progress = Math.min(activeTarget.goal, world.daily[activeTarget.type] || 0);
    ctx.fillStyle = PALETTE.hudBg;
    roundRect(ctx, 16, VIEW.height - 54, 305, 38, 9);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`DAILY: ${activeTarget.label} (${progress}/${activeTarget.goal})`, 30, VIEW.height - 31);

    // Controls hint (bottom-right)
    if (!world.overlay && world.phase === 'idle') {
      ctx.fillStyle = PALETTE.hudBg;
      roundRect(ctx, VIEW.width - 332, VIEW.height - 54, 316, 38, 9);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hudBorder;
      ctx.stroke();
      ctx.fillStyle = PALETTE.textMain;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('Hold [SPACE] or [CLICK] to Cast Line', VIEW.width - 310, VIEW.height - 30);
    }
  }

  _drawTitleOverlay(ctx, world) {
    ctx.fillStyle = 'rgba(4, 11, 20, 0.56)';
    roundRect(ctx, 355, 175, 570, 260, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.48)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('MOONREEL', VIEW.width / 2, 245);

    ctx.fillStyle = PALETTE.textMain;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Night Fishing • Balance Line TENSION to Land Rare Species', VIEW.width / 2, 286);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Hold Space / Mouse to Cast  •  Hook Bites  •  Keep TENSION in Green Zone', VIEW.width / 2, 322);

    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, VIEW.width / 2 - 125, 352, 250, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#06101c';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('CAST TO BEGIN [SPACE]', VIEW.width / 2, 382);
    ctx.textAlign = 'left';

    world.uiRegions.push({
      x: VIEW.width / 2 - 125,
      y: 352,
      w: 250,
      h: 48,
      onClick: () => {
        world.phase = 'idle';
      },
    });
  }

  _drawCastMeter(ctx, world) {
    const x = 350;
    const y = 128;
    const w = 520;
    const h = 92;

    ctx.fillStyle = PALETTE.hudBg;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`CAST POWER: ${Math.round(world.castPower * 100)}%`, x + 22, y + 30);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Release [SPACE / MOUSE] to cast', x + 275, y + 30);

    const barX = x + 22;
    const barY = y + 46;
    const barW = w - 44;
    const barH = 26;

    ctx.fillStyle = '#0b1d2e';
    roundRect(ctx, barX, barY, barW, barH, 8);
    ctx.fill();

    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.65, '#38d399');
    grad.addColorStop(1, '#ffd166');
    ctx.fillStyle = grad;
    roundRect(ctx, barX, barY, barW * world.castPower, barH, 8);
    ctx.fill();

    // Sweet spot marker
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barX + barW * 0.78, barY - 4);
    ctx.lineTo(barX + barW * 0.78, barY + barH + 4);
    ctx.stroke();
  }

  _drawBitePrompt(ctx, world) {
    const bx = world.bobber.x;
    const by = VIEW.waterY - 42;
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, bx - 68, by - 36, 136, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#06101c';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! BITE — HOOK !', bx, by - 10);
    ctx.textAlign = 'left';
  }

  _drawTensionMeter(ctx, world) {
    const fg = world.fight;
    const safe = world.getSafeZone();
    const x = 330;
    const y = 96;
    const w = 620;
    const h = 152;

    ctx.fillStyle = 'rgba(6, 16, 28, 0.92)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = fg.tension > safe.max ? PALETTE.dangerRed : fg.tension < 0.14 ? PALETTE.slackBlue : PALETTE.safeGreen;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Header
    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('TENSION', x + 24, y + 34);

    // Status badge
    let statusText = 'SAFE ZONE — REELING';
    let statusCol = PALETTE.safeGreen;
    if (fg.tension > safe.max) {
      statusText = 'DANGER! RED ZONE — RELEASE!';
      statusCol = PALETTE.dangerRed;
    } else if (fg.tension < 0.14) {
      statusText = 'TOO SLACK! HOLD TO REEL';
      statusCol = PALETTE.slackBlue;
    } else if (fg.fishPhase === 'surge') {
      statusText = 'FISH SURGE! EASE OFF!';
      statusCol = PALETTE.warnAmber;
    } else if (fg.fishPhase === 'tired') {
      statusText = 'FISH TIRED — REEL IN!';
      statusCol = PALETTE.safeGreen;
    }

    ctx.fillStyle = statusCol;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(statusText, x + 135, y + 33);

    // Fish name & rarity on right
    const sp = world.activeFish;
    if (sp) {
      ctx.fillStyle = RARITY_META[sp.rarity].color;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${sp.name} (${RARITY_META[sp.rarity].label})`, x + w - 24, y + 33);
      ctx.textAlign = 'left';
    }

    // Main TENSION Bar
    const bx = x + 24;
    const by = y + 50;
    const bw = w - 48;
    const bh = 34;

    ctx.fillStyle = '#0b1d2e';
    roundRect(ctx, bx, by, bw, bh, 9);
    ctx.fill();

    // Zone segments: Slack (left), Safe Green (middle), Snap Red (right)
    const safeStart = bw * safe.min;
    const safeEnd = bw * safe.max;

    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(bx + 2, by + 2, safeStart - 2, bh - 4);

    ctx.fillStyle = 'rgba(56, 211, 153, 0.75)';
    ctx.fillRect(bx + safeStart, by + 2, safeEnd - safeStart, bh - 4);

    ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
    ctx.fillRect(bx + safeEnd, by + 2, bw - safeEnd - 2, bh - 4);

    // Zone labels inside bar
    ctx.fillStyle = '#eaf6f8';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('SLACK', bx + 12, by + 21);
    ctx.fillText('SAFE GREEN', bx + safeStart + (safeEnd - safeStart) / 2 - 34, by + 21);
    ctx.fillText('SNAP!', bx + safeEnd + 14, by + 21);

    // Tension Needle
    const nx = bx + bw * fg.tension;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, nx - 4, by - 6, 8, bh + 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#06101c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bottom sub-bars: Distance to Pier & Line Stress
    const subY = y + 104;
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('DISTANCE TO PIER', bx, subY);
    ctx.fillStyle = '#0b1d2e';
    roundRect(ctx, bx, subY + 8, 260, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, bx, subY + 8, 260 * (1 - fg.fishDist), 14, 6);
    ctx.fill();

    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('LINE STRESS', bx + 312, subY);
    ctx.fillStyle = '#0b1d2e';
    roundRect(ctx, bx + 312, subY + 8, 260, 14, 6);
    ctx.fill();
    ctx.fillStyle = fg.lineStress > 0.65 ? PALETTE.dangerRed : PALETTE.warnAmber;
    roundRect(ctx, bx + 312, subY + 8, 260 * fg.lineStress, 14, 6);
    ctx.fill();
  }

  _drawCatchCard(ctx, world) {
    const c = world.lastCatch;
    const meta = RARITY_META[c.species.rarity];
    const x = 400;
    const y = 148;
    const w = 480;
    const h = 340;

    ctx.fillStyle = 'rgba(6, 16, 28, 0.94)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = meta.color;
    roundRect(ctx, x + w / 2 - 66, y + 20, 132, 26, 8);
    ctx.fillStyle = meta.bg;
    ctx.fill();
    ctx.fillStyle = meta.color;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(meta.label, x + w / 2, y + 38);

    if (c.isNewSpecies) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('★ NEW SPECIES DISCOVERED ★', x + w / 2, y + 66);
    }

    drawFishArt(ctx, c.species, x + w / 2, y + 132, 1.85, false);

    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(c.species.name, x + w / 2, y + 206);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(c.species.desc, x + w / 2, y + 232);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${c.weight} kg   •   +${c.coins} Coins`, x + w / 2, y + 268);

    ctx.fillStyle = PALETTE.safeGreen;
    roundRect(ctx, x + w / 2 - 115, y + 286, 230, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#06101c';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('CONTINUE [SPACE / CLICK]', x + w / 2, y + 310);
    ctx.textAlign = 'left';

    world.uiRegions.push({
      x: x + w / 2 - 115,
      y: y + 286,
      w: 230,
      h: 38,
      onClick: () => world.onPress(),
    });
  }

  _drawJournalOverlay(ctx, world) {
    ctx.fillStyle = 'rgba(4, 11, 20, 0.84)';
    ctx.fillRect(0, 76, VIEW.width, VIEW.height - 76);

    const x = 60;
    const y = 92;
    const w = VIEW.width - 120;
    const h = VIEW.height - 120;

    ctx.fillStyle = '#081726';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    const discovered = Object.keys(world.journal).length;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`COLLECTION JOURNAL (${discovered} / ${SPECIES.length} Species)`, x + 28, y + 40);

    if (world.lastCatch) {
      const lc = world.lastCatch;
      const lmeta = RARITY_META[lc.species.rarity];
      ctx.fillStyle = lmeta.bg;
      roundRect(ctx, x + 495, y + 16, 480, 34, 8);
      ctx.fill();
      ctx.strokeStyle = lmeta.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = lmeta.color;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`LAST CATCH: ${lc.species.name} (${lmeta.label}) • ${lc.weight} kg • +${lc.coins} Coins`, x + 510, y + 38);
    }

    // Close button
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, x + w - 120, y + 18, 96, 32, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('Close [ESC]', x + w - 108, y + 39);
    world.uiRegions.push({ x: x + w - 120, y: y + 18, w: 96, h: 32, onClick: () => world.handleAction({ type: 'closeOverlay' }) });

    // Grid of 14 species (4 columns x 4 rows)
    const cols = 4;
    const cardW = (w - 84) / cols;
    const cardH = 120;
    SPECIES.forEach((sp, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = x + 24 + col * (cardW + 12);
      const cy = y + 66 + row * (cardH + 10);
      const entry = world.journal[sp.id];
      const meta = RARITY_META[sp.rarity];

      ctx.fillStyle = entry ? 'rgba(18, 51, 72, 0.72)' : 'rgba(10, 25, 41, 0.7)';
      roundRect(ctx, cx, cy, cardW, cardH, 10);
      ctx.fill();
      ctx.strokeStyle = entry ? meta.color : 'rgba(143, 180, 194, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawFishArt(ctx, sp, cx + 56, cy + 56, 0.82, !entry);

      ctx.fillStyle = entry ? PALETTE.textMain : '#486578';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(entry ? sp.name : '???', cx + 114, cy + 32);

      ctx.fillStyle = meta.color;
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(meta.label, cx + 114, cy + 50);

      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = '12px system-ui, sans-serif';
      if (entry) {
        ctx.fillText(`Caught: ${entry.count}x`, cx + 114, cy + 74);
        ctx.fillText(`Best: ${entry.bestWeight} kg`, cx + 114, cy + 94);
      } else {
        ctx.fillText('Undiscovered', cx + 114, cy + 78);
      }
    });
  }

  _drawShopOverlay(ctx, world) {
    ctx.fillStyle = 'rgba(4, 11, 20, 0.84)';
    ctx.fillRect(0, 76, VIEW.width, VIEW.height - 76);

    const x = 110;
    const y = 104;
    const w = VIEW.width - 220;
    const h = VIEW.height - 156;

    ctx.fillStyle = '#081726';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`TACKLE & GEAR SHOP   •   ${world.coins} Coins Available`, x + 28, y + 42);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, x + w - 120, y + 18, 96, 32, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('Close [ESC]', x + w - 108, y + 39);
    world.uiRegions.push({ x: x + w - 120, y: y + 18, w: 96, h: 32, onClick: () => world.handleAction({ type: 'closeOverlay' }) });

    const categories = [
      { key: 'rod', title: 'FISHING ROD' },
      { key: 'line', title: 'TENSION LINE' },
      { key: 'lure', title: 'NIGHT LURE' },
      { key: 'lantern', title: 'PIER LANTERN' },
    ];

    const cardW = (w - 72) / 2;
    const cardH = 205;
    categories.forEach((cat, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = x + 24 + col * (cardW + 24);
      const cy = y + 74 + row * (cardH + 20);
      const level = world.gear[cat.key];
      const tiers = UPGRADES[cat.key];
      const current = tiers[level];
      const next = tiers[level + 1] || null;

      ctx.fillStyle = 'rgba(18, 51, 72, 0.65)';
      roundRect(ctx, cx, cy, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hudBorder;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`${cat.title} (TIER ${level + 1}/${tiers.length})`, cx + 20, cy + 30);

      ctx.fillStyle = PALETTE.textMain;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(current.name, cx + 20, cy + 58);

      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(current.desc, cx + 20, cy + 82);

      if (next) {
        ctx.fillStyle = PALETTE.gold;
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText(`Next: ${next.name}`, cx + 20, cy + 118);
        ctx.fillStyle = PALETTE.textMuted;
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(next.desc, cx + 20, cy + 138);

        const canBuy = world.coins >= next.cost;
        ctx.fillStyle = canBuy ? PALETTE.safeGreen : 'rgba(143, 180, 194, 0.2)';
        roundRect(ctx, cx + 20, cy + 154, cardW - 40, 36, 8);
        ctx.fill();
        ctx.fillStyle = canBuy ? '#06101c' : '#8fb4c2';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText(`UPGRADE FOR ${next.cost} COINS`, cx + 36, cy + 177);

        world.uiRegions.push({
          x: cx + 20,
          y: cy + 154,
          w: cardW - 40,
          h: 36,
          onClick: () => world.buyUpgrade(cat.key),
        });
      } else {
        ctx.fillStyle = PALETTE.gold;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.fillText('★ MAX TIER EQUIPPED ★', cx + 20, cy + 148);
      }
    });
  }

  _drawToast(ctx, toast) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, toast.timer * 1.4);
    ctx.fillStyle = 'rgba(6, 16, 28, 0.9)';
    roundRect(ctx, VIEW.width / 2 - 220, VIEW.height - 62, 440, 42, 10);
    ctx.fill();
    ctx.strokeStyle = toast.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = toast.color;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, VIEW.width / 2, VIEW.height - 36);
    ctx.restore();
  }
}
