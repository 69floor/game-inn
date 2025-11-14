
import React, { useRef, useEffect, useReducer, useCallback } from 'react';
import { GameState, Player, ControlMapping, AllPlayerInputs } from '../types';
import { STAGE_WIDTH, STAGE_HEIGHT, FPS, PLAYER_MAX_HEALTH, CASEY_DATA, MORGAN_DATA, OBJECT_SPAWN_RATE_SECONDS } from '../constants';
import HUD from './HUD';
import { updateGameState } from '../game/engine';
import { getAIInputs, AIState } from '../game/ai';

interface GameProps {
  p1Controls: ControlMapping;
  p2Controls: ControlMapping;
  onExit: () => void;
}

function createInitialPlayer(id: number, characterData: typeof CASEY_DATA | typeof MORGAN_DATA, xPos: number, facing: 'left' | 'right'): Player {
  return {
    id,
    character: characterData,
    position: { x: xPos, y: STAGE_HEIGHT - 250 },
    velocity: { x: 0, y: 0 },
    health: PLAYER_MAX_HEALTH,
    meter: 0,
    state: 'idle',
    facing,
    isGrounded: false,
    comboCount: 0,
    actionFrame: 0,
    currentMove: null,
    hitstunFrame: 0,
    heldObject: null,
    inputBuffer: [],
  };
}

const createInitialState = (): GameState => ({
  players: [
    createInitialPlayer(1, CASEY_DATA, STAGE_WIDTH * 0.25, 'right'),
    createInitialPlayer(2, MORGAN_DATA, STAGE_WIDTH * 0.75, 'left'),
  ],
  throwableObjects: [],
  vfx: [],
  timer: 99,
  roundOver: false,
  roundWinner: null,
  roundOverTime: 0,
  player1RoundsWon: 0,
  player2RoundsWon: 0,
  objectSpawnTimer: OBJECT_SPAWN_RATE_SECONDS * FPS,
});

function gameReducer(state: GameState, action: { type: 'TICK', payload: { inputs: AllPlayerInputs, deltaTime: number } }): GameState {
  if (action.type === 'TICK') {
    return updateGameState(state, action.payload.inputs, action.payload.deltaTime);
  }
  return state;
}

const Game: React.FC<GameProps> = ({ p1Controls, p2Controls, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, dispatch] = useReducer(gameReducer, createInitialState());
  const pressedKeys = useRef<Set<string>>(new Set()).current;
  const prevPressedKeys = useRef<Set<string>>(new Set());
  const gameLoopRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  const aiState = useRef<AIState>({ 
      actionCooldown: 0,
      stuckTimer: 0,
      lastPositionX: 0,
    }).current;
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});


  useEffect(() => {
    // Preload images
    const p1Image = new Image();
    p1Image.src = CASEY_DATA.sprite;
    p1Image.onload = () => {
      imagesRef.current[CASEY_DATA.name] = p1Image;
    };
    // Future: preload Morgan's sprite here too
  }, []);

  const draw = useCallback((ctx: CanvasRenderingContext2D, state: GameState) => {
    // Draw background
    ctx.fillStyle = '#6b7280'; // gray-500, a neutral office wall color
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    // Draw ground
    ctx.fillStyle = '#4a5568';
    ctx.fillRect(0, STAGE_HEIGHT - 100, STAGE_WIDTH, 100);

    // Draw players
    state.players.forEach(p => {
      const playerImage = imagesRef.current[p.character.name];

      if (playerImage && p.character.sprite) {
        ctx.save();
        const w = p.character.size.width;
        const h = p.character.size.height;
        let x = p.position.x;

        // Flip image if facing left
        if (p.facing === 'left') {
          ctx.scale(-1, 1);
          x = -(p.position.x + w); // Adjust x-coordinate for flipped context
        }

        // Handle crouching by squashing the sprite
        if (p.state === 'crouching') {
          ctx.drawImage(playerImage, x, p.position.y + h * 0.3, w, h * 0.7);
        } else {
          ctx.drawImage(playerImage, x, p.position.y, w, h);
        }
        
        ctx.restore();

      } else { // Fallback to rectangle if no sprite
        ctx.fillStyle = p.character.color;
        if (p.state === 'crouching') {
          ctx.fillRect(p.position.x, p.position.y + p.character.size.height / 2, p.character.size.width, p.character.size.height / 2);
        } else {
          ctx.fillRect(p.position.x, p.position.y, p.character.size.width, p.character.size.height);
        }
      }

      // Draw held object
      if (p.heldObject) {
         ctx.fillStyle = p.heldObject.color;
         const heldX = p.facing === 'right' ? p.position.x + p.character.size.width - 20 : p.position.x - p.heldObject.size.width + 20;
         ctx.fillRect(heldX, p.position.y + 60, p.heldObject.size.width, p.heldObject.size.height);
      }
    });

    // Draw objects
    state.throwableObjects.forEach(obj => {
        ctx.fillStyle = obj.color;
        ctx.fillRect(obj.position.x, obj.position.y, obj.size.width, obj.size.height);
    });

    // Draw VFX
    state.vfx.forEach(vfx => {
      if (vfx.type === 'hit_spark') {
          ctx.fillStyle = '#fef08a'; // yellow-200
          ctx.beginPath();
          // Draw a simple star/spark shape that shrinks over its lifetime
          for (let i = 0; i < 8; i++) {
              const angle = (i / 8) * 2 * Math.PI;
              const radius = (vfx.lifetime / 8) * 25 * (i % 2 === 0 ? 1 : 0.4);
// FIX: Corrected a typo from 'v' to 'vfx' to use the correct loop variable.
              ctx.lineTo(vfx.position.x + radius * Math.cos(angle), vfx.position.y + radius * Math.sin(angle));
          }
          ctx.closePath();
          ctx.fill();
      } else if (vfx.type === 'punch_blur' && vfx.box) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.fillRect(vfx.box.position.x, vfx.box.position.y, vfx.box.width, vfx.box.height);
      }
    });

  }, []);

  const gameLoop = useCallback((time: number) => {
    if (!lastTimeRef.current) {
      lastTimeRef.current = time;
    }
    const deltaTime = (time - lastTimeRef.current) / (1000 / FPS);
    
    const p1Inputs = {
        up: pressedKeys.has(p1Controls.up),
        down: pressedKeys.has(p1Controls.down),
        left: pressedKeys.has(p1Controls.left),
        right: pressedKeys.has(p1Controls.right),
        attack: pressedKeys.has(p1Controls.attack),
        attackDown: pressedKeys.has(p1Controls.attack) && !prevPressedKeys.current.has(p1Controls.attack),
        attackUp: !pressedKeys.has(p1Controls.attack) && prevPressedKeys.current.has(p1Controls.attack),
        pickup: pressedKeys.has(p1Controls.pickup),
        pickupDown: pressedKeys.has(p1Controls.pickup) && !prevPressedKeys.current.has(p1Controls.pickup),
    };
    
    const p2Inputs = getAIInputs(gameState.players[1], gameState.players[0], gameState, aiState, deltaTime);
    
    const inputs: AllPlayerInputs = {
        p1: p1Inputs,
        p2: p2Inputs,
    };

    dispatch({ type: 'TICK', payload: { inputs, deltaTime } });
    
    prevPressedKeys.current = new Set(pressedKeys);
    lastTimeRef.current = time;
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [p1Controls, p2Controls, pressedKeys, gameState, aiState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      draw(ctx, gameState);
    }
  }, [gameState, draw]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if(gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameLoop]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => pressedKeys.add(e.key);
    const handleKeyUp = (e: KeyboardEvent) => pressedKeys.delete(e.key);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [pressedKeys]);


  return (
    <div className="relative w-[1920px] h-[1080px] max-w-full max-h-full aspect-video bg-gray-700">
      <canvas ref={canvasRef} width={STAGE_WIDTH} height={STAGE_HEIGHT} className="absolute top-0 left-0 w-full h-full" />
      <HUD gameState={gameState} onExit={onExit} />
    </div>
  );
};

export default Game;
