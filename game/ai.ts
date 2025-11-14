import { GameState, Player, PlayerInputs, ThrowableObject } from '../types';
import { PICKUP_RANGE } from '../constants';

export interface AIState {
  actionCooldown: number;
  stuckTimer: number;
  lastPositionX: number;
}

const ATTACK_RANGE = 120;
const DODGE_REACTION_DISTANCE = 400;
const STUCK_FRAMES_THRESHOLD = 30;
const JUMP_CHANCE = 0.02; // Small chance to jump during chase to be unpredictable

function getMostThreateningObject(aiPlayer: Player, objects: ThrowableObject[]): ThrowableObject | null {
  let bestThreat: ThrowableObject | null = null;
  let minDistance = DODGE_REACTION_DISTANCE;

  for (const obj of objects) {
    if (obj.ownerId === 0 || obj.ownerId === aiPlayer.id) continue;

    const movingTowardsAI = (obj.velocity.x > 0 && aiPlayer.position.x > obj.position.x) ||
                           (obj.velocity.x < 0 && aiPlayer.position.x < obj.position.x);

    if (movingTowardsAI) {
      const distance = Math.abs(aiPlayer.position.x - obj.position.x);
      if (distance < minDistance) {
        minDistance = distance;
        bestThreat = obj;
      }
    }
  }
  return bestThreat;
}

function getBestNearbyObject(aiPlayer: Player, objects: ThrowableObject[]): ThrowableObject | null {
    const reachableObjects = objects
        .filter(o => o.ownerId === 0)
        .map(o => ({...o, dist: Math.hypot(o.position.x - aiPlayer.position.x, o.position.y - aiPlayer.position.y)}));

    if (reachableObjects.length === 0) return null;

    // Prioritize by damage, then distance
    reachableObjects.sort((a, b) => {
        if (b.damage !== a.damage) {
            return b.damage - a.damage;
        }
        return a.dist - b.dist;
    });

    return reachableObjects[0];
}

export function getAIInputs(
  aiPlayer: Player,
  opponent: Player,
  gameState: GameState,
  aiState: AIState,
  deltaTime: number,
): PlayerInputs {
  const inputs: PlayerInputs = { 
      up: false, down: false, left: false, right: false, 
      attack: false, attackDown: false, attackUp: false, 
      pickup: false, pickupDown: false 
  };
  
  if (aiPlayer.state === 'hitstun' || aiPlayer.state === 'attacking') {
      return inputs; // Can't act
  }

  aiState.actionCooldown -= deltaTime;
  const canAct = aiState.actionCooldown <= 0;

  // --- 1. Immediate Threat Response (Highest Priority) ---
  const threat = getMostThreateningObject(aiPlayer, gameState.throwableObjects);
  if (threat) {
    // If object is low, jump. If high, crouch.
    if (threat.position.y > aiPlayer.position.y + aiPlayer.character.size.height / 2 && aiPlayer.isGrounded) {
       inputs.up = true;
    } else {
       inputs.down = true;
    }
    return inputs;
  }

  // --- 2. Action Execution (if not on cooldown) ---
  if(canAct) {
    const distToOpponent = Math.abs(aiPlayer.position.x - opponent.position.x);
    const bestObject = getBestNearbyObject(aiPlayer, gameState.throwableObjects);

    // 2.1. Throw Held Item
    if (aiPlayer.heldObject && distToOpponent < 700) {
        // Face opponent
        if (opponent.position.x > aiPlayer.position.x) inputs.right = true;
        else inputs.left = true;
        
        inputs.pickupDown = true;
        aiState.actionCooldown = 20; // Cooldown after throwing
        return inputs;
    }

    // 2.2. Prioritize Picking Up a good weapon if it's right there
    if (bestObject && !aiPlayer.heldObject) {
        const distToObject = Math.hypot(aiPlayer.position.x - bestObject.position.x, aiPlayer.position.y - bestObject.position.y);
        if (distToObject < PICKUP_RANGE) {
            inputs.pickupDown = true;
            aiState.actionCooldown = 15;
            return inputs;
        }
    }

    // 2.3. Attack if in range and not focused on getting a better weapon
    if (distToOpponent < ATTACK_RANGE) {
        inputs.attackDown = true;
        aiState.actionCooldown = 30; // Cooldown after attacking
        return inputs;
    }

    // 2.4. Move towards the best available object
    if (bestObject && !aiPlayer.heldObject) {
        if (bestObject.position.x > aiPlayer.position.x) inputs.right = true;
        else inputs.left = true;
        
        return inputs; // Commit to getting the object
    }
  }

  // --- 3. Default Movement ---
  if (aiPlayer.health < 300 && Math.abs(aiPlayer.position.x - opponent.position.x) < 500) {
      // Flee
      if (aiPlayer.position.x < opponent.position.x) inputs.left = true;
      else inputs.right = true;
  } else {
      // Chase
      if (aiPlayer.position.x < opponent.position.x - ATTACK_RANGE + 20) {
        inputs.right = true;
      } else if (aiPlayer.position.x > opponent.position.x + ATTACK_RANGE - 20) {
        inputs.left = true;
      }
      if(aiPlayer.isGrounded && Math.random() < JUMP_CHANCE) {
          inputs.up = true;
      }
  }

  // --- 4. Stuck Logic ---
  if ((inputs.left || inputs.right) && aiPlayer.isGrounded) {
      if (Math.abs(aiPlayer.position.x - aiState.lastPositionX) < 1) {
          aiState.stuckTimer += deltaTime;
      } else {
          aiState.stuckTimer = 0;
      }

      if (aiState.stuckTimer > STUCK_FRAMES_THRESHOLD) {
          inputs.up = true; // Jump to get unstuck
          aiState.stuckTimer = 0;
      }
  } else {
      aiState.stuckTimer = 0;
  }
  aiState.lastPositionX = aiPlayer.position.x;

  return inputs;
}