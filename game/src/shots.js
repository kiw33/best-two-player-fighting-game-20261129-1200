// The staged screenshots: each one poses the real fighters with the real
// combat state — a kick mid-swing, a block against a gale bolt, a K.O. —
// and freezes it, so the frame is exactly what the game looks like in play.
// Nothing here invents a scene the game cannot reach; every pose, health
// bar and spark comes from the same state the live game uses.

import { GROUND_Y, SPAWN_GAP } from './config.js';
import { Projectile } from './combat.js';

function poseAttack(fighter, moveId, attackT) {
  fighter.state = 'attack';
  fighter.stateT = 0;
  fighter.attackId = moveId;
  fighter.attackT = attackT;
}

function spark(game, x, y, color) {
  game.effects.push({ kind: 'spark', x, y, life: 10, max: 10, seed: 0.7, color });
}

/**
 * Stage one shot by name into the game, then let the caller freeze it.
 * The game is left in a fixed state: no timer runs, no fighter moves.
 */
export function stageShot(game, name) {
  const { p1, p2 } = game;
  game.projectiles = [];
  game.effects = [];
  game.shake = 0;
  game.announce = null;

  if (name === 'start') {
    // The title over the rooftop: both fighters posed wide apart, flanking
    // the FIGHT button, health full.
    game.screen = 'title';
    game.round = 1;
    game.timer = 60 * 60;
    p1.reset(380, 1);
    p2.reset(900, -1);
    p1.stateT = 24;
    p2.stateT = 40;
  }

  if (name === 'fight') {
    // Mid-round, first round: Fenn's kick is connecting with Mira — the
    // spark is up, Mira is reeling, both health bars already dented.
    game.screen = 'fight';
    game.round = 1;
    game.timer = 41 * 60;
    p1.reset(560, 1);
    p2.reset(668, -1);
    p1.health = 72;
    p2.health = 55;
    p1.meter = 30;
    p2.meter = 55;
    poseAttack(p1, 'kick', 9);
    p2.state = 'hit';
    p2.stateT = 3;
    p2.flashT = 6;
    p2.vx = 0;
    spark(game, 632, GROUND_Y - 96, '#ff7a1a');
    spark(game, 620, GROUND_Y - 70, '#ffd23d');
  }

  if (name === 'special') {
    // Round two: Mira has spent her meter on a gale bolt and Fenn is
    // blocking it — the block spark, the bolt mid-flight, both meters low.
    game.screen = 'fight';
    game.round = 2;
    game.timer = 33 * 60;
    p1.reset(520, 1);
    p2.reset(760, -1);
    p1.health = 58;
    p2.health = 64;
    p1.meter = 45;
    p2.meter = 20;
    p1.state = 'block';
    p1.blocking = true;
    p1.stateT = 6;
    poseAttack(p2, 'special', 13);
    const bolt = new Projectile(p2, 700, GROUND_Y - 92, -1);
    game.projectiles.push(bolt);
    game.effects.push({ kind: 'bolt', x: 700, y: GROUND_Y - 92, life: 99, max: 99, seed: 0 });
    spark(game, 556, GROUND_Y - 96, '#9be8d8');
  }

  if (name === 'ko') {
    // The round is over: Mira is down, Fenn is celebrating, the K.O.
    // banner is up and the first round pip is Fenn's.
    game.screen = 'roundEnd';
    game.round = 1;
    game.timer = 12 * 60;
    p1.reset(560, 1);
    p2.reset(720, -1);
    p1.health = 64;
    p2.health = 0;
    p1.meter = 80;
    p2.meter = 35;
    p1.roundsWon = 1;
    p1.state = 'win';
    p1.stateT = 20;
    p2.state = 'down';
    p2.stateT = 30;
    game.announce = { text: 'K.O.!', sub: 'FENN WINS THE ROUND', t: 0, big: true };
    spark(game, 700, GROUND_Y - 60, '#ffd23d');
  }
}

/** The shots the capture script takes, in file order (first is the cover). */
export const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start' },
  { name: '2-fight.jpg', query: '?shot=fight' },
  { name: '3-special.jpg', query: '?shot=special' },
  { name: '4-ko.jpg', query: '?shot=ko' },
];
