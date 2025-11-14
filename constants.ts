import { CharacterData, ThrowableObjectData, ControlMapping, Move } from './types';
import { CASEY_SPRITE_B64 } from './assets';

// Game engine constants
export const FPS = 60;
export const TICK_RATE = 1000 / FPS;
export const GRAVITY = 0.8;
export const GROUND_LEVEL = 100;
export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;
export const OBJECT_SPAWN_RATE_SECONDS = 7;
export const MAX_GROUND_OBJECTS = 4;


// Player constants
export const PLAYER_MAX_HEALTH = 1500;
export const PLAYER_MAX_METER = 300;
export const PLAYER_WALK_SPEED = 5;
export const PLAYER_RUN_SPEED = 9;
export const PLAYER_JUMP_POWER = -20;
export const INPUT_BUFFER_MAX = 10;
export const DOUBLE_TAP_FRAMES = 15;
export const PICKUP_RANGE = 80;

// Move definitions
const GENERIC_MOVES = {
    LIGHT: { name: 'Passive-Aggressive Note', damage: 15, hitbox: { position: { x: 80, y: 50 }, width: 60, height: 30 }, startup: 5, active: 3, recovery: 10, hitstun: 12, knockback: { x: 2, y: -1 }, meterGain: 10 } as Move,
    HEAVY: { name: 'Performance Review', damage: 40, hitbox: { position: { x: 90, y: 40 }, width: 70, height: 70 }, startup: 15, active: 5, recovery: 25, hitstun: 25, knockback: { x: 5, y: -4 }, meterGain: 20 } as Move,
    CROUCH_LIGHT: { name: 'Layoff Swipe', damage: 10, hitbox: { position: { x: 80, y: 140 }, width: 70, height: 25 }, startup: 6, active: 3, recovery: 12, hitstun: 11, knockback: { x: 1.5, y: 0 }, meterGain: 8 } as Move,
    AIR_LIGHT: { name: 'Air Quote', damage: 20, hitbox: { position: { x: 80, y: 60 }, width: 60, height: 50 }, startup: 7, active: 6, recovery: 15, hitstun: 15, knockback: { x: 3, y: 2 }, meterGain: 10 } as Move,
};

// Character definitions
export const CASEY_DATA: CharacterData = {
    name: 'Casey "Cubicle Crusher" Patel',
    color: '#dc2626', // red-600
    size: { width: 100, height: 180 },
    sprite: CASEY_SPRITE_B64,
    moves: {
        light: GENERIC_MOVES.LIGHT,
        heavy: GENERIC_MOVES.HEAVY,
        crouchLight: GENERIC_MOVES.CROUCH_LIGHT,
        airLight: GENERIC_MOVES.AIR_LIGHT,
        special1: { name: 'Inbox Overload', damage: 50, hitbox: { position: { x: 0, y: 0 }, width: 0, height: 0 }, startup: 10, active: 1, recovery: 30, hitstun: 20, knockback: { x: 4, y: -3 }, meterGain: 0, isProjectile: true },
        super: { name: 'Executive Restructure', damage: 200, hitbox: { position: { x: 0, y: 0 }, width: 120, height: 150 }, startup: 8, active: 30, recovery: 60, hitstun: 60, knockback: { x: 10, y: -10 }, meterGain: 0 },
    }
};

export const MORGAN_DATA: CharacterData = {
    name: 'Morgan "Legalese" Chen',
    color: '#2563eb', // blue-600
    size: { width: 80, height: 150 },
    sprite: '', // No sprite yet for Morgan
    moves: {
        light: { ...GENERIC_MOVES.LIGHT, damage: 15, hitbox: { position: { x: 50, y: 35 }, width: 70, height: 25 } },
        heavy: GENERIC_MOVES.HEAVY,
        crouchLight: GENERIC_MOVES.CROUCH_LIGHT,
        airLight: GENERIC_MOVES.AIR_LIGHT,
        special1: { name: 'PowerPoint Overload', damage: 40, hitbox: { position: { x: 150, y: -50 }, width: 200, height: 250 }, startup: 20, active: 15, recovery: 25, hitstun: 30, knockback: { x: 2, y: -1 }, meterGain: 0 },
        super: { name: 'Mandatory Overtime', damage: 180, hitbox: { position: { x: STAGE_WIDTH/2 - 200, y: 0 }, width: 400, height: STAGE_HEIGHT - GROUND_LEVEL }, startup: 10, active: 60, recovery: 40, hitstun: 90, knockback: { x: 0, y: -5 }, meterGain: 0 },
    }
};

// Throwable Object definitions
export const THROWABLE_OBJECTS: ThrowableObjectData[] = [
    { id: 'stapler', name: 'Stapler', size: { width: 30, height: 20 }, color: '#4b5563', damage: 20, throwSpeed: 22 },
    { id: 'mug', name: 'Coffee Mug', size: { width: 35, height: 35 }, color: '#f3f4f6', damage: 30, specialEffect: 'slip', throwSpeed: 20 },
    { id: 'laptop', name: 'Laptop', size: { width: 50, height: 40 }, color: '#374151', damage: 40, specialEffect: 'stun', throwSpeed: 18 },
    { id: 'plant', name: 'Potted Plant', size: { width: 60, height: 80 }, color: '#166534', damage: 55, throwSpeed: 15 },
    { id: 'folder', name: 'File Folder', size: { width: 40, height: 30 }, color: '#ca8a04', damage: 10, throwSpeed: 25 },
    { id: 'water_jug', name: 'Water Cooler Jug', size: { width: 80, height: 80 }, color: '#38bdf8', damage: 70, throwSpeed: 12 },
];

// Default Controls
export const DEFAULT_P1_CONTROLS: ControlMapping = {
    up: 'w',
    down: 's',
    left: 'a',
    right: 'd',
    attack: 'g',
    pickup: 'f',
};

export const DEFAULT_P2_CONTROLS: ControlMapping = {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    attack: 'l',
    pickup: 'k',
};
