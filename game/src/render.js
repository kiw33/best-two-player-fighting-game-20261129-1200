// Everything the player sees: the dusk rooftop, two fighters drawn as
// vector figures whose limbs follow their state, the health bars and timer,
// the hit sparks, and the title and winner screens. All art is drawn in
// code — no images, no fonts loaded from anywhere.

import { GROUND_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The dusk sky, the low sun, the far rooftops and the near roof the fight
 * stands on, with its lantern posts and paper-lantern string. */
export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun with a soft halo.
  const halo = ctx.createRadialGradient(STAGE.sunX, STAGE.sunY, 10, STAGE.sunX, STAGE.sunY, 170);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  halo.addColorStop(0.4, 'rgba(255, 150, 80, 0.35)');
  halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(STAGE.sunX - 180, STAGE.sunY - 180, 360, 360);
  circle(ctx, STAGE.sunX, STAGE.sunY, STAGE.sunR, '#ffd682');

  // Far rooftops and windows, darker than the sky so the fighters read.
  ctx.fillStyle = '#241a38';
  const roofs = [
    [0, 470, 190, 150], [170, 500, 150, 120], [300, 452, 210, 168],
    [760, 480, 180, 140], [920, 458, 200, 162], [1100, 498, 180, 122],
  ];
  for (const [x, y, w, h] of roofs) ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255, 205, 110, 0.75)';
  for (const [x, y, w] of roofs) {
    for (let wy = y + 22; wy < y + 70; wy += 26) {
      for (let wx = x + 18; wx < x + w - 18; wx += 34) {
        if ((wx * 7 + wy * 13) % 5 < 3) ctx.fillRect(wx, wy, 10, 14);
      }
    }
  }

  // Drifting cloud bands.
  ctx.fillStyle = 'rgba(255, 190, 150, 0.16)';
  for (let i = 0; i < 4; i++) {
    const cx = ((t * 0.12 + i * 340) % 1500) - 120;
    const cy = 120 + i * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The roof itself: face, edge highlight, tile seams.
  ctx.fillStyle = STAGE.roofFace;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = STAGE.roofEdge;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 8);
  ctx.fillStyle = STAGE.tile;
  for (let x = 20; x < VIEW_W; x += 64) ctx.fillRect(x, GROUND_Y + 26, 2, VIEW_H - GROUND_Y - 26);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, GROUND_Y + 62, VIEW_W, 2);

  // Lantern posts with glowing paper lanterns, and a string between them.
  ctx.strokeStyle = '#1c1220';
  ctx.lineWidth = 5;
  for (const x of STAGE.lanternX) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, GROUND_Y - 150);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, GROUND_Y - 168, 4, x, GROUND_Y - 168, 46);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 48, GROUND_Y - 216, 96, 96);
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 168, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd682';
    ctx.fillRect(x - 17, GROUND_Y - 172, 34, 4);
    ctx.fillRect(x - 17, GROUND_Y - 166, 34, 3);
  }
  ctx.strokeStyle = 'rgba(30, 18, 32, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(STAGE.lanternX[0], GROUND_Y - 150);
  ctx.quadraticCurveTo(640, GROUND_Y - 96, STAGE.lanternX[3], GROUND_Y - 150);
  ctx.stroke();
  for (let i = 1; i <= 7; i++) {
    const tt = i / 8;
    const x = STAGE.lanternX[0] + (STAGE.lanternX[3] - STAGE.lanternX[0]) * tt;
    const y = GROUND_Y - 150 + Math.sin(tt * Math.PI) * 54 + 16;
    circle(ctx, x, y, 7, i % 2 ? '#ffc53d' : '#ff5a3c');
  }
}

/**
 * One fighter, drawn from the feet up. Limbs follow the state: the jab
 * punches the front arm out, the kick throws the front leg forward, the
 * heavy swings both arms overhead, the block crosses the arms, a hit leans
 * the whole body back, and the knock-out lies flat on the roof.
 */
export function drawFighter(ctx, f) {
  const def = f.def;
  const h = def.height;
  const flash = f.flashT > 0;
  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.state === 'down' || f.state === 'ko') {
    // Lying flat on the roof, head away from the opponent: the body is a
    // horizontal bar, the head a circle at the far end, one arm flung out.
    const headDir = -f.facing;
    ctx.translate(0, -16);
    limb(ctx, -h * 0.3, 2, h * 0.28, 2, 14, def.dark);
    ctx.fillStyle = flash ? '#ffffff' : def.body;
    rr(ctx, -h * 0.26, -20, h * 0.52, 40, 14);
    ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-h * 0.05, -20, 8, 40);
    circle(ctx, headDir * h * 0.36, -8, 15, flash ? '#ffffff' : def.skin);
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(headDir * h * 0.36, -12, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    limb(ctx, -h * 0.1, -6, -h * 0.1 + headDir * 34, -30, 10, def.skin);
    ctx.restore();
    return;
  }

  ctx.scale(f.facing * 1.22, 1.22);
  const bob = f.state === 'idle' ? Math.sin(f.stateT * 0.06) * 2 : 0;
  const winBounce = f.state === 'win' ? -Math.abs(Math.sin(f.stateT * 0.12)) * 10 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'walk' ? 0.06 : 0;
  ctx.translate(0, bob + winBounce);
  ctx.rotate(lean);

  const hipY = -h * 0.52;
  const shoulderY = -h * 0.82;
  const headY = -h * 0.94;
  const move = f.currentMove();
  const prog = f.attackProgress();
  const extending = move && f.state === 'attack' && prog > 0.15 && prog < 0.8;

  // Back leg, then front leg. The kick extends the front leg; the jump
  // tucks both.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const airTuck = f.state === 'jump' ? 16 : 0;
  limb(ctx, 0, hipY, -12 - walkSwing, -2 - airTuck, 13, def.dark);
  if (f.attackId === 'kick' && extending) {
    limb(ctx, 0, hipY, 62, -h * 0.42, 14, def.dark);
    circle(ctx, 62, -h * 0.42, 9, def.trim);
  } else {
    limb(ctx, 0, hipY, 14 + walkSwing, -2 - airTuck, 13, def.dark);
  }

  // Torso: a gi top with a belt, distinct per fighter.
  ctx.fillStyle = flash ? '#ffffff' : def.body;
  rr(ctx, -17, shoulderY - 6, 36, hipY - shoulderY + 12, 12);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-17, hipY - 4, 36, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(2, shoulderY - 6, 17, hipY - shoulderY + 12);

  // Back arm, then the head, then the front arm over the top.
  const guardY = f.state === 'block' ? shoulderY + 16 : shoulderY + 26;
  if (f.attackId === 'heavy' && extending) {
    limb(ctx, -4, shoulderY + 4, 26, shoulderY - 42, 11, def.skin);
  } else {
    limb(ctx, -4, shoulderY + 4, -18, guardY + 8, 11, def.skin);
  }

  // Head with hair and a headband; Mira's hair is long, Fenn's is a topknot.
  circle(ctx, 6, headY, 15, flash ? '#ffffff' : def.skin);
  ctx.fillStyle = def.hair;
  if (f.id === 'mira') {
    ctx.beginPath();
    ctx.arc(4, headY - 3, 15, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(-12, headY - 2, 9, 34);
  } else {
    ctx.beginPath();
    ctx.arc(4, headY - 4, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    circle(ctx, 4, headY - 16, 6, def.hair);
  }
  ctx.fillStyle = def.trim;
  ctx.fillRect(-9, headY - 12, 30, 5);
  // Eyes look toward the opponent.
  ctx.fillStyle = '#1c1220';
  ctx.fillRect(12, headY - 4, 3, 4);

  // Front arm: jab punches out, heavy swings overhead, block crosses the
  // chest, the winner raises a fist.
  if (f.state === 'win') {
    limb(ctx, 6, shoulderY + 4, 30, shoulderY - 46, 11, def.skin);
    circle(ctx, 30, shoulderY - 46, 8, def.skin);
  } else if (f.attackId === 'jab' && extending) {
    const reach = 20 + 44 * Math.sin(prog * Math.PI);
    limb(ctx, 6, shoulderY + 4, 6 + reach, shoulderY + 12, 11, def.skin);
    circle(ctx, 6 + reach, shoulderY + 12, 8, def.skin);
  } else if (f.attackId === 'heavy' && extending) {
    limb(ctx, 6, shoulderY + 4, 34, shoulderY - 40, 11, def.skin);
  } else if (f.state === 'block') {
    limb(ctx, 6, shoulderY + 4, 30, shoulderY + 18, 11, def.skin);
    limb(ctx, 6, shoulderY + 4, 28, shoulderY + 30, 11, def.skin);
  } else if (f.attackId === 'special' && f.def.special === 'mira' && extending) {
    limb(ctx, 6, shoulderY + 4, 52, shoulderY + 2, 11, def.skin);
    circle(ctx, 52, shoulderY + 2, 9, def.accent);
  } else {
    limb(ctx, 6, shoulderY + 4, 26, shoulderY + 26, 11, def.skin);
  }

  // Fenn's ember scarf flutters behind him.
  if (f.id === 'fenn') {
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, shoulderY + 2);
    const wave = Math.sin(f.stateT * 0.15) * 6;
    ctx.quadraticCurveTo(-34, shoulderY + 8 + wave, -46, shoulderY - 6 + wave);
    ctx.stroke();
  }

  // A white flash on the frame a hit lands.
  if (flash) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -20, -h - 6, 44, h + 8, 12);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Hit sparks, landing dust and the gale bolt, drawn over the fighters. */
export function drawEffects(ctx, effects) {
  for (const e of effects) {
    if (e.kind === 'spark') {
      const a = Math.max(0, e.life / e.max);
      ctx.globalAlpha = a;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + e.seed;
        const len = 8 + (1 - a) * 22;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(ang) * len, e.y + Math.sin(ang) * len);
        ctx.stroke();
      }
      circle(ctx, e.x, e.y, 5 + (1 - a) * 4, '#fff2c0');
      ctx.globalAlpha = 1;
    } else if (e.kind === 'dust') {
      const a = Math.max(0, e.life / e.max);
      ctx.globalAlpha = a * 0.5;
      circle(ctx, e.x, e.y, 4 + (1 - a) * 10, '#cbb49a');
      ctx.globalAlpha = 1;
    } else if (e.kind === 'bolt') {
      const glow = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 26);
      glow.addColorStop(0, 'rgba(155, 232, 216, 0.95)');
      glow.addColorStop(1, 'rgba(57, 197, 214, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(e.x - 28, e.y - 28, 56, 56);
      circle(ctx, e.x, e.y, 10, '#e8fffa');
      circle(ctx, e.x, e.y, 5, '#39c5d6');
    }
  }
}

/** Health bars, names, round pips, the timer and the meter bars. */
export function drawHud(ctx, game) {
  const { p1, p2, timer, round } = game;
  const barY = 26;
  const barW = 470;
  const barH = 26;

  const bar = (x, hp, alignRight) => {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 8, 20, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x, barY);
    ctx.lineTo(x + barW, barY);
    ctx.lineTo(x + barW - 14, barY + barH);
    ctx.lineTo(x + 14, barY + barH);
    ctx.closePath();
    ctx.fill();
    const w = (barW - 28) * (hp / 100);
    if (w <= 0) {
      ctx.restore();
      return;
    }
    const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
    grad.addColorStop(0, hp > 30 ? '#ffd23d' : '#ff5a3c');
    grad.addColorStop(1, hp > 30 ? '#ff7a1a' : '#c81e1e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (alignRight) {
      ctx.moveTo(x + barW - 14, barY + 3);
      ctx.lineTo(x + 14 + (barW - 28 - w), barY + 3);
      ctx.lineTo(x + 14 + (barW - 28 - w) + 10, barY + barH - 3);
      ctx.lineTo(x + barW - 14 - 10, barY + barH - 3);
    } else {
      ctx.moveTo(x + 14, barY + 3);
      ctx.lineTo(x + 14 + w, barY + 3);
      ctx.lineTo(x + 14 + w - 10, barY + barH - 3);
      ctx.lineTo(x + 14 + 10, barY + barH - 3);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  bar(56, p1.health, false);
  bar(1280 - 56 - barW, p2.health, true);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff2d8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(p1.def.name, 60, barY + barH + 34);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText(p1.def.title, 60, barY + barH + 56);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff2d8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(p2.def.name, 1220, barY + barH + 34);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText(p2.def.title, 1220, barY + barH + 56);

  // Round pips under each name.
  const pip = (x, won, color) => {
    ctx.fillStyle = won ? color : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, barY + barH + 76, 7, 0, Math.PI * 2);
    ctx.fill();
  };
  pip(66, p1.roundsWon >= 1, p1.def.accent);
  pip(90, p1.roundsWon >= 2, p1.def.accent);
  pip(1214, p2.roundsWon >= 1, p2.def.accent);
  pip(1190, p2.roundsWon >= 2, p2.def.accent);

  // The timer: a ring in the middle with the seconds inside.
  ctx.fillStyle = 'rgba(12, 8, 20, 0.85)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff2d8';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer / 60))), 640, 63);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText(`ROUND ${round}`, 640, 106);

  // Meter bars at the bottom corners; they glow when a special is ready.
  const meter = (x, fighter, alignRight) => {
    const w = 260;
    const y = 690;
    ctx.fillStyle = 'rgba(12, 8, 20, 0.85)';
    rr(ctx, x, y, w, 14, 7);
    ctx.fill();
    const fill = (w - 4) * (fighter.meter / 100);
    ctx.fillStyle = fighter.meter >= 50 ? fighter.def.accent : '#8a7a5a';
    if (alignRight) rr(ctx, x + w - 2 - fill, y + 2, fill, 10, 5);
    else rr(ctx, x + 2, y + 2, fill, 10, 5);
    ctx.fill();
    if (fighter.meter >= 50) {
      ctx.fillStyle = '#fff2d8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = alignRight ? 'right' : 'left';
      ctx.fillText('SPECIAL READY', alignRight ? x + w : x, y - 6);
    }
  };
  meter(56, p1, false);
  meter(1280 - 56 - 260, p2, true);
}

/** Big centred announcements: ROUND 1, FIGHT!, K.O.!, the winner. */
export function drawAnnouncement(ctx, text, sub, big) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff2d8';
  ctx.font = `900 ${big ? 110 : 84}px system-ui, sans-serif`;
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23d';
    ctx.fillText(sub, 640, 378);
  }
  ctx.restore();
}

/** The title screen: the name, both fighters posed, the FIGHT button and
 * the controls. The mouse can click FIGHT; Enter works too. */
export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('TWO PLAYERS · ONE KEYBOARD · BEST OF THREE', 640, 128);
  ctx.fillStyle = '#fff2d8';
  ctx.font = '900 120px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 60, 0.55)';
  ctx.shadowBlur = 34;
  ctx.fillText('CINDER', 640, 250);
  ctx.fillText('CLASH', 640, 368);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8c9a0';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A rooftop duel at dusk. Out-range your rival, read their next move, take the round.', 640, 412);

  const hover = game.hoverFight;
  ctx.fillStyle = hover ? '#ff7a1a' : '#e8632c';
  rr(ctx, 520, 452, 240, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  rr(ctx, 520, 452, 240, 64, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff2d8';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('FIGHT', 640, 497);

  ctx.fillStyle = 'rgba(255, 242, 216, 0.85)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('FENN — A/D move · W jump · S block · F jab · G kick · H heavy · T special', 640, 566);
  ctx.fillText('MIRA — ←/→ move · ↑ jump · ↓ block · J jab · K kick · L heavy · U special', 640, 592);
  ctx.fillStyle = 'rgba(255, 242, 216, 0.6)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Enter or click FIGHT to start · M mute · R rematch after a match', 640, 626);
}

/** The match-end screen over the frozen fight: who won, and rematch. */
export function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = game.matchWinner;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('MATCH OVER', 640, 220);
  ctx.fillStyle = '#fff2d8';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText(`${winner.def.name} WINS`, 640, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8c9a0';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} takes the match ${winner.roundsWon}–${winner === game.p1 ? game.p2.roundsWon : game.p1.roundsWon}.`, 640, 380);

  const hover = game.hoverRematch;
  ctx.fillStyle = hover ? '#ff7a1a' : '#e8632c';
  rr(ctx, 520, 430, 240, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  rr(ctx, 520, 430, 240, 64, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff2d8';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('REMATCH', 640, 474);
  ctx.fillStyle = 'rgba(255, 242, 216, 0.7)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press Enter or click REMATCH', 640, 540);
}
