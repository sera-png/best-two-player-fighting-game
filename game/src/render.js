// Ember Clash — every pixel is drawn in code: a sunset dojo stage, two original
// fighters built from shapes (a slim ember fox, a wide stone golem), the HUD with
// health and meter bars, hit sparks, projectiles and the round banners. Nothing is
// loaded from a file: no images, no fonts, no network.

import { FIELD, PALETTE, FONT } from './config.js';
import { PHASE } from './combat.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t) {
  const { width, height, groundY } = FIELD;
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY + 2);
  // Low sun.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 470, 120, 0, Math.PI * 2);
  ctx.fill();
  // Mountain ridges.
  ctx.fillStyle = PALETTE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(0, 470); ctx.lineTo(180, 380); ctx.lineTo(340, 470); ctx.lineTo(520, 400);
  ctx.lineTo(760, 480); ctx.lineTo(980, 390); ctx.lineTo(1140, 470); ctx.lineTo(1280, 420);
  ctx.lineTo(1280, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(0, 540); ctx.lineTo(220, 470); ctx.lineTo(430, 545); ctx.lineTo(700, 470);
  ctx.lineTo(940, 545); ctx.lineTo(1120, 480); ctx.lineTo(1280, 540);
  ctx.lineTo(1280, groundY);
  ctx.closePath();
  ctx.fill();
  // Dojo floor: wooden planks, with a gold line marking the centre of the ring.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = PALETTE.floorDark;
  for (let x = 0; x < width; x += 128) ctx.fillRect(x, groundY, 3, height - groundY);
  ctx.fillStyle = PALETTE.plank;
  ctx.fillRect(0, groundY, width, 6);
  ctx.fillStyle = 'rgba(232, 179, 74, 0.55)';
  ctx.fillRect(620, groundY + 8, 40, 4);
  // Torches at both ends, flames flickering.
  for (const tx of [70, 1210]) {
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(tx - 4, groundY - 120, 8, 120);
    const flick = Math.sin(t * 9 + tx) * 4;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(tx - 12, groundY - 118);
    ctx.quadraticCurveTo(tx + flick, groundY - 168, tx + 12, groundY - 118);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(tx - 6, groundY - 118);
    ctx.quadraticCurveTo(tx - flick, groundY - 148, tx + 6, groundY - 118);
    ctx.closePath();
    ctx.fill();
  }
}

/** Draw one fighter at its feet position, facing right after the flip. */
export function drawFighter(ctx, f, t) {
  const def = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + f.x) * 2 : 0;
  const crouch = f.state === 'crouch' || f.state === 'block' ? 26 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - crouch * 0.4);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') {
    ctx.rotate(-Math.PI / 2 * 0.92);
    ctx.translate(0, 6);
  }
  const flash = f.flash > 0;
  const main = flash ? '#ffffff' : def.color;
  const dark = flash ? '#ffffff' : def.dark;
  const light = flash ? '#ffffff' : def.light;

  // Shadow on the ground (skip while lying down: the body is the shadow's place).
  if (f.state !== 'ko') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, crouch * 0.4 + 4, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const airTuck = f.state === 'jump' ? -22 : 0;

  // Back leg.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -78 + bob);
  ctx.lineTo(-16 - legSwing * 0.5, 0 + airTuck);
  ctx.stroke();
  // Back arm.
  ctx.strokeStyle = main;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(0, -128 + bob);
  ctx.lineTo(-22, -92 + bob);
  ctx.stroke();

  // Fox tail / golem back plate.
  if (def.silhouette === 'fox') {
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-14, -84 + bob);
    ctx.quadraticCurveTo(-58, -70 + bob, -64, -34 + bob);
    ctx.quadraticCurveTo(-40, -30 + bob, -30, -58 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.moveTo(-58, -44 + bob);
    ctx.quadraticCurveTo(-66, -32 + bob, -56, -28 + bob);
    ctx.quadraticCurveTo(-48, -34 + bob, -50, -44 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = dark;
    rr(ctx, -34, -146 + bob, 30, 66, 10);
    ctx.fill();
  }

  // Torso.
  ctx.fillStyle = main;
  if (def.silhouette === 'fox') {
    rr(ctx, -20, -138 + bob, 44, 66, 16);
    ctx.fill();
    ctx.fillStyle = light;
    rr(ctx, -20, -138 + bob, 44, 20, 10);
    ctx.fill();
  } else {
    rr(ctx, -30, -150 + bob, 62, 76, 14);
    ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, -30, -150 + bob, 62, 18, 10);
    ctx.fill();
    // Stone cracks.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -132 + bob); ctx.lineTo(6, -118 + bob); ctx.lineTo(-2, -104 + bob);
    ctx.stroke();
  }

  // Front leg.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(6, -78 + bob);
  ctx.lineTo(18 + legSwing * 0.5, 0 + airTuck);
  ctx.stroke();

  // Head.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.arc(8, -158 + bob, 22, 0, Math.PI * 2);
  ctx.fill();
  if (def.silhouette === 'fox') {
    // Pointed ears.
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-8, -172 + bob); ctx.lineTo(-14, -196 + bob); ctx.lineTo(4, -180 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -176 + bob); ctx.lineTo(16, -198 + bob); ctx.lineTo(28, -180 + bob);
    ctx.closePath();
    ctx.fill();
    // Snout.
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(22, -158 + bob); ctx.lineTo(40, -152 + bob); ctx.lineTo(22, -146 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    // Golem brow and jaw plates.
    ctx.fillStyle = dark;
    rr(ctx, -12, -182 + bob, 44, 12, 6);
    ctx.fill();
    rr(ctx, -6, -146 + bob, 34, 12, 5);
    ctx.fill();
    // Glowing core eyes.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(6, -160 + bob, 3.5, 0, Math.PI * 2);
    ctx.arc(20, -160 + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye (fox) or single brow line (golem handled above).
  if (def.silhouette === 'fox') {
    ctx.fillStyle = '#1a1426';
    ctx.beginPath();
    ctx.arc(18, -162 + bob, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front arm: pose depends on state.
  ctx.strokeStyle = light;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(6, -126 + bob);
  if (f.state === 'attack' && f.moveName === 'jab') {
    ctx.lineTo(58, -118 + bob); // straight punch
  } else if (f.state === 'attack' && f.moveName === 'kick') {
    ctx.lineTo(30, -100 + bob); // guard while the leg does the work
  } else if (f.state === 'attack' && f.moveName === 'sweep') {
    ctx.lineTo(34, -96 + bob);
  } else if (f.state === 'attack' && f.moveName === 'special') {
    ctx.lineTo(52, -126 + bob); // both hands thrust forward
  } else if (f.state === 'block' || f.state === 'blockstun') {
    ctx.lineTo(30, -128 + bob); // forearms crossed in front
    ctx.moveTo(6, -126 + bob);
    ctx.lineTo(28, -104 + bob);
  } else if (f.state === 'win') {
    ctx.lineTo(34, -176 + bob); // fist raised
  } else if (f.state === 'hit') {
    ctx.lineTo(-6, -140 + bob); // flinch back
  } else {
    ctx.lineTo(24, -98 + bob); // guard
  }
  ctx.stroke();

  // Kick / sweep leg, extended forward.
  if (f.state === 'attack' && (f.moveName === 'kick' || f.moveName === 'sweep')) {
    const high = f.moveName === 'kick';
    ctx.strokeStyle = dark;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(6, -78 + bob);
    ctx.lineTo(high ? 74 : 66, high ? -104 + bob : -26);
    ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(high ? 78 : 70, high ? -104 + bob : -26, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Block shield shimmer.
  if (f.state === 'block' || f.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(44, -112 + bob, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawProjectile(ctx, p, t) {
  ctx.save();
  if (p.kind === 'ember') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Tail.
    ctx.fillStyle = 'rgba(255, 122, 47, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x - Math.sign(p.vx) * p.size, p.y - 8);
    ctx.lineTo(p.x - Math.sign(p.vx) * (p.size + 34), p.y);
    ctx.lineTo(p.x - Math.sign(p.vx) * p.size, p.y + 8);
    ctx.closePath();
    ctx.fill();
  } else {
    // Quake: rolling rocks along the ground.
    for (let i = 0; i < 3; i += 1) {
      const rx = p.x - Math.sign(p.vx) * i * 22;
      ctx.fillStyle = i === 0 ? p.color : '#5aa898';
      ctx.beginPath();
      ctx.arc(rx, FIELD.groundY - 12 - i * 4, 16 - i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(143, 232, 212, 0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x, FIELD.groundY - 4, 40, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life * 3);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w - 14, 0); ctx.lineTo(w, h); ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a33327';
  ctx.beginPath();
  ctx.moveTo(2, 2); ctx.lineTo(w - 14, 2); ctx.lineTo(w - 2, h - 2); ctx.lineTo(2, h - 2);
  ctx.closePath();
  ctx.fill();
  const fw = Math.max(0, (w - 18) * frac);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(2, 2); ctx.lineTo(2 + fw, 2); ctx.lineTo(2 + fw - 10, h - 2); ctx.lineTo(2, h - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff3e0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w - 14, 0); ctx.lineTo(w, h); ctx.lineTo(0, h);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawHUD(ctx, match) {
  const a = match.fighterA;
  const b = match.fighterB;
  // Names and health.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(a.def.name, 40, 34);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 1240, 34);
  healthBar(ctx, 40, 44, 480, 26, a.hp / a.def.hp, PALETTE.p1bar, false);
  healthBar(ctx, 760, 44, 480, 26, b.hp / b.def.hp, PALETTE.p2bar, true);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23d' : 'rgba(255,243,224,0.25)';
    ctx.beginPath(); ctx.arc(52 + i * 26, 88, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23d' : 'rgba(255,243,224,0.25)';
    ctx.beginPath(); ctx.arc(1228 - i * 26, 88, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff3e0';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.timer;
  ctx.font = 'bold 34px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.clock)), 640, 74);
  // Meter bars.
  const meter = (x, frac, color, align) => {
    ctx.fillStyle = '#241a2e';
    rr(ctx, x, 676, 300, 14, 7);
    ctx.fill();
    ctx.fillStyle = color;
    if (frac > 0) { rr(ctx, x + 2, 678, Math.max(10, 296 * frac), 10, 5); ctx.fill(); }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = align;
    ctx.fillText('METER', align === 'left' ? x : x + 300, 668);
  };
  meter(40, a.meter / 100, PALETTE.meter, 'left');
  meter(940, b.meter / 100, PALETTE.meter, 'right');
  // Special-ready glow.
  if (a.meter >= 50) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('SPECIAL READY  [H]', 40, 712);
  }
  if (b.meter >= 50) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('[ ; ]  SPECIAL READY', 1240, 712);
  }
}

export function drawBanner(ctx, text, sub, scale = 1) {
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 96px ' + FONT;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#241a2e';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 26px ' + FONT;
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 48);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

/** Title-screen mode buttons, shared with main.js for click hit-testing. */
export const TITLE_BUTTONS = [
  { id: '2p', label: '2 PLAYERS', sub: 'same keyboard', x: 390, y: 340, w: 220, h: 84 },
  { id: 'cpu', label: 'VS CPU', sub: 'you are PYRA', x: 670, y: 340, w: 220, h: 84 },
];

export function drawTitle(ctx, t, mode) {
  // Dim the stage behind the title.
  ctx.fillStyle = 'rgba(26, 20, 38, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe08a';
  ctx.font = '900 110px ' + FONT;
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#241a2e';
  ctx.strokeText('EMBER CLASH', 640, 190);
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 28px ' + FONT;
  ctx.fillText('PYRA the Ember Fox  vs  GROM the Stone Golem', 640, 240);
  ctx.font = '22px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('A two-player fighting game — best of 3 rounds, 60 seconds a round', 640, 278);

  // Mode buttons.
  const buttons = TITLE_BUTTONS;
  for (const b of buttons) {
    const hot = mode === b.id;
    ctx.fillStyle = hot ? '#ffd23d' : '#241a2e';
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 3;
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.stroke();
    ctx.fillStyle = hot ? '#241a2e' : PALETTE.text;
    ctx.font = '900 30px ' + FONT;
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 40);
    ctx.font = '18px ' + FONT;
    ctx.fillText(b.sub, b.x + b.w / 2, b.y + 66);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '20px ' + FONT;
  ctx.fillText('Press  1  for 2 Players    ·    2  for VS CPU    ·    or click a button', 640, 470);

  // Controls.
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillText('CONTROLS', 640, 530);
  ctx.font = '19px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · V sweep · H special', 640, 562);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L kick · , sweep · ; special', 640, 590);
  ctx.fillText('Hold away from your opponent to block · Meter builds as you fight · M mutes sound', 640, 618);
  ctx.fillText('First to win 2 rounds takes the match', 640, 652);
}

export function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(26, 20, 38, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const w = match.winner;
  ctx.textAlign = 'center';
  ctx.fillStyle = w ? w.def.color : PALETTE.text;
  ctx.font = '900 84px ' + FONT;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#241a2e';
  ctx.strokeText(`${w.def.name} WINS!`, 640, 300);
  ctx.fillText(`${w.def.name} WINS!`, 640, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(`${w.def.title} takes the match ${w.roundsWon} – ${match.loser ? match.loser.roundsWon : 0}`, 640, 350);
  ctx.font = '22px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press R for a rematch · Esc for the title screen', 640, 420);
}
