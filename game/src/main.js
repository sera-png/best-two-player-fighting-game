// Ember Clash — the entry point: screens, the fixed-step loop, input wiring,
// sound triggers and the deterministic screenshot mode (?shot=...&seed=N).
//
// Play it: serve game/ with any static server and open index.html in desktop
// Chrome. Title screen: press 1 for two players on one keyboard, 2 to fight the
// CPU as Pyra, or click a button. R rematches, Esc returns to the title, M mutes.

import { FIELD, FIGHTERS, STEP } from './config.js';
import { Keyboard, P1_KEYS, P2_KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { Match, PHASE } from './combat.js';
import { makeAI, aiInput } from './ai.js';
import { applyShot } from './shots.js';
import {
  drawStage, drawFighter, drawProjectile, drawParticles, drawHUD,
  drawBanner, drawTitle, drawMatchEnd, TITLE_BUTTONS,
} from './render.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');
const status = document.getElementById('status');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const keyboard = new Keyboard();
const sounds = new SoundBank();
const ai = makeAI(seed);

let screen = 'title'; // 'title' | 'fight'
let mode = '2p'; // '2p' | 'cpu'
let match = new Match(FIGHTERS.pyra, FIGHTERS.grom, seed);
let hoverMode = null;
let shotStaged = false;
let time = 0;
let lastNow = performance.now();
let accumulator = 0;

function setStatus(text) {
  if (status) status.textContent = text;
}

function startMatch(nextMode) {
  mode = nextMode;
  match = new Match(FIGHTERS.pyra, FIGHTERS.grom, seed);
  screen = 'fight';
  sounds.ensure();
  sounds.startMusic();
  sounds.bell();
  setStatus(`Round 1. ${match.fighterA.def.name} versus ${match.fighterB.def.name}. Fight!`);
}

/** One fixed simulation step. */
function step() {
  keyboard.tick();
  if (screen !== 'fight') return;

  const inputA = keyboard.readPlayer(P1_KEYS);
  let inputB;
  if (mode === 'cpu') {
    const danger = { projectileIncoming: false };
    for (const p of match.projectiles) {
      if (p.owner === match.fighterA && p.vx > 0 && p.x < match.fighterB.x && match.fighterB.x - p.x < 420) {
        danger.projectileIncoming = true;
      }
    }
    inputB = aiInput(ai, match.fighterB, match.fighterA, STEP, danger);
  } else {
    inputB = keyboard.readPlayer(P2_KEYS);
  }

  const events = match.step(inputA, inputB);
  for (const e of events) {
    if (e.type === 'spark') match.addSparks(e.x, e.y, e.big);
    if (e.type === 'hit') { sounds.hit(); match.addSparks(e.defender.x - e.attacker.facing * 30, e.defender.y - 105, e.move.damage >= 9); }
    if (e.type === 'blocked') sounds.block();
    if (e.type === 'special') sounds.special();
    if (e.type === 'fireball') sounds.fireball();
    if (e.type === 'ko') { sounds.ko(); sounds.stopMusic(); setStatus(`${e.winner.def.name} wins the round!`); }
    if (e.type === 'timeup') { sounds.ko(); sounds.stopMusic(); setStatus(`Time up — ${e.winner.def.name} takes the round.`); }
    if (e.type === 'draw') setStatus('Draw — the round is replayed.');
    if (e.type === 'fight') { sounds.bell(); setStatus('Fight!'); }
    if (e.type === 'matchend') { sounds.roundWin(); setStatus(`${e.winner.def.name} wins the match! Press R for a rematch.`); }
  }

  // Whiff sounds for attacks that started this frame.
  if (match.fighterA.state === 'attack' && match.fighterA.stateTime <= STEP && match.fighterA.moveName !== 'special') sounds.whiff();
  if (match.fighterB.state === 'attack' && match.fighterB.stateTime <= STEP && match.fighterB.moveName !== 'special') sounds.whiff();

  // Match over: R rematches, Esc goes back to the title.
  if (match.phase === PHASE.MATCH_END) {
    if (keyboard.wasPressed('KeyR')) { sounds.ensure(); startMatch(mode); }
    if (keyboard.wasPressed('Escape')) { screen = 'title'; sounds.stopMusic(); }
  }
}

function draw() {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, time);
  if (screen === 'title') {
    drawTitle(ctx, time, hoverMode);
    ctx.restore();
    return;
  }
  for (const p of match.projectiles) drawProjectile(ctx, p, time);
  drawFighter(ctx, match.fighterA, time);
  drawFighter(ctx, match.fighterB, time);
  drawParticles(ctx, match.particles);
  drawHUD(ctx, match);
  if (match.phase === PHASE.INTRO) {
    const scale = match.phaseTime < 0.2 ? 0.6 + match.phaseTime * 2 : 1;
    drawBanner(ctx, match.banner, 'First to 2 rounds', scale);
  } else if (match.phase === PHASE.FIGHT && match.banner === 'FIGHT!' && match.phaseTime < 0.7) {
    drawBanner(ctx, 'FIGHT!', '', 1);
  } else if (match.phase === PHASE.ROUND_END) {
    drawBanner(ctx, match.banner, match.roundWinner ? `${match.roundWinner.def.name} takes round ${match.round}` : 'Replay the round');
  } else if (match.phase === PHASE.MATCH_END) {
    drawMatchEnd(ctx, match);
  }
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000);
  lastNow = now;
  time += dt;
  // Debug handle for play-testing: lets a test read the live match state.
  window.__match = match;
  window.__screen = screen;

  // Screenshot mode: stage once, draw the frozen frame, signal readiness.
  if (shot) {
    if (!shotStaged) {
      screen = applyShot(match, shot);
      shotStaged = true;
    }
    draw();
    window.__shotReady = true;
    return;
  }

  // Title screen keys.
  if (screen === 'title') {
    keyboard.tick();
    if (keyboard.wasPressed('Digit1')) startMatch('2p');
    if (keyboard.wasPressed('Digit2')) startMatch('cpu');
    if (keyboard.wasPressed('KeyM')) sounds.toggleMute();
  }
  if (keyboard.wasPressed('KeyM')) sounds.toggleMute();

  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    step();
    accumulator -= STEP;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;
  draw();
  requestAnimationFrame(frame);
}

// Mouse: click a mode button on the title screen.
canvas.addEventListener('click', (e) => {
  if (screen !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (FIELD.width / rect.width);
  const y = (e.clientY - rect.top) * (FIELD.height / rect.height);
  for (const b of TITLE_BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      sounds.select();
      startMatch(b.id);
      return;
    }
  }
});

// Mouse: hover highlight on the mode buttons.
canvas.addEventListener('mousemove', (e) => {
  if (screen !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (FIELD.width / rect.width);
  const y = (e.clientY - rect.top) * (FIELD.height / rect.height);
  hoverMode = null;
  for (const b of TITLE_BUTTONS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) hoverMode = b.id;
  }
});

setStatus('Ember Clash. Press 1 for two players, 2 to fight the CPU.');
requestAnimationFrame(frame);
