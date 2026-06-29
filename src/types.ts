export interface KeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  shoot: string;
  dash: string;
}

export type ThemePreset = 'emerald' | 'magenta' | 'amber' | 'blue';

export interface GameSettings {
  bindings: KeyBindings;
  playerSpeed: number;
  playerSize: 'sm' | 'md' | 'lg';
  theme: ThemePreset;
  crtEnabled: boolean;
  soundVolume: number;
  vibrationEnabled: boolean;
}

export interface PlayerStats {
  score: number;
  highScore: number;
  health: number;
  energy: number;
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Collectible {
  id: string;
  x: number;
  y: number;
  type: 'coin' | 'energy' | 'shield';
  radius: number;
  pulse: number;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  points: number;
  color: string;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}
