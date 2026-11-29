// Combat: who hits whom, from how far, and what it costs. A hit lands when
// the attacker's active frames overlap the defender's body and the defender
// is in front of the attacker — reach is measured centre to centre, so a
// longer move really does out-range a shorter one. Blocking halves the hurt
// to chip damage and stops the knock-back; a clean hit stops both fighters
// for a few frames (hitstop) so the blow lands with weight.

import { PROJECTILE_RANGE, PROJECTILE_SPEED, STAGE_LEFT, STAGE_RIGHT } from './config.js';

export class Projectile {
  constructor(owner, x, y, facing) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = facing * PROJECTILE_SPEED;
    this.facing = facing;
    this.travelled = 0;
    this.dead = false;
  }

  step() {
    this.x += this.vx;
    this.travelled += Math.abs(this.vx);
    if (this.travelled > PROJECTILE_RANGE || this.x < STAGE_LEFT - 40 || this.x > STAGE_RIGHT + 40) {
      this.dead = true;
    }
  }
}

/**
 * Resolve one attacker's active frames against the defender. Returns an
 * event object when a hit lands ({ kind: 'hit' | 'block', damage, move }),
 * or null. The attacker may only land once per swing.
 */
export function resolveAttack(attacker, defender) {
  if (!attacker.attackActive() || attacker.hasHit) return null;
  const move = attacker.currentMove();
  if (!move) return null;
  // The defender must be in front of the attacker, inside the move's reach.
  const gap = Math.abs(defender.x - attacker.x);
  const inFront = Math.sign(defender.x - attacker.x) === attacker.facing || gap < 10;
  const reach = move.range + defender.width / 2;
  if (!inFront || gap > reach) return null;

  attacker.hasHit = true;
  if (defender.blocking && defender.onGround) {
    defender.takeDamage(move.chip);
    defender.gainMeter(6);
    attacker.gainMeter(move.meter * 0.5);
    defender.x += attacker.facing * move.push * 0.4;
    return { kind: 'block', damage: move.chip, move };
  }
  defender.takeDamage(move.damage);
  defender.gainMeter(10);
  attacker.gainMeter(move.meter);
  defender.flashT = 6;
  defender.x += attacker.facing * move.push;
  if (defender.health <= 0) {
    defender.knockOut();
  } else {
    defender.state = 'hit';
    defender.stateT = 0;
    defender.vx = attacker.facing * move.push * 0.35;
    defender.attackId = null;
  }
  return { kind: 'hit', damage: move.damage, move };
}

/** Resolve a flying gale bolt against its target. Same rules as a strike,
 * with the projectile's own range instead of a swing's. */
export function resolveProjectile(bolt, defender) {
  if (bolt.dead) return null;
  const gap = Math.abs(defender.x - bolt.x);
  if (gap > defender.width / 2 + 14) return null;
  if (Math.abs(defender.y - bolt.y) > 90) return null;
  bolt.dead = true;
  if (defender.blocking && defender.onGround) {
    defender.takeDamage(3);
    defender.gainMeter(6);
    return { kind: 'block', damage: 3, move: null };
  }
  defender.takeDamage(14);
  defender.gainMeter(10);
  defender.flashT = 6;
  if (defender.health <= 0) {
    defender.knockOut();
  } else {
    defender.state = 'hit';
    defender.stateT = 0;
    defender.vx = bolt.facing * 5;
    defender.attackId = null;
  }
  return { kind: 'hit', damage: 14, move: null };
}
