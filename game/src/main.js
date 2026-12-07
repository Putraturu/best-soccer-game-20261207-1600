import { W, H, FIELD, GOAL_TOP, GOAL_BOT, GOAL_DEPTH, MATCH_SECONDS, COLORS, PLAYER_R } from './constants.js';
import { Input } from './input.js';
import { Ball, Player, clamp, len } from './entities.js';
import { updateAI } from './ai.js';
import { drawPitch, drawGoals, drawBall, drawPlayer, drawMessage } from './render.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const scoreHomeEl = document.getElementById('scoreHome');
const scoreAwayEl = document.getElementById('scoreAway');
const clockEl = document.getElementById('clock');
const overlay = document.getElementById('overlay');
const finalHomeEl = document.getElementById('finalHome');
const finalAwayEl = document.getElementById('finalAway');
const finalMessageEl = document.getElementById('finalMessage');
const restartBtn = document.getElementById('restartBtn');
const goalBanner = document.getElementById('goalBanner');
const goalFlash = document.getElementById('goalFlash');

const input = new Input(canvas);

const game = {
  players: [],
  ball: new Ball(),
  scoreHome: 0,
  scoreAway: 0,
  time: 0, // seconds elapsed (in-game)
  running: true,
  kickoffTimer: 0,
  goalTimer: 0,
  goalText: '',
  lastScorer: null,
};

function makeTeams() {
  const players = [];
  const homeColor = COLORS.home;
  const homeDark = COLORS.homeDark;
  const awayColor = COLORS.away;
  const awayDark = COLORS.awayDark;

  // HOME team (attacks right)
  const homeDefs = [
    { role: 'keeper',   x: FIELD.x + 40,            y: H / 2,       speed: 150, kickPower: 560, number: 1, label: 'GK' },
    { role: 'defender', x: FIELD.x + 180,           y: H / 2 - 130, speed: 165, kickPower: 480, number: 2, label: 'DEF' },
    { role: 'defender', x: FIELD.x + 180,           y: H / 2 + 130, speed: 165, kickPower: 480, number: 3, label: 'DEF' },
    { role: 'mid',      x: FIELD.x + 340,           y: H / 2,       speed: 175, kickPower: 500, number: 6, label: 'MID' },
    { role: 'striker',  x: FIELD.x + 430,           y: H / 2 - 40,  speed: 185, kickPower: 560, number: 9, label: 'ST', isUser: true },
  ];
  for (const d of homeDefs) {
    players.push(new Player({
      team: 'home', ...d, color: homeColor, dark: homeDark,
    }));
  }

  // AWAY team (attacks left)
  const awayDefs = [
    { role: 'keeper',   x: FIELD.x + FIELD.w - 40,  y: H / 2,       speed: 150, kickPower: 560, number: 1, label: 'GK' },
    { role: 'defender', x: FIELD.x + FIELD.w - 180, y: H / 2 - 130, speed: 162, kickPower: 480, number: 2, label: 'DEF' },
    { role: 'defender', x: FIELD.x + FIELD.w - 180, y: H / 2 + 130, speed: 162, kickPower: 480, number: 3, label: 'DEF' },
    { role: 'mid',      x: FIELD.x + FIELD.w - 340, y: H / 2,       speed: 172, kickPower: 500, number: 8, label: 'MID' },
    { role: 'striker',  x: FIELD.x + FIELD.w - 430, y: H / 2 + 40,  speed: 180, kickPower: 550, number: 10, label: 'ST' },
  ];
  for (const d of awayDefs) {
    players.push(new Player({
      team: 'away', ...d, color: awayColor, dark: awayDark,
    }));
  }

  return players;
}

function resetPositions() {
  for (const p of game.players) p.reset();
  game.ball.reset(W / 2, H / 2);
  game.kickoffTimer = 1.0; // brief pause before play resumes
}

function fullReset() {
  game.players = makeTeams();
  game.scoreHome = 0;
  game.scoreAway = 0;
  game.time = 0;
  game.running = true;
  game.goalTimer = 0;
  game.goalText = '';
  game.lastScorer = null;
  overlay.classList.remove('show');
  goalBanner.classList.remove('show');
  goalFlash.classList.remove('show');
  resetPositions();
  syncHud();
}

function setScore(home, away) {
  game.scoreHome = home;
  game.scoreAway = away;
  syncHud();
}

function setTime(seconds) {
  game.time = Math.max(0, Math.min(MATCH_SECONDS, seconds));
  syncHud();
}

function forceEndMatch() {
  game.time = MATCH_SECONDS;
  syncHud();
  endMatch();
}

function syncHud() {
  scoreHomeEl.textContent = String(game.scoreHome);
  scoreAwayEl.textContent = String(game.scoreAway);
  clockEl.textContent = formatTime(game.time);
}

function formatTime(t) {
  const s = Math.floor(Math.max(0, t));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}

function showGoalBanner(text) {
  goalBanner.textContent = text;
  goalBanner.classList.add('show');
  goalFlash.classList.add('show');
  setTimeout(() => goalFlash.classList.remove('show'), 220);
  setTimeout(() => goalBanner.classList.remove('show'), 1200);
}

function scoreGoal(team, silent) {
  if (game.goalTimer > 0 || !game.running) return;
  if (team === 'home') {
    game.scoreHome += 1;
    game.goalText = 'HOME SCORES!';
    if (!silent) showGoalBanner('GOAL! HOME');
  } else {
    game.scoreAway += 1;
    game.goalText = 'AWAY SCORES!';
    if (!silent) showGoalBanner('GOAL! AWAY');
  }
  game.lastScorer = team;
  game.goalTimer = silent ? 0 : 1.4;
  syncHud();
}

function endMatch() {
  game.running = false;
  finalHomeEl.textContent = String(game.scoreHome);
  finalAwayEl.textContent = String(game.scoreAway);
  let msg;
  if (game.scoreHome > game.scoreAway) msg = 'The home crowd goes wild! A deserved win.';
  else if (game.scoreAway > game.scoreHome) msg = 'Away side steals it. Tough day at home.';
  else msg = 'All square at the whistle. Honours even.';
  finalMessageEl.textContent = msg;
  overlay.classList.add('show');
}

restartBtn.addEventListener('click', () => {
  fullReset();
});
// also allow Space/Enter to restart when overlay shown
window.addEventListener('keydown', (e) => {
  if (!game.running && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    fullReset();
  }
});

function getUser() {
  return game.players.find(p => p.isUser);
}

function handleUserInput(dt) {
  const user = getUser();
  if (!user) return;
  const ax = input.axis();
  const speed = user.speed;
  user.x += ax.x * speed * dt;
  user.y += ax.y * speed * dt;

  // clamp to field
  user.x = clamp(user.x, FIELD.x + PLAYER_R, FIELD.x + FIELD.w - PLAYER_R);
  user.y = clamp(user.y, FIELD.y + PLAYER_R, FIELD.y + FIELD.h - PLAYER_R);

  if (ax.x !== 0 || ax.y !== 0) {
    user.faceX = ax.x;
    user.faceY = ax.y;
  } else {
    // face toward mouse a bit when idle
    const mdx = input.mouse.x - user.x;
    const mdy = input.mouse.y - user.y;
    const ml = len(mdx, mdy);
    if (ml > 1) { user.faceX = mdx / ml; user.faceY = mdy / ml; }
  }

  const ball = game.ball;
  const dx = ball.x - user.x;
  const dy = ball.y - user.y;
  const dist = len(dx, dy);
  const inRange = dist < user.r + ball.r + 10;

  // shoot/pass with Space or mouse click
  const spaceKick = input.consumeShootPress();
  const clickKick = input.consumeClick();
  const wantsKick = spaceKick || clickKick;
  if (wantsKick && inRange && ball.cooldown <= 0) {
    // aim: prefer mouse direction if it's meaningfully placed, else face direction
    let kx = input.mouse.x - user.x;
    let ky = input.mouse.y - user.y;
    const kLen = len(kx, ky);
    if (kLen < 25) {
      // use facing / movement direction
      kx = user.faceX;
      ky = user.faceY;
    }
    const power = spaceKick ? 650 : 520;
    ball.kick(kx, ky, power);
    ball.lastTouch = 'home';
    ball.cooldown = 0.14;
  }

  // gentle dribble: if moving into ball, nudge it
  if (inRange && ball.cooldown <= 0 && (ax.x !== 0 || ax.y !== 0)) {
    // push ball slightly in movement direction
    ball.vx += ax.x * 220 * dt;
    ball.vy += ax.y * 220 * dt;
    // cap
    const bs = len(ball.vx, ball.vy);
    const maxDribble = 260;
    if (bs > maxDribble) {
      ball.vx = (ball.vx / bs) * maxDribble;
      ball.vy = (ball.vy / bs) * maxDribble;
    }
    ball.lastTouch = 'home';
  }
}

function separatePlayers() {
  const ps = game.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const b = ps[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d = len(dx, dy);
      const minD = a.r + b.r + 2;
      if (d === 0) { dx = 0.1; dy = 0; d = 0.1; }
      if (d < minD) {
        const overlap = (minD - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
      }
    }
  }
  // keep within field
  for (const p of game.players) {
    p.x = clamp(p.x, FIELD.x + p.r, FIELD.x + FIELD.w - p.r);
    p.y = clamp(p.y, FIELD.y + p.r, FIELD.y + FIELD.h - p.r);
  }
}

function resolveBallPlayerCollisions() {
  const ball = game.ball;
  for (const p of game.players) {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = len(dx, dy);
    const minD = p.r + ball.r;
    if (d < minD && d > 0) {
      const nx = dx / d;
      const ny = dy / d;
      const overlap = minD - d;
      ball.x += nx * overlap;
      ball.y += ny * overlap;
      // impart a bit of velocity if player is moving into it
      const rel = (ball.vx * nx + ball.vy * ny);
      if (rel < 120) {
        ball.vx += nx * 60;
        ball.vy += ny * 60;
      }
      if (p.isUser) ball.lastTouch = 'home';
      else ball.lastTouch = p.team;
    } else if (d === 0) {
      ball.x += minD;
    }
  }
}

function checkGoals() {
  const b = game.ball;
  // ball must be within goal mouth vertically and cross line
  if (b.y > GOAL_TOP + b.r * 0.3 && b.y < GOAL_BOT - b.r * 0.3) {
    // left goal: ball crosses left field line
    if (b.x < FIELD.x - b.r * 0.5) {
      scoreGoal('away');
      return true;
    }
    // right goal
    if (b.x > FIELD.x + FIELD.w + b.r * 0.5) {
      scoreGoal('home');
      return true;
    }
  }
  return false;
}

function update(dt) {
  if (!game.running) return;

  if (game.goalTimer > 0) {
    game.goalTimer -= dt;
    // let ball settle a bit
    game.ball.update(dt * 0.5);
    if (game.goalTimer <= 0) {
      resetPositions();
    }
    return;
  }

  if (game.kickoffTimer > 0) {
    game.kickoffTimer -= dt;
    // allow player to move during kickoff pause? small freeze feels nicer
    // but keep it short
  }

  // user input
  handleUserInput(dt);

  // AI
  for (const p of game.players) {
    if (!p.isUser) {
      updateAI(p, game.ball, dt, game);
    }
  }

  separatePlayers();
  resolveBallPlayerCollisions();

  if (game.kickoffTimer <= 0) {
    game.ball.update(dt);
  }

  // collisions again post ball move
  resolveBallPlayerCollisions();

  // goal check
  const scored = checkGoals();
  if (scored) return;

  // clock
  game.time += dt;
  if (game.time >= MATCH_SECONDS) {
    game.time = MATCH_SECONDS;
    syncHud();
    endMatch();
    return;
  }

  // update HUD once per frame is cheap; do it
  syncHud();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawPitch(ctx);
  drawGoals(ctx);

  // draw players sorted by y for a tiny bit of depth
  const sorted = [...game.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawPlayer(ctx, p, p.isUser);
  }

  drawBall(ctx, game.ball);

  // kickoff / goal messages on canvas
  if (game.goalTimer > 0) {
    drawMessage(ctx, game.goalText, 'Kickoff coming up...');
  } else if (game.kickoffTimer > 0 && game.time < 0.5) {
    drawMessage(ctx, 'KICK OFF!', 'Move with WASD/Arrows. Space or click to shoot.');
  } else if (!game.running) {
    // overlay handles end screen; dim canvas slightly
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(0, 0, W, H);
  }

  // small "time up" flash guard not needed; overlay covers
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); // clamp big deltas
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function placeBall(x, y, vx = 0, vy = 0) {
  game.ball.x = x;
  game.ball.y = y;
  game.ball.vx = vx;
  game.ball.vy = vy;
  game.ball.cooldown = 0;
}

function placePlayer(index, x, y, faceX, faceY) {
  const p = game.players[index];
  if (!p) return;
  p.x = x; p.y = y;
  if (faceX !== undefined) p.faceX = faceX;
  if (faceY !== undefined) p.faceY = faceY;
}

function getPlayers() {
  return game.players.map((p, i) => ({ i, team: p.team, role: p.role, isUser: p.isUser, x: p.x, y: p.y }));
}

function hideOverlay() {
  overlay.classList.remove('show');
  game.running = true;
}

function showEnd() {
  game.time = MATCH_SECONDS;
  syncHud();
  endMatch();
}

fullReset();
window.game = {
  state: game,
  reset: fullReset,
  score(home, away) { setScore(home, away); },
  setTime(seconds) { setTime(seconds); },
  endMatch: showEnd,
  hideOverlay,
  placeBall,
  placePlayer,
  players: getPlayers,
  goal(team) { scoreGoal(team, true); },
  setKickoffPause(v) { game.kickoffTimer = v; game.goalTimer = 0; },
  pause() { game.running = false; },
  resume() { game.running = true; overlay.classList.remove('show'); },
};
window.__game = game;
requestAnimationFrame(loop);
