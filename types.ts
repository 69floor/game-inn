export interface Vector2D {
  x: number;
  y: number;
}

export interface Box {
  position: Vector2D;
  width: number;
  height: number;
}

export type PlayerState = 
  | 'idle' | 'walking' | 'running' | 'crouching' | 'jumping' | 'falling' 
  | 'attacking' | 'hitstun' | 'blocking' | 'ko' | 'pickup';

export type FacingDirection = 'left' | 'right';

export interface Move {
  name: string;
  damage: number;
  hitbox: Box;
  startup: number;
  active: number;
  recovery: number;
  hitstun: number;
  knockback: Vector2D;
  meterGain: number;
  isProjectile?: boolean;
}

export interface CharacterData {
  name: string;
  color: string;
  size: { width: number, height: number };
  sprite: string; // Base64 string for the character image
  moves: {
    light: Move;
    heavy: Move;
    crouchLight: Move;
    airLight: Move;
    special1: Move;
    super: Move;
  };
}

export interface Player {
  id: number;
  character: CharacterData;
  position: Vector2D;
  velocity: Vector2D;
  health: number;
  meter: number;
  state: PlayerState;
  facing: FacingDirection;
  isGrounded: boolean;
  comboCount: number;
  
  actionFrame: number;
  currentMove: Move | null;
  hitstunFrame: number;
  
  heldObject: ThrowableObjectData | null;
  inputBuffer: string[];
}

export interface ThrowableObjectData {
  id: string;
  name: string;
  size: { width: number, height: number };
  color: string;
  specialEffect?: 'stun' | 'slip';
  damage: number;
  throwSpeed: number;
}

export interface ThrowableObject extends ThrowableObjectData {
  instanceId: number;
  position: Vector2D;
  velocity: Vector2D;
  ownerId: number; // ID of the player who threw it, 0 if on the ground
}

export type VFX_Type = 'hit_spark' | 'punch_blur';

export interface VFX {
  id: number;
  type: VFX_Type;
  position: Vector2D;
  lifetime: number;
  box?: Box;
}

export interface GameState {
  players: [Player, Player];
  throwableObjects: ThrowableObject[];
  vfx: VFX[];
  timer: number;
  roundOver: boolean;
  roundWinner: number | null;
  roundOverTime: number;
  player1RoundsWon: number;
  player2RoundsWon: number;
  objectSpawnTimer: number;
}

export type GameScreen = 'title' | 'game' | 'options';

export interface PlayerInputs {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  attack: boolean;
  attackDown: boolean;
  attackUp: boolean;
  pickup: boolean;
  pickupDown: boolean;
}

export interface ControlMapping {
  up: string;
  down: string;
  left: string;
  right: string;
  attack: string;
  pickup: string;
}

export interface AllPlayerInputs {
  p1: PlayerInputs,
  p2: PlayerInputs,
}
