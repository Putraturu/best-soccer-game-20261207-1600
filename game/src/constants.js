export const W = 1280;
export const H = 480;
export const FIELD = { x: 60, y: 40, w: 1160, h: 400 };
export const GOAL_W = 140;
export const GOAL_DEPTH = 18;
export const GOAL_TOP = H / 2 - GOAL_W / 2;
export const GOAL_BOT = H / 2 + GOAL_W / 2;

export const MATCH_SECONDS = 90; // in-game seconds
export const PLAYER_R = 16;
export const BALL_R = 9;

export const COLORS = {
  pitchLight: '#4aa050',
  pitchDark: '#3e8e43',
  stripe: 'rgba(0,0,0,0.055)',
  line: 'rgba(255,255,255,0.92)',
  lineDim: 'rgba(255,255,255,0.35)',
  home: '#1f6fe5',
  homeDark: '#124b9e',
  away: '#f06a28',
  awayDark: '#b84512',
  ball: '#f7f4ea',
  ballShade: '#d8d2c0',
  net: 'rgba(255,255,255,0.55)',
};

export const HOME_GOAL = { x: FIELD.x, y: H / 2, dir: 1 }; // defends left, attacks right
export const AWAY_GOAL = { x: FIELD.x + FIELD.w, y: H / 2, dir: -1 };
