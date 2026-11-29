// Ember Clash — the match: two fighters, projectiles, the round clock, hitstop and
// the best-of-three. One fixed step advances everything; the renderer only reads.

import { FIELD, FIGHTER, ROUND, STEP } from './config.js';
import { attackIsActive, applyHit, makeFighter, resetFighter, stepFighter, STATES } from './fighters.js';
import { mulberry32 } from './random.js';

export const PHASE = {
  INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'round_end', MATCH_END: 'match_end',
};

export class Match {
  constructor(defA, defB, seed = 1) {
    this.rng = mulberry32(seed);
    this.fighterA = makeFighter(defA, 420, 1);
    this.fighterB = makeFighter(defB, 860, -1);
    this.projectiles = [];
    this.particles = [];
    this.shake = 0;
    this.hitstop = 0;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.round = 1;
    this.clock = ROUND.time;
    this.banner = `ROUND ${this.round}`;
    this.winner = null;
    this.loser = null;
    this.events = [];
    this.roundWinner = null;
  }

  startRound() {
    resetFighter(this.fighterA, 420, 1);
    resetFighter(this.fighterB, 860, -1);
    this.projectiles = [];
    this.particles = [];
    this.shake = 0;
    this.hitstop = 0;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.clock = ROUND.time;
    this.banner = `ROUND ${this.round}`;
    this.roundWinner = null;
    this.winner = null;
    this.loser = null;
  }

  /** One fighter's attack point, in world coordinates, for the active frames. */
  attackPoint(f) {
    const reach = f.move.reach;
    const y = f.y - (f.moveName === 'sweep' ? 30 : 105);
    return { x: f.x + f.facing * reach, y, reach };
  }

  inRange(attacker, defender) {
    const p = this.attackPoint(attacker);
    const dx = Math.abs(defender.x - attacker.x);
    const dy = Math.abs(defender.y - p.y);
    const verticalOk = defender.onGround ? dy < 130 : dy < 150;
    return dx < p.reach + FIGHTER.width / 2 && verticalOk && defender.state !== STATES.KO;
  }

  spawnProjectile(owner) {
    const def = owner.def.projectile;
    const y = def.arc ? FIELD.groundY - 26 : owner.y - 110;
    this.projectiles.push({
      owner, kind: def.kind, x: owner.x + owner.facing * 60, y,
      vx: owner.facing * def.speed, damage: def.damage, size: def.size,
      color: def.color, life: 2.2, hitDone: false,
    });
    this.events.push({ type: 'fireball', fighter: owner });
  }

  /** Resolve one melee hit: sparks, shake, hitstop, damage. */
  resolveMeleeHit(attacker, defender) {
    const move = attacker.move;
    attacker.attackHasHit = true;
    this.hitstop = move.hitstop / 60;
    this.shake = Math.min(10, 3 + move.damage * 0.5);
    const result = applyHit(defender, attacker, move, this.events);
    this.events.push({ type: 'spark', x: defender.x - attacker.facing * 30, y: defender.y - 105, big: move.damage >= 9 });
    if (result === 'ko') this.endRound(attacker, defender);
  }

  resolveProjectileHit(proj, defender) {
    const fakeMove = { damage: proj.damage, hitstun: 16, blockstun: 11, knockback: 220, hitstop: 5 };
    this.hitstop = 5 / 60;
    this.shake = 7;
    const result = applyHit(defender, proj.owner, fakeMove, this.events);
    this.events.push({ type: 'spark', x: proj.x, y: proj.y, big: true });
    if (result === 'ko') this.endRound(proj.owner, defender);
  }

  endRound(winner, loser) {
    if (this.phase !== PHASE.FIGHT) return;
    winner.roundsWon += 1;
    this.roundWinner = winner;
    this.winner = winner;
    this.loser = loser;
    loser.state = STATES.KO;
    winner.state = STATES.WIN;
    winner.stateTime = 0;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    this.banner = winner.roundsWon >= ROUND.winsNeeded ? 'K.O. — MATCH!' : 'K.O.!';
    this.events.push({ type: 'ko', winner });
  }

  timeUp() {
    if (this.phase !== PHASE.FIGHT) return;
    const a = this.fighterA;
    const b = this.fighterB;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    if (a.hp === b.hp) {
      this.banner = 'DRAW';
      this.roundWinner = null;
      this.events.push({ type: 'draw' });
      return;
    }
    const winner = a.hp > b.hp ? a : b;
    const loser = winner === a ? b : a;
    winner.roundsWon += 1;
    this.roundWinner = winner;
    this.winner = winner;
    this.loser = loser;
    loser.state = STATES.KO;
    winner.state = STATES.WIN;
    winner.stateTime = 0;
    this.banner = 'TIME UP!';
    this.events.push({ type: 'timeup', winner });
  }

  nextRoundOrEnd() {
    if (this.roundWinner && this.roundWinner.roundsWon >= ROUND.winsNeeded) {
      this.phase = PHASE.MATCH_END;
      this.phaseTime = 0;
      this.banner = `${this.roundWinner.def.name} WINS!`;
      this.events.push({ type: 'matchend', winner: this.roundWinner });
      return;
    }
    if (this.roundWinner === null) {
      // Draw: replay the same round number.
      this.startRound();
      return;
    }
    this.round += 1;
    this.startRound();
  }

  /** Step the match one fixed frame. `inputA`/`inputB` are logical inputs. */
  step(inputA, inputB) {
    this.events = [];
    this.phaseTime += STEP;

    // Hitstop freezes the fighters (but not the clock on the banner).
    if (this.hitstop > 0) {
      this.hitstop -= STEP;
      this.updateParticles();
      return this.events;
    }

    if (this.phase === PHASE.INTRO) {
      if (this.phaseTime >= ROUND.introSeconds) {
        this.phase = PHASE.FIGHT;
        this.phaseTime = 0;
        this.banner = 'FIGHT!';
        this.events.push({ type: 'fight' });
      }
      this.updateParticles();
      return this.events;
    }

    if (this.phase === PHASE.ROUND_END) {
      // Let the fallen fighter finish falling and the winner celebrate.
      const idle = { left: false, right: false, jump: false, down: false, jab: false, kick: false, sweep: false, special: false };
      stepFighter(this.fighterA, idle, this.fighterB, this.events);
      stepFighter(this.fighterB, idle, this.fighterA, this.events);
      if (this.phaseTime >= ROUND.endSeconds) this.nextRoundOrEnd();
      this.updateParticles();
      return this.events;
    }

    if (this.phase === PHASE.MATCH_END) {
      this.updateParticles();
      return this.events;
    }

    // FIGHT phase.
    this.clock -= STEP;
    if (this.clock <= 0) {
      this.clock = 0;
      this.timeUp();
      return this.events;
    }

    stepFighter(this.fighterA, inputA, this.fighterB, this.events);
    stepFighter(this.fighterB, inputB, this.fighterA, this.events);

    // Keep fighters inside the arena and apart.
    for (const f of [this.fighterA, this.fighterB]) {
      f.x = Math.max(70, Math.min(FIELD.width - 70, f.x));
    }
    const minGap = FIGHTER.width * 0.9;
    const gap = this.fighterB.x - this.fighterA.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.fighterA.x -= dir * push;
      this.fighterB.x += dir * push;
    }

    // Melee hits land on the first active frame that reaches the opponent.
    for (const [attacker, defender] of [[this.fighterA, this.fighterB], [this.fighterB, this.fighterA]]) {
      if (attackIsActive(attacker) && !attacker.attackHasHit && this.inRange(attacker, defender)) {
        this.resolveMeleeHit(attacker, defender);
      }
      // A special's startup throws its projectile once.
      if (attacker.state === STATES.ATTACK && attacker.moveName === 'special'
        && !attacker.projectileThrown && Math.floor(attacker.stateTime / STEP) >= attacker.move.startup) {
        attacker.projectileThrown = true;
        this.spawnProjectile(attacker);
      }
      if (attacker.state !== STATES.ATTACK) attacker.projectileThrown = false;
    }

    // Projectiles travel and hit.
    for (const proj of this.projectiles) {
      proj.x += proj.vx * STEP;
      proj.life -= STEP;
      const target = proj.owner === this.fighterA ? this.fighterB : this.fighterA;
      if (!proj.hitDone && Math.abs(proj.x - target.x) < 46
        && Math.abs(proj.y - (target.y - 100)) < 110 && target.state !== STATES.KO) {
        proj.hitDone = true;
        proj.life = 0;
        this.resolveProjectileHit(proj, target);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < FIELD.width + 40);

    this.updateParticles();
    return this.events;
  }

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.vy += 900 * STEP;
      p.life -= STEP;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - STEP * 30);
  }

  addSparks(x, y, big) {
    const n = big ? 22 : 12;
    for (let i = 0; i < n; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 140 + this.rng() * (big ? 480 : 300);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.3 + this.rng() * 0.3,
        size: 3 + this.rng() * 6,
        color: this.rng() < 0.5 ? '#ffe08a' : '#ffffff',
      });
    }
  }
}
