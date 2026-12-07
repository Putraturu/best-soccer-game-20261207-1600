import { FIELD, W, H, GOAL_TOP, GOAL_BOT } from './constants.js';
import { clamp, len } from './entities.js';

export function updateAI(player, ball, dt, game) {
  const isHome = player.team === 'home';
  const goalX = isHome ? FIELD.x : FIELD.x + FIELD.w;
  const attackDir = isHome ? 1 : -1;
  const defendX = isHome ? FIELD.x : FIELD.x + FIELD.w;
  const attackGoalX = isHome ? FIELD.x + FIELD.w : FIELD.x;

  let tx = player.homeX;
  let ty = player.homeY;

  const ballToDefend = Math.abs(ball.x - defendX);
  const ballToAttack = Math.abs(ball.x - attackGoalX);
  const teamOwnsBall = ball.lastTouch === player.team;
  const ballSpeed = len(ball.vx, ball.vy);

  if (player.role === 'keeper') {
    // Keeper tracks ball Y but stays near goal line
    const keepX = defendX + attackDir * 28;
    const targetY = clamp(ball.y, GOAL_TOP + 30, GOAL_BOT - 30);
    // step out slightly if ball is close and slow
    const danger = ballToDefend < 180 && ballSpeed < 260;
    tx = danger ? clamp(ball.x - attackDir * 10, FIELD.x + 20, FIELD.x + FIELD.w - 20) : keepX;
    if (isHome) tx = clamp(tx, FIELD.x + 10, FIELD.x + 110);
    else tx = clamp(tx, FIELD.x + FIELD.w - 110, FIELD.x + FIELD.w - 10);
    ty = targetY;
    // if ball is very close, go for it
    if (ballToDefend < 140 && Math.abs(ball.y - (H / 2)) < 160) {
      tx = ball.x;
      ty = ball.y;
    }
  } else {
    // field player logic
    const homeAnchorX = player.homeX;
    const homeAnchorY = player.homeY;

    // Determine if this player is the team's chaser (closest to ball among field players)
    const mates = game.players.filter(p => p.team === player.team && p.role !== 'keeper' && !p.isUser);
    let closest = null;
    let closestDist = Infinity;
    for (const m of mates) {
      const d = len(m.x - ball.x, m.y - ball.y);
      if (d < closestDist) { closestDist = d; closest = m; }
    }
    // include user in "someone is chasing" consideration for home team
    let userChasing = false;
    if (player.team === 'home') {
      const user = game.players.find(p => p.isUser);
      if (user) {
        const ud = len(user.x - ball.x, user.y - ball.y);
        // if user is closer than this AI, yield
        if (!player.isUser && ud < closestDist - 30) userChasing = true;
      }
    }

    const isChaser = closest === player && !userChasing;
    const ballOnOurHalf = isHome ? ball.x < W / 2 : ball.x > W / 2;

    if (isChaser) {
      // Go to ball, but approach from behind it relative to attack direction
      const behindX = ball.x - attackDir * 18;
      const behindY = ball.y;
      const distToBall = len(player.x - ball.x, player.y - ball.y);
      if (distToBall < 40) {
        // close: aim through ball toward goal
        tx = ball.x + attackDir * 10;
        ty = ball.y;
      } else {
        // if we're on wrong side of ball, swing around
        const onWrongSide = isHome ? player.x > ball.x + 10 : player.x < ball.x - 10;
        if (onWrongSide && Math.abs(player.y - ball.y) < 60) {
          tx = behindX;
          ty = ball.y + (player.y < ball.y ? -70 : 70);
        } else {
          tx = behindX;
          ty = behindY;
        }
      }
    } else {
      // Support positioning: shift formation toward ball
      const shiftX = clamp((ball.x - W / 2) * 0.35, -120, 120);
      const shiftY = clamp((ball.y - H / 2) * 0.35, -80, 80);
      tx = homeAnchorX + shiftX;
      ty = homeAnchorY + shiftY;

      // defenders hang back more, strikers push up
      if (player.role === 'defender') {
        tx = homeAnchorX + shiftX * 0.5 - attackDir * (ballOnOurHalf ? 10 : -10);
      } else if (player.role === 'striker') {
        tx = homeAnchorX + shiftX * 0.7 + attackDir * 40;
        // make a run toward goal when team owns ball
        if (teamOwnsBall && !ballOnOurHalf) {
          tx = attackGoalX - attackDir * 180;
          ty = clamp(ball.y + (player.homeY < H / 2 ? -60 : 60), FIELD.y + 60, FIELD.y + FIELD.h - 60);
        }
      }
      // when defending and ball is on our half, compress toward it
      if (ballOnOurHalf && !teamOwnsBall) {
        tx = (tx + ball.x) / 2;
        ty = (ty + ball.y) / 2;
      }
    }

    tx = clamp(tx, FIELD.x + 20, FIELD.x + FIELD.w - 20);
    ty = clamp(ty, FIELD.y + 20, FIELD.y + FIELD.h - 20);
  }

  // Move toward target
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = len(dx, dy);
  let moveSpeed = player.speed;
  if (player.role === 'keeper') moveSpeed *= 0.9;

  if (dist > 4) {
    const step = Math.min(dist, moveSpeed * dt);
    player.x += (dx / dist) * step;
    player.y += (dy / dist) * step;
    player.faceX = dx / dist;
    player.faceY = dy / dist;
  }

  // kick if close to ball
  const bdx = ball.x - player.x;
  const bdy = ball.y - player.y;
  const bdist = len(bdx, bdy);
  if (bdist < player.r + ball.r + 6 && ball.cooldown <= 0) {
    // decide kick direction
    let kx, ky, power;
    if (player.role === 'keeper') {
      // clear toward side / upfield
      kx = attackDir * 0.8 + (Math.random() - 0.5) * 0.4;
      ky = (ball.y < H / 2 ? -1 : 1) * (0.6 + Math.random() * 0.4);
      power = 560;
    } else {
      const toGoalX = attackGoalX - player.x;
      const toGoalY = (H / 2 + (Math.random() - 0.5) * 90) - player.y;
      const dGoal = len(toGoalX, toGoalY);
      const closeToGoal = (isHome ? player.x > FIELD.x + FIELD.w * 0.6 : player.x < FIELD.x + FIELD.w * 0.4);

      if (closeToGoal && bdist < player.r + ball.r + 4) {
        // shoot
        kx = toGoalX / (dGoal || 1);
        ky = toGoalY / (dGoal || 1);
        power = 620 + Math.random() * 80;
      } else {
        // pass/dribble toward goal with some randomness
        kx = toGoalX / (dGoal || 1) + (Math.random() - 0.5) * 0.4;
        ky = toGoalY / (dGoal || 1) + (Math.random() - 0.5) * 0.4;
        // sometimes pass to a teammate ahead
        const mateAhead = game.players.find(p =>
          p.team === player.team && p !== player && !p.isUser && p.role !== 'keeper' &&
          ((isHome && p.x > player.x + 60) || (!isHome && p.x < player.x - 60)) &&
          len(p.x - player.x, p.y - player.y) < 260
        );
        if (mateAhead && Math.random() < 0.35) {
          kx = mateAhead.x - player.x;
          ky = mateAhead.y - player.y;
          power = 480;
        } else {
          power = 420 + Math.random() * 80;
        }
      }
    }
    ball.kick(kx, ky, power);
    ball.lastTouch = player.team;
    ball.cooldown = 0.14;
  }
}
