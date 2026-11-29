// Ember Clash — the CPU opponent: a simple state machine that reads the fight and
// decides what to do. It approaches when far, attacks when in range, blocks
// sometimes after taking a hit, jumps over ground shockwaves, and spends its meter
// on a special when it has one. Its decisions tick on a timer so it feels human,
// not frame-perfect.

import { FIGHTER } from './config.js';

export function makeAI(seed = 7) {
  return {
    seed,
    decisionTimer: 0,
    plan: 'approach', // approach | attack | retreat | block | jump | special
    planTime: 0,
    aggression: 0.55, // 0..1, higher attacks more and blocks less
  };
}

function emptyInput() {
  return { left: false, right: false, jump: false, down: false, jab: false, kick: false, sweep: false, special: false };
}

/**
 * Decide this frame's input for `me` against `foe`. `dt` is the fixed step.
 * Returns a logical input object in the same shape the keyboard produces.
 */
export function aiInput(ai, me, foe, dt, danger = {}) {
  const input = emptyInput();
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'blockstun' || me.state === 'attack') return input;

  ai.decisionTimer -= dt;
  const distance = Math.abs(foe.x - me.x);
  const towardMe = foe.x > me.x ? 'right' : 'left';
  const awayFromMe = foe.x > me.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'attack';
  // A ground shockwave rolling toward the AI: jump it, sometimes.
  if (danger.projectileIncoming && Math.random() < 0.6) {
    input.jump = true;
    input[towardMe] = true;
    return input;
  }

  if (ai.decisionTimer <= 0) {
    ai.decisionTimer = 0.25 + Math.random() * 0.45;
    const roll = Math.random();
    if (distance > 320) {
      ai.plan = roll < 0.75 ? 'approach' : 'special';
    } else if (distance > 130) {
      ai.plan = roll < 0.6 ? 'approach' : roll < 0.8 ? 'attack' : 'block';
    } else if (foeAttacking && roll < 0.4) {
      ai.plan = 'block';
    } else if (roll < ai.aggression) {
      ai.plan = 'attack';
    } else if (roll < ai.aggression + 0.2) {
      ai.plan = 'retreat';
    } else {
      ai.plan = 'block';
    }
  }

  switch (ai.plan) {
    case 'approach':
      input[towardMe] = true;
      if (distance < 150) ai.plan = 'attack';
      break;
    case 'retreat':
      input[awayFromMe] = true;
      break;
    case 'block':
      input[awayFromMe] = true;
      break;
    case 'jump':
      input.jump = true;
      input[towardMe] = true;
      ai.plan = 'approach';
      break;
    case 'special':
      if (me.meter >= FIGHTER.specialCost && distance > 150) {
        input.special = true;
      } else {
        input[towardMe] = true;
      }
      ai.plan = 'approach';
      break;
    case 'attack': {
      const roll = Math.random();
      if (distance < 120) {
        input[roll < 0.5 ? 'jab' : roll < 0.85 ? 'kick' : 'sweep'] = true;
      } else if (distance < 170) {
        input[roll < 0.6 ? 'kick' : 'sweep'] = true;
      } else {
        input[towardMe] = true;
      }
      break;
    }
    default:
      break;
  }
  return input;
}
