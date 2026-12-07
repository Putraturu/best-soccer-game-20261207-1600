import { PLAYER_R, BALL_R, FIELD, GOAL_TOP, GOAL_BOT, GOAL_DEPTH, W, H } from './constants.js';

export function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
export function len(x, y) { return Math.hypot(x, y); }

export class Ball {
  constructor() {
    this.reset();
  }
  reset(x = W / 2, y = H / 2) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.r = BALL_R;
    this.lastTouch = null; // 'home' | 'away'
    this.cooldown = 0; // prevents immediate re-kick
  }
  kick(dx, dy, power) {
    const l = len(dx, dy) || 1;
    this.vx = (dx / l) * power;
    this.vy = (dy / l) * power;
    this.cooldown = 0.12;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // friction
    const speed = len(this.vx, this.vy);
    if (speed > 0) {
      const damp = Math.max(0, speed - 520 * dt);
      const scale = damp / speed;
      this.vx *= scale;
      this.vy *= scale;
      if (damp < 6) { this.vx = 0; this.vy = 0; }
    }
    if (this.cooldown > 0) this.cooldown -= dt;

    // Field bounds & goal mouth detection handled by game (needs goal logic).
    // Side walls (top/bottom) always bounce.
    const top = FIELD.y + this.r;
    const bot = FIELD.y + FIELD.h - this.r;
    if (this.y < top) { this.y = top; this.vy = Math.abs(this.vy) * 0.7; }
    if (this.y > bot) { this.y = bot; this.vy = -Math.abs(this.vy) * 0.7; }

    // Left/right bounds: bounce unless inside goal mouth
    const inMouthY = this.y > GOAL_TOP + this.r && this.y < GOAL_BOT - this.r;
    const left = FIELD.x + this.r;
    const right = FIELD.x + FIELD.w - this.r;
    if (!inMouthY) {
      if (this.x < left) { this.x = left; this.vx = Math.abs(this.vx) * 0.7; }
      if (this.x > right) { this.x = right; this.vx = -Math.abs(this.vx) * 0.7; }
    } else {
      // keep ball inside net depth so it doesn't fly forever
      const netLeft = FIELD.x - GOAL_DEPTH + this.r;
      const netRight = FIELD.x + FIELD.w + GOAL_DEPTH - this.r;
      if (this.x < netLeft) { this.x = netLeft; this.vx = Math.abs(this.vx) * 0.35; }
      if (this.x > netRight) { this.x = netRight; this.vx = -Math.abs(this.vx) * 0.35; }
      // bounce off inner side edges of posts when entering mouth
      if (this.x < left && this.x > left - 14) {
        if (this.y < GOAL_TOP + this.r + 2) { this.y = GOAL_TOP + this.r; this.vy = Math.abs(this.vy) * 0.5; }
        if (this.y > GOAL_BOT - this.r - 2) { this.y = GOAL_BOT - this.r; this.vy = -Math.abs(this.vy) * 0.5; }
      }
      if (this.x > right && this.x < right + 14) {
        if (this.y < GOAL_TOP + this.r + 2) { this.y = GOAL_TOP + this.r; this.vy = Math.abs(this.vy) * 0.5; }
        if (this.y > GOAL_BOT - this.r - 2) { this.y = GOAL_BOT - this.r; this.vy = -Math.abs(this.vy) * 0.5; }
      }
    }

    // Front goal-post collisions (when ball is outside the mouth vertically but near post)
    const nearLeftLine = Math.abs(this.x - FIELD.x) < this.r + 4;
    const nearRightLine = Math.abs(this.x - (FIELD.x + FIELD.w)) < this.r + 4;
    if (nearLeftLine || nearRightLine) {
      // top post
      if (Math.abs(this.y - GOAL_TOP) < this.r + 3 && !inMouthY) {
        const py = this.y < GOAL_TOP ? GOAL_TOP - (this.r + 3) : GOAL_TOP + (this.r + 3);
        this.y = py;
        this.vy = -this.vy * 0.6;
      }
      // bottom post
      if (Math.abs(this.y - GOAL_BOT) < this.r + 3 && !inMouthY) {
        const py = this.y > GOAL_BOT ? GOAL_BOT + (this.r + 3) : GOAL_BOT - (this.r + 3);
        this.y = py;
        this.vy = -this.vy * 0.6;
      }
    }
  }
}

export class Player {
  constructor(opts) {
    this.team = opts.team; // 'home' | 'away'
    this.role = opts.role; // 'keeper' | 'defender' | 'mid' | 'striker'
    this.isUser = !!opts.isUser;
    this.homeX = opts.x;
    this.homeY = opts.y;
    this.x = opts.x;
    this.y = opts.y;
    this.vx = 0;
    this.vy = 0;
    this.r = PLAYER_R;
    this.speed = opts.speed || 170;
    this.kickPower = opts.kickPower || 520;
    this.color = opts.color;
    this.dark = opts.dark;
    this.number = opts.number;
    this.label = opts.label || '';
    this.faceX = this.team === 'home' ? 1 : -1;
    this.faceY = 0;
  }

  reset() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.faceX = this.team === 'home' ? 1 : -1;
    this.faceY = 0;
  }
}
