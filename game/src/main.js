// Cinder Clash: the game loop and the match flow. Two fighters share one
// keyboard on a rooftop at dusk; a match is best of three rounds, each
// sixty seconds, and a round ends when one fighter's health hits zero or
// the timer runs out. Fixed 60 Hz steps, so the fight plays the same on any
// machine; staged screenshots freeze the same state the live game uses.

import { GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, SPAWN_GAP } from './config.js';
import { Fighter } from './fighter.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { Projectile, resolveAttack, resolveProjectile } from './combat.js';
import { Sound } from './audio.js';
import { stageShot } from './shots.js';
import { drawAnnouncement, drawEffects, drawFighter, drawHud, drawMatchEnd, drawStage, drawTitle } from './render.js';
import { makeRng } from './random.js';

const STEP_MS = 1000 / 60;
const INTRO_FRAMES = 110;
const ROUND_END_FRAMES = 170;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7);
const rng = makeRng(seed);

const input = new Input();
input.attach(window);
input.attachMouse(canvas);
const sound = new Sound();
input.onFirstGesture = () => sound.init();

/** The whole match, in one object the render and shot modules read. */
const game = {
  screen: 'title',
  p1: new Fighter('fenn', 640 - SPAWN_GAP / 2, 1),
  p2: new Fighter('mira', 640 + SPAWN_GAP / 2, -1),
  projectiles: [],
  effects: [],
  timer: ROUND_TIME * 60,
  round: 1,
  roundT: 0,
  hitstop: 0,
  shake: 0,
  time: 0,
  announce: null,
  matchWinner: null,
  roundWinner: null,
  hoverFight: false,
  hoverRematch: false,
  boltSpawned: false,
};

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startMatch() {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  game.matchWinner = null;
  startRound();
}

function startRound() {
  game.p1.reset(640 - SPAWN_GAP / 2, 1);
  game.p2.reset(640 + SPAWN_GAP / 2, -1);
  game.projectiles = [];
  game.effects = [];
  game.timer = ROUND_TIME * 60;
  game.roundT = 0;
  game.hitstop = 0;
  game.shake = 0;
  game.announce = { text: `ROUND ${game.round}`, sub: '', t: 0, big: false };
  game.screen = 'intro';
  setStatus(`Round ${game.round}. Fight!`);
}

function endRound(winner, reason) {
  game.screen = 'roundEnd';
  game.roundT = 0;
  game.roundWinner = winner;
  if (winner) {
    winner.roundsWon++;
    winner.celebrate();
    game.announce = {
      text: reason === 'timeout' ? 'TIME UP!' : 'K.O.!',
      sub: `${winner.def.name} WINS THE ROUND`,
      t: 0,
      big: true,
    };
    sound.ko();
  } else {
    game.announce = { text: 'DRAW', sub: 'THE ROUND IS REPLAYED', t: 0, big: true };
  }
  setStatus(game.announce.sub);
}

function endMatch() {
  game.screen = 'matchEnd';
  game.matchWinner = game.p1.roundsWon >= ROUNDS_TO_WIN ? game.p1 : game.p2;
  setStatus(`${game.matchWinner.def.name} wins the match.`);
}

function addSpark(x, y, color) {
  game.effects.push({ kind: 'spark', x, y, life: 12, max: 12, seed: rng(), color });
}

function addDust(x, y) {
  game.effects.push({ kind: 'dust', x, y, life: 20, max: 20, seed: rng() });
}

/** One attack input, with priority: special beats heavy beats kick beats jab. */
function readAttacks(fighter, keys) {
  if (input.hit(keys.special)) return fighter.startAttack('special') ? 'special' : null;
  if (input.hit(keys.heavy)) return fighter.startAttack('heavy') ? 'heavy' : null;
  if (input.hit(keys.kick)) return fighter.startAttack('kick') ? 'kick' : null;
  if (input.hit(keys.jab)) return fighter.startAttack('jab') ? 'jab' : null;
  return null;
}

function stepFight() {
  const { p1, p2 } = game;
  const wasAir1 = !p1.onGround;
  const wasAir2 = !p2.onGround;

  // Attacks and jumps are edge-triggered; movement and blocking are held.
  if (game.screen === 'fight') {
    const a1 = readAttacks(p1, P1_KEYS);
    const a2 = readAttacks(p2, P2_KEYS);
    if (a1) sound.whiff();
    if (a2) sound.whiff();
    if (input.hit(P1_KEYS.jump) && p1.jump()) sound.jump();
    if (input.hit(P2_KEYS.jump) && p2.jump()) sound.jump();
  }

  // Hitstop freezes both fighters for a few frames so a blow lands.
  if (game.hitstop > 0) {
    game.hitstop--;
    return;
  }

  p1.step(input.axis(P1_KEYS), input.blocking(P1_KEYS), p2.x);
  p2.step(input.axis(P2_KEYS), input.blocking(P2_KEYS), p1.x);

  // Landing dust when a fighter who was airborne touches down.
  for (const [f, wasAir] of [[p1, wasAir1], [p2, wasAir2]]) {
    if (wasAir && f.onGround) addDust(f.x, GROUND_Y);
  }

  // Mira's special throws a gale bolt the moment its active frames begin.
  for (const f of [p1, p2]) {
    if (f.attackId === 'special' && f.def.special === 'mira' && f.attackT === 12 && !game.boltSpawned) {
      game.boltSpawned = true;
      game.projectiles.push(new Projectile(f, f.x + f.facing * 60, GROUND_Y - 92, f.facing));
      sound.special();
    }
    if (f.attackId !== 'special') game.boltSpawned = false;
  }
  if (p1.attackId === 'special' && p1.def.special === 'fenn' && p1.attackT === 10) sound.special();

  // Strikes.
  for (const [attacker, defender] of [[p1, p2], [p2, p1]]) {
    const event = resolveAttack(attacker, defender);
    if (event) {
      const move = event.move;
      const midX = (attacker.x + defender.x) / 2;
      const midY = GROUND_Y - 96;
      if (event.kind === 'hit') {
        game.hitstop = move.hitstop;
        game.shake = move.damage >= 13 ? 9 : 5;
        addSpark(midX, midY, attacker.def.accent);
        sound.punch(move.damage >= 13);
      } else {
        game.hitstop = 2;
        game.shake = 2;
        addSpark(midX, midY, '#9be8d8');
        sound.block();
      }
    }
  }

  // The gale bolt flies and can be blocked or hit.
  for (const bolt of game.projectiles) {
    bolt.step();
    const target = bolt.owner === p1 ? p2 : p1;
    const event = resolveProjectile(bolt, target);
    if (event) {
      if (event.kind === 'hit') {
        game.hitstop = 6;
        game.shake = 6;
        sound.punch(true);
      } else {
        sound.block();
      }
      addSpark(bolt.x, bolt.y, '#39c5d6');
    }
  }
  game.projectiles = game.projectiles.filter((b) => !b.dead);

  // The timer only runs while both fighters are up.
  if (game.screen === 'fight') {
    game.timer--;
    if (game.timer <= 0) {
      game.timer = 0;
      if (p1.health === p2.health) endRound(null, 'timeout');
      else endRound(p1.health > p2.health ? p1 : p2, 'timeout');
      return;
    }
  }

  // A knock-out ends the round at once.
  if (game.screen === 'fight' && (!p1.alive || !p2.alive)) {
    endRound(p1.alive ? p1 : p2, 'ko');
  }
}

function step() {
  game.time++;
  if (game.shake > 0) game.shake *= 0.86;

  for (const e of game.effects) e.life--;
  game.effects = game.effects.filter((e) => e.life > 0);

  if (game.announce) game.announce.t++;

  if (game.screen === 'title') {
    game.hoverFight = input.mouseX >= 520 && input.mouseX <= 760 && input.mouseY >= 452 && input.mouseY <= 516;
    if (input.hit('Enter') || input.clicked && game.hoverFight) {
      sound.click();
      startMatch();
    }
    if (input.hit('KeyM')) sound.toggleMute();
  } else if (game.screen === 'intro') {
    game.roundT++;
    if (game.roundT === 62) {
      game.announce = { text: 'FIGHT!', sub: '', t: 0, big: true };
      sound.bell();
      setStatus('Fight!');
    }
    if (game.roundT >= INTRO_FRAMES) {
      game.screen = 'fight';
      game.roundT = 0;
      game.announce = null;
    }
  } else if (game.screen === 'fight' || game.screen === 'roundEnd') {
    if (game.screen === 'fight') stepFight();
    if (game.screen === 'roundEnd') {
      game.roundT++;
      if (game.roundT >= ROUND_END_FRAMES) {
        if (game.p1.roundsWon >= ROUNDS_TO_WIN || game.p2.roundsWon >= ROUNDS_TO_WIN) {
          endMatch();
        } else {
          game.round++;
          startRound();
        }
      }
    }
  } else if (game.screen === 'matchEnd') {
    game.hoverRematch = input.mouseX >= 520 && input.mouseX <= 760 && input.mouseY >= 430 && input.mouseY <= 494;
    if (input.hit('Enter') || input.hit('KeyR') || (input.clicked && game.hoverRematch)) {
      sound.click();
      startMatch();
    }
  }

  if (input.hit('KeyM')) sound.toggleMute();
  input.endStep();
}

function render() {
  ctx.clearRect(0, 0, 1280, 720);
  ctx.save();
  if (game.shake > 0.5) {
    ctx.translate((rng() - 0.5) * game.shake, (rng() - 0.5) * game.shake);
  }
  drawStage(ctx, game.time);
  drawFighter(ctx, game.p2);
  drawFighter(ctx, game.p1);
  drawEffects(ctx, game.effects);

  if (game.screen === 'title') {
    drawTitle(ctx, game);
  } else {
    drawHud(ctx, game);
    if (game.announce && game.announce.t < 90) {
      drawAnnouncement(ctx, game.announce.text, game.announce.sub, game.announce.big);
    }
    if (game.screen === 'matchEnd') drawMatchEnd(ctx, game);
  }
  ctx.restore();
}

// Debug handle for play-testing: the live match state, read-only from the
// outside. The game itself never reads it.
window.__cinder = game;

// Staged screenshots: pose the scene, paint it twice, freeze. The live
// game never runs in this mode, so the frame is exactly the staged state.
let paints = 0;
if (shotName) {
  stageShot(game, shotName);
  const paintShot = () => {
    render();
    paints++;
    if (paints >= 2) window.__shotReady = true;
    else requestAnimationFrame(paintShot);
  };
  requestAnimationFrame(paintShot);
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP_MS) {
      step();
      acc -= STEP_MS;
    }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
