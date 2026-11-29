// One fighter: position, facing, health, meter and the state machine that
// drives every pose — idle, walk, jump, attack, block, hit, knocked out and
// the winner's pose. The fighter knows nothing about the other fighter; the
// combat module resolves hits between two of these.

import { FIGHTERS, GROUND_Y, MOVES, SPECIALS, SPECIAL_COST, STAGE_LEFT, STAGE_RIGHT } from './config.js';

export const STATES = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  ATTACK: 'attack',
  BLOCK: 'block',
  HIT: 'hit',
  KO: 'ko',
  WIN: 'win',
  DOWN: 'down',
};

export class Fighter {
  constructor(fighterId, x, facing) {
    const def = FIGHTERS[fighterId];
    this.def = def;
    this.id = fighterId;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATES.IDLE;
    this.stateT = 0;
    this.attackId = null;
    this.attackT = 0;
    this.hasHit = false;
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.flashT = 0;
    this.onGround = true;
    this.walkPhase = 0;
    this.blocking = false;
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.def.height;
  }

  get alive() {
    return this.health > 0;
  }

  /** Start an attack if the fighter is free to act. Returns true when the
   * attack began. */
  startAttack(moveId) {
    if (this.state !== STATES.IDLE && this.state !== STATES.WALK && this.state !== STATES.BLOCK) return false;
    const move = moveId === 'special' ? SPECIALS[this.def.special] : MOVES[moveId];
    if (!move) return false;
    if (moveId === 'special' && this.meter < SPECIAL_COST) return false;
    if (moveId === 'special') this.meter -= SPECIAL_COST;
    this.attackId = moveId;
    this.attackT = 0;
    this.hasHit = false;
    this.state = STATES.ATTACK;
    this.stateT = 0;
    this.vx = 0;
    return true;
  }

  /** The move's timing for this attack, or null when not attacking. */
  currentMove() {
    if (this.state !== STATES.ATTACK || !this.attackId) return null;
    return this.attackId === 'special' ? SPECIALS[this.def.special] : MOVES[this.attackId];
  }

  /** Is the attack in its active (can-hit) window right now? */
  attackActive() {
    const move = this.currentMove();
    if (!move) return false;
    return this.attackT >= move.startup && this.attackT < move.startup + move.active;
  }

  /** How far through the attack, 0 at the first frame, 1 at the last. */
  attackProgress() {
    const move = this.currentMove();
    if (!move) return 0;
    const total = move.startup + move.active + move.recovery;
    return Math.min(1, this.attackT / total);
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
  }

  gainMeter(amount) {
    this.meter = Math.min(100, this.meter + amount);
  }

  /** Step the fighter one fixed frame: gravity, walking, attack timing,
   * hit stun and the knock-out fall. Movement input arrives as an axis
   * (-1, 0, +1) and a block flag; the caller passes the opponent's x so
   * the fighter always faces the fight. */
  step(axis, wantBlock, opponentX) {
    this.facing = opponentX >= this.x ? 1 : -1;
    if (this.flashT > 0) this.flashT--;
    this.stateT++;

    if (this.state === STATES.KO || this.state === STATES.DOWN || this.state === STATES.WIN) {
      if (this.state === STATES.KO && this.stateT > 46) {
        this.state = STATES.DOWN;
        this.stateT = 0;
      }
      return;
    }

    if (this.state === STATES.HIT) {
      // Hit stun: pushed back, unable to act, then free again.
      this.x += this.vx;
      this.vx *= 0.8;
      if (this.stateT >= 14) {
        this.state = STATES.IDLE;
        this.stateT = 0;
        this.vx = 0;
      }
      this._clampStage();
      return;
    }

    if (this.state === STATES.ATTACK) {
      this.attackT++;
      const move = this.currentMove();
      const total = move.startup + move.active + move.recovery;
      // Fenn's special carries him forward through the gap.
      if (this.attackId === 'special' && this.def.special === 'fenn' && this.attackT <= 10) {
        this.x += this.facing * 9;
      }
      if (this.attackT >= total) {
        this.state = STATES.IDLE;
        this.stateT = 0;
        this.attackId = null;
      }
      this._clampStage();
      return;
    }

    // Free states: walk, jump, block, idle.
    this.blocking = wantBlock && this.onGround;
    if (this.blocking) {
      this.state = STATES.BLOCK;
      this.vx = 0;
    } else if (!this.onGround) {
      this.state = STATES.JUMP;
    } else if (axis !== 0) {
      this.state = STATES.WALK;
      this.walkPhase += 0.22;
      this.x += axis * this.def.walkSpeed;
    } else {
      this.state = STATES.IDLE;
    }

    if (!this.onGround) {
      this.vy += 0.7;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
      }
    }
    this._clampStage();
  }

  jump() {
    if (this.onGround && (this.state === STATES.IDLE || this.state === STATES.WALK)) {
      this.vy = -this.def.jumpSpeed;
      this.onGround = false;
      this.state = STATES.JUMP;
      this.stateT = 0;
      return true;
    }
    return false;
  }

  /** Play the knock-out: the fighter falls and stays down. */
  knockOut() {
    this.state = STATES.KO;
    this.stateT = 0;
    this.attackId = null;
    this.vx = -this.facing * 3;
  }

  /** The winner's pose at the end of a round. */
  celebrate() {
    this.state = STATES.WIN;
    this.stateT = 0;
    this.attackId = null;
    this.vx = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATES.IDLE;
    this.stateT = 0;
    this.attackId = null;
    this.health = 100;
    this.meter = 0;
    this.flashT = 0;
    this.onGround = true;
    this.blocking = false;
  }

  _clampStage() {
    if (this.x < STAGE_LEFT + this.width / 2) this.x = STAGE_LEFT + this.width / 2;
    if (this.x > STAGE_RIGHT - this.width / 2) this.x = STAGE_RIGHT - this.width / 2;
  }
}
