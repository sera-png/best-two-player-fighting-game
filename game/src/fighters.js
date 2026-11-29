// Ember Clash — one fighter: its body, its state machine and its moves.
// A fighter is a point on the ground (x, y = feet) with a facing, a state and a
// clock. Attacks run on frame counts: startup, active (the hit lands), recovery.
// Blocking is holding away from the opponent (or crouching); a blocked hit still
// chips 1 damage and pushes the defender back.

import { FIELD, FIGHTER, STEP } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', BLOCKSTUN: 'blockstun', KO: 'ko', WIN: 'win',
};

export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    hp: def.hp,
    meter: 0,
    state: STATES.IDLE,
    stateTime: 0, // seconds in this state
    move: null, // active move definition, while attacking
    moveName: null,
    attackHasHit: false,
    roundsWon: 0,
    onGround: true,
    walkPhase: 0,
    flash: 0, // white hit flash, seconds left
  };
}

export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = FIELD.groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = f.def.hp;
  f.meter = 0;
  f.state = STATES.IDLE;
  f.stateTime = 0;
  f.move = null;
  f.moveName = null;
  f.attackHasHit = false;
  f.onGround = true;
  f.flash = 0;
}

/** Start an attack if the fighter can act; returns true when it began. */
export function startAttack(f, name) {
  if (f.state === STATES.KO) return false;
  if (f.state === STATES.ATTACK || f.state === STATES.HIT || f.state === STATES.BLOCKSTUN) return false;
  if (name === 'special' && f.meter < FIGHTER.specialCost) return false;
  const move = f.def[name];
  if (!move) return false;
  if (name === 'special') f.meter -= FIGHTER.specialCost;
  f.state = STATES.ATTACK;
  f.stateTime = 0;
  f.move = move;
  f.moveName = name;
  f.attackHasHit = false;
  f.vx = 0;
  return true;
}

function stateFrames(f) {
  return Math.floor(f.stateTime / STEP);
}

/** Is the fighter in the active (hitting) frames of its attack? */
export function attackIsActive(f) {
  if (f.state !== STATES.ATTACK || !f.move) return false;
  const t = stateFrames(f);
  return t >= f.move.startup && t < f.move.startup + f.move.active;
}

/** Has the attack's whole frame count run out? */
function attackFinished(f) {
  const t = stateFrames(f);
  return t >= f.move.startup + f.move.active + f.move.recovery;
}

export function gainMeter(f, amount) {
  f.meter = Math.min(FIGHTER.maxMeter, f.meter + amount);
}

/** Apply a hit: damage, stun, knockback and meter. Returns 'hit' | 'blocked' | 'ko'. */
export function applyHit(defender, attacker, move, events) {
  const blocking = defender.state === STATES.BLOCK || defender.state === STATES.BLOCKSTUN;
  const awayHeld = defender.blockHeld === true;
  if (blocking && awayHeld) {
    defender.hp = Math.max(0, defender.hp - FIGHTER.chipDamage);
    defender.state = STATES.BLOCKSTUN;
    defender.stateTime = 0;
    defender.lastBlockstun = move.blockstun;
    defender.vx = attacker.facing * move.knockback * 0.6;
    defender.flash = 0;
    gainMeter(defender, FIGHTER.meterOnBlock);
    gainMeter(attacker, FIGHTER.meterOnHitDealt);
    events.push({ type: 'blocked', defender, attacker });
    return defender.hp <= 0 ? 'ko' : 'blocked';
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.state = STATES.HIT;
  defender.stateTime = 0;
  defender.lastHitstun = move.hitstun;
  defender.vx = attacker.facing * move.knockback;
  defender.flash = 0.12;
  gainMeter(defender, FIGHTER.meterOnHitTaken);
  gainMeter(attacker, FIGHTER.meterOnHitDealt);
  events.push({ type: 'hit', defender, attacker, move });
  if (defender.hp <= 0) {
    defender.state = STATES.KO;
    defender.stateTime = 0;
    defender.vy = -320;
    defender.vx = attacker.facing * 260;
    return 'ko';
  }
  return 'hit';
}

/**
 * Step one fighter for a frame. `input` is the player's logical input (or the AI's),
 * `opponent` is the other fighter, `events` collects combat events for this frame.
 * Returns nothing; the match code reads state afterwards.
 */
export function stepFighter(f, input, opponent, events) {
  f.stateTime += STEP;
  if (f.flash > 0) f.flash -= STEP;

  // Face the opponent while standing on the ground and free to act.
  if (f.onGround && f.state !== STATES.KO && f.state !== STATES.HIT && f.state !== STATES.BLOCKSTUN) {
    f.facing = opponent.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case STATES.WIN: {
      // Victory pose: stand still, fists raised by the renderer.
      return;
    }
    case STATES.KO: {
      // Fallen: slide along the ground, then lie still.
      f.x += f.vx * STEP;
      f.vx *= 0.9;
      if (!f.onGround) {
        f.vy += FIGHTER.gravity * STEP;
        f.y += f.vy * STEP;
        if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; }
      }
      return;
    }
    case STATES.HIT:
    case STATES.BLOCKSTUN: {
      const frames = stateFrames(f);
      const limit = f.state === STATES.HIT ? f.lastHitstun ?? 13 : f.lastBlockstun ?? 8;
      f.x += f.vx * STEP;
      f.vx *= 0.86;
      if (!f.onGround) {
        f.vy += FIGHTER.gravity * STEP;
        f.y += f.vy * STEP;
        if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; }
      }
      if (frames >= limit) { f.state = STATES.IDLE; f.stateTime = 0; f.vx = 0; f.move = null; f.moveName = null; }
      return;
    }
    case STATES.ATTACK: {
      // Lunge a little on jabs and kicks; specials plant the feet.
      if (f.moveName === 'jab' || f.moveName === 'kick') f.x += f.facing * 26 * STEP;
      if (attackFinished(f)) { f.state = STATES.IDLE; f.stateTime = 0; f.move = null; f.moveName = null; }
      return;
    }
    case STATES.JUMP: {
      f.vy += FIGHTER.gravity * STEP;
      f.y += f.vy * STEP;
      f.x += f.vx * STEP;
      if (f.y >= FIELD.groundY) {
        f.y = FIELD.groundY; f.vy = 0; f.vx = 0; f.onGround = true;
        f.state = STATES.IDLE; f.stateTime = 0;
      }
      return;
    }
    default: break;
  }

  // Free to act: walk, jump, crouch, block, attack.
  const away = f.facing === 1 ? input.left : input.right;
  const toward = f.facing === 1 ? input.right : input.left;
  f.blockHeld = away || input.down;

  if (input.jump && f.onGround) {
    f.state = STATES.JUMP;
    f.stateTime = 0;
    f.vy = f.def.jumpVelocity;
    f.vx = (toward ? 1 : 0) * f.facing * f.def.walkSpeed * 0.8
      + (away ? -1 : 0) * f.facing * f.def.walkSpeed * 0.8;
    f.onGround = false;
    return;
  }

  if (input.special && f.meter >= FIGHTER.specialCost) {
    if (startAttack(f, 'special')) { events.push({ type: 'special', fighter: f }); return; }
  }
  if (input.jab && startAttack(f, 'jab')) return;
  if (input.kick && startAttack(f, 'kick')) return;
  if (input.sweep && startAttack(f, 'sweep')) return;

  if (input.down) {
    f.state = STATES.CROUCH;
    f.stateTime = 0;
    f.vx = 0;
    return;
  }
  if (away) {
    f.state = STATES.BLOCK;
    f.stateTime = 0;
    f.vx = 0;
    return;
  }
  if (toward || input.left || input.right) {
    const dir = toward ? f.facing : -f.facing;
    f.state = STATES.WALK;
    f.x += dir * f.def.walkSpeed * STEP;
    f.walkPhase += STEP * 10;
    return;
  }
  f.state = STATES.IDLE;
}
