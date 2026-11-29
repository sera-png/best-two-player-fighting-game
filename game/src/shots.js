// Ember Clash — staged, deterministic states for the entry's screenshots.
// ?shot=start|fight|special|ko (with &seed=N) puts the game into a fixed frame:
// the title screen, a mid-fight kick landing with sparks, a special projectile
// in flight, and the KO banner over a fallen fighter. main.js renders the staged
// frame and raises window.__shotReady so a screenshot tool knows it is done.

import { FIELD, STEP } from './config.js';
import { STATES } from './fighters.js';
import { PHASE } from './combat.js';

/**
 * Stage `match` for the named shot. Returns the screen main.js should show:
 * 'title' for the title screen, 'fight' for any in-match frame.
 */
export function applyShot(match, shot) {
  const a = match.fighterA;
  const b = match.fighterB;

  if (shot === 'start') return 'title';

  // Every in-match shot runs in the FIGHT phase unless stated otherwise.
  match.phase = PHASE.FIGHT;
  match.phaseTime = 0;
  match.hitstop = 0;

  if (shot === 'fight') {
    // Mid-fight: Pyra's kick is landing on Grom, sparks flying, both hurt.
    a.x = 560; a.y = FIELD.groundY; a.facing = 1;
    a.hp = 62; a.meter = 74;
    a.state = STATES.ATTACK; a.stateTime = (a.def.kick.startup + 1) * STEP;
    a.move = a.def.kick; a.moveName = 'kick'; a.attackHasHit = true;
    b.x = 690; b.y = FIELD.groundY; b.facing = -1;
    b.hp = 78; b.meter = 41;
    b.state = STATES.HIT; b.stateTime = 5 * STEP; b.lastHitstun = 17; b.flash = 0.1;
    b.vx = 120;
    match.clock = 41;
    match.round = 2;
    a.roundsWon = 1; b.roundsWon = 0;
    match.addSparks(660, FIELD.groundY - 110, true);
    match.addSparks(648, FIELD.groundY - 96, false);
    // Scatter the sparks so the frozen frame shows the burst, not one dot.
    for (let i = 0; i < 9; i += 1) match.updateParticles();
    match.shake = 4;
    return 'fight';
  }

  if (shot === 'special') {
    // Pyra's ember bolt is halfway across the arena; Grom is blocking.
    a.x = 400; a.y = FIELD.groundY; a.facing = 1;
    a.hp = 88; a.meter = 12;
    a.state = STATES.IDLE; a.stateTime = 0.4;
    b.x = 900; b.y = FIELD.groundY; b.facing = -1;
    b.hp = 55; b.meter = 63;
    b.state = STATES.BLOCK; b.stateTime = 0.2; b.blockHeld = true;
    match.clock = 27;
    match.round = 1;
    a.roundsWon = 0; b.roundsWon = 0;
    match.projectiles = [{
      owner: a, kind: 'ember', x: 640, y: FIELD.groundY - 110,
      vx: 620, damage: 12, size: 26, color: '#ff9a3d', life: 1.5, hitDone: false,
    }];
    return 'fight';
  }

  if (shot === 'ko') {
    // The round is over: Grom is down, Pyra stands victorious, K.O. on screen.
    a.x = 590; a.y = FIELD.groundY; a.facing = 1;
    a.hp = 34; a.meter = 96;
    a.state = STATES.WIN; a.stateTime = 0.9;
    b.x = 760; b.y = FIELD.groundY; b.facing = -1;
    b.hp = 0; b.meter = 20;
    b.state = STATES.KO; b.stateTime = 1.2;
    match.clock = 18;
    match.round = 2;
    a.roundsWon = 1; b.roundsWon = 0;
    match.phase = PHASE.ROUND_END;
    match.phaseTime = 1.0;
    match.banner = 'K.O.!';
    match.roundWinner = a;
    match.winner = a;
    match.loser = b;
    match.addSparks(730, FIELD.groundY - 40, true);
    for (let i = 0; i < 9; i += 1) match.updateParticles();
    return 'fight';
  }

  return 'fight';
}
