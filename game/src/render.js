import { W, H, FIELD, GOAL_W, GOAL_DEPTH, GOAL_TOP, GOAL_BOT, COLORS } from './constants.js';

export function drawPitch(ctx) {
  // grass base
  ctx.fillStyle = COLORS.pitchDark;
  ctx.fillRect(0, 0, W, H);

  // mow stripes
  const stripeW = 80;
  for (let x = 0; x < W; x += stripeW) {
    if (((x / stripeW) | 0) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(x, 0, stripeW, H);
    }
  }
  // subtle horizontal grain
  ctx.fillStyle = 'rgba(0,0,0,0.025)';
  for (let y = 0; y < H; y += 8) {
    ctx.fillRect(0, y, W, 1);
  }
  // faint speckles for texture (deterministic)
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 220; i++) {
    const sx = (i * 97 + 13) % W;
    const sy = (i * 53 + 7) % H;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // field border
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);

  // center line
  ctx.beginPath();
  ctx.moveTo(W / 2, FIELD.y);
  ctx.lineTo(W / 2, FIELD.y + FIELD.h);
  ctx.stroke();

  // center circle
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.line;
  ctx.fill();

  // penalty boxes
  const boxW = 130;
  const boxH = 300;
  const boxY = H / 2 - boxH / 2;
  ctx.strokeRect(FIELD.x, boxY, boxW, boxH);
  ctx.strokeRect(FIELD.x + FIELD.w - boxW, boxY, boxW, boxH);

  // goal areas (6-yard)
  const smallW = 50;
  const smallH = 160;
  const smallY = H / 2 - smallH / 2;
  ctx.strokeRect(FIELD.x, smallY, smallW, smallH);
  ctx.strokeRect(FIELD.x + FIELD.w - smallW, smallY, smallW, smallH);

  // penalty spots
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(FIELD.x + 90, H / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(FIELD.x + FIELD.w - 90, H / 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // penalty arcs
  ctx.strokeStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(FIELD.x + 90, H / 2, 60, -0.84, 0.84);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD.x + FIELD.w - 90, H / 2, 60, Math.PI - 0.84, Math.PI + 0.84);
  ctx.stroke();

  // corner arcs
  const corners = [
    [FIELD.x, FIELD.y, 0],
    [FIELD.x + FIELD.w, FIELD.y, Math.PI / 2],
    [FIELD.x, FIELD.y + FIELD.h, -Math.PI / 2],
    [FIELD.x + FIELD.w, FIELD.y + FIELD.h, Math.PI],
  ];
  for (const [cx, cy, start] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  // nets
  const drawNet = (x, dir) => {
    const nx = dir === -1 ? x : x - GOAL_DEPTH;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(nx, GOAL_TOP, GOAL_DEPTH, GOAL_W);
    ctx.strokeStyle = COLORS.net;
    ctx.lineWidth = 1;
    // vertical net lines
    for (let i = 0; i <= 4; i++) {
      const xx = nx + (i / 4) * GOAL_DEPTH;
      ctx.beginPath();
      ctx.moveTo(xx, GOAL_TOP);
      ctx.lineTo(xx, GOAL_BOT);
      ctx.stroke();
    }
    // horizontal net lines
    for (let i = 0; i <= 8; i++) {
      const yy = GOAL_TOP + (i / 8) * GOAL_W;
      ctx.beginPath();
      ctx.moveTo(nx, yy);
      ctx.lineTo(nx + GOAL_DEPTH, yy);
      ctx.stroke();
    }
  };

  drawNet(FIELD.x, -1);
  drawNet(FIELD.x + FIELD.w, 1);

  // posts/frame
  ctx.strokeStyle = '#f5f5f0';
  ctx.lineWidth = 4;
  // left goal
  ctx.strokeRect(FIELD.x - GOAL_DEPTH, GOAL_TOP, GOAL_DEPTH, GOAL_W);
  // right goal
  ctx.strokeRect(FIELD.x + FIELD.w, GOAL_TOP, GOAL_DEPTH, GOAL_W);

  // post highlights
  ctx.fillStyle = '#ffffff';
  const posts = [
    [FIELD.x, GOAL_TOP], [FIELD.x, GOAL_BOT],
    [FIELD.x + FIELD.w, GOAL_TOP], [FIELD.x + FIELD.w, GOAL_BOT]
  ];
  for (const [px, py] of posts) {
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBall(ctx, ball) {
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 4, ball.r + 2, ball.r - 1, 0, 0, Math.PI * 2);
  ctx.fill();

  // ball
  const g = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#d8d2c0');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a7568';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // simple pentagon pattern
  ctx.fillStyle = '#55524a';
  const r = ball.r * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
    const px = ball.x + Math.cos(a) * r;
    const py = ball.y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawPlayer(ctx, p, isActive) {
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + p.r + 2, p.r - 1, p.r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // active ring for user
  if (isActive) {
    ctx.strokeStyle = '#ffe76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
    ctx.stroke();
    // direction indicator
    const ax = p.x + p.faceX * (p.r + 10);
    const ay = p.y + p.faceY * (p.r + 10);
    ctx.fillStyle = '#ffe76a';
    ctx.beginPath();
    ctx.arc(ax, ay, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // body (kit)
  const g = ctx.createRadialGradient(p.x - 4, p.y - 4, 2, p.x, p.y, p.r);
  g.addColorStop(0, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();

  // kit markings for clear team distinction
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2);
  ctx.clip();
  if (p.team === 'home') {
    // blue kit with white vertical stripe
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(p.x - 4, p.y - p.r, 8, p.r * 2);
  } else {
    // orange kit with dark hoops
    ctx.strokeStyle = 'rgba(60,20,5,0.28)';
    ctx.lineWidth = 4;
    for (let yy = -p.r; yy < p.r; yy += 8) {
      ctx.beginPath();
      ctx.moveTo(p.x - p.r, p.y + yy);
      ctx.lineTo(p.x + p.r, p.y + yy);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.stroke();

  // number
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1);

  // small label for user
  if (isActive) {
    ctx.fillStyle = '#fff7c2';
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.fillText('YOU', p.x, p.y - p.r - 10);
  }
}

export function drawMessage(ctx, text, sub) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, H / 2 - 50, W, 100);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 42px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, H / 2 - 8);
  if (sub) {
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#f0e8c8';
    ctx.fillText(sub, W / 2, H / 2 + 28);
  }
}
