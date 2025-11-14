
import { GameState, AllPlayerInputs, Player, Box, Vector2D, ThrowableObject, ThrowableObjectData } from '../types';
import { FPS, GRAVITY, GROUND_LEVEL, STAGE_WIDTH, STAGE_HEIGHT, PLAYER_WALK_SPEED, PLAYER_JUMP_POWER, PLAYER_MAX_METER, THROWABLE_OBJECTS, PLAYER_RUN_SPEED, PICKUP_RANGE, OBJECT_SPAWN_RATE_SECONDS, MAX_GROUND_OBJECTS } from '../constants';

function checkCollision(boxA: Box, boxB: Box): boolean {
  return (
    boxA.position.x < boxB.position.x + boxB.width &&
    boxA.position.x + boxA.width > boxB.position.x &&
    boxA.position.y < boxB.position.y + boxB.height &&
    boxA.position.y + boxA.height > boxB.position.y
  );
}

function getPlayerHurtbox(player: Player): Box {
    const height = player.state === 'crouching' ? player.character.size.height / 2 : player.character.size.height;
    const yPos = player.state === 'crouching' ? player.position.y + player.character.size.height / 2 : player.position.y;
    return {
        position: { x: player.position.x, y: yPos },
        width: player.character.size.width,
        height: height
    };
}


function getAttackHitbox(attacker: Player): Box | null {
    if (attacker.state !== 'attacking' || !attacker.currentMove) return null;

    const move = attacker.currentMove;
    if (attacker.actionFrame < move.startup || attacker.actionFrame >= move.startup + move.active) {
        return null;
    }

    // Clone hitbox to avoid mutation
    const hitbox = { ...move.hitbox, position: { ...move.hitbox.position } };

    const hitboxX = attacker.facing === 'right' 
        ? attacker.position.x + hitbox.position.x 
        : attacker.position.x + attacker.character.size.width - hitbox.position.x - hitbox.width;
    
// FIX: Removed incorrect and unused logic. The check `attacker.state === 'crouching'` was always false because the attacker's state is narrowed to 'attacking' at the start of this function. A subsequent comment indicates this logic is unnecessary anyway.
    // For crouching attacks, hitbox.position.y is relative to the crouched height, not standing.
    // The current constants seem to have this baked in (e.g., y: 140 for crouch light vs y: 50 for light)
    // So we use the player's base position for y-calculation.
    return {
        position: { x: hitboxX, y: attacker.position.y + hitbox.position.y },
        width: hitbox.width,
        height: hitbox.height
    };
}


function updatePlayer(player: Player, opponent: Player, inputs: AllPlayerInputs[keyof AllPlayerInputs], deltaTime: number, objects: ThrowableObject[]): void {
  // State updates based on timers
  if (player.state === 'hitstun') {
    player.hitstunFrame -= deltaTime;
    if (player.hitstunFrame <= 0) {
      player.state = 'idle';
    }
  }

  if (player.state === 'attacking' && player.currentMove) {
    player.actionFrame += deltaTime;
    if (player.actionFrame >= player.currentMove.startup + player.currentMove.active + player.currentMove.recovery) {
      player.state = 'idle';
      player.currentMove = null;
    }
  }

  // Handle inputs if not in a non-interruptible state
  const canAct = player.state !== 'hitstun' && player.state !== 'attacking';

  if (canAct) {
    // Movement
    player.velocity.x = 0;
    if (inputs.left) {
      player.velocity.x = -PLAYER_WALK_SPEED;
      player.facing = 'left';
      player.state = player.isGrounded ? 'walking' : player.state;
    }
    if (inputs.right) {
      player.velocity.x = PLAYER_WALK_SPEED;
      player.facing = 'right';
      player.state = player.isGrounded ? 'walking' : player.state;
    }
    if(!inputs.left && !inputs.right && player.isGrounded && player.state === 'walking') {
        player.state = 'idle';
    }

    // Jumping
    if (inputs.up && player.isGrounded) {
      player.velocity.y = PLAYER_JUMP_POWER;
      player.state = 'jumping';
      player.isGrounded = false;
    }
    
    // Crouching
    if(inputs.down && player.isGrounded) {
        player.state = 'crouching';
    } else if (player.state === 'crouching' && !inputs.down) {
        player.state = 'idle';
    }


    // Attacking
    if (inputs.attackDown) { // Use attackDown to prevent spamming
        player.actionFrame = 0;
        if (!player.isGrounded) {
            player.currentMove = player.character.moves.airLight;
        } else if (player.state === 'crouching') {
            player.currentMove = player.character.moves.crouchLight;
        } else {
            player.currentMove = player.character.moves.light;
        }
        player.state = 'attacking';
    }
  }

  // Apply physics
  player.velocity.y += GRAVITY * deltaTime;
  player.position.x += player.velocity.x * deltaTime;
  player.position.y += player.velocity.y * deltaTime;

  // Ground collision
  const groundCollisionY = STAGE_HEIGHT - GROUND_LEVEL - player.character.size.height;
  if (player.position.y > groundCollisionY) {
    player.position.y = groundCollisionY;
    player.velocity.y = 0;
    player.isGrounded = true;
    if (player.state === 'jumping' || player.state === 'falling') {
        player.state = 'idle';
    }
  } else {
      if(player.isGrounded) { // Fell off a ledge
          player.isGrounded = false;
          player.state = 'falling';
      }
  }

  // Stage boundaries
  if (player.position.x < 0) player.position.x = 0;
  if (player.position.x > STAGE_WIDTH - player.character.size.width) {
    player.position.x = STAGE_WIDTH - player.character.size.width;
  }
}

let nextObjectId = 0;
let nextVFXId = 0;

export function updateGameState(state: GameState, inputs: AllPlayerInputs, deltaTime: number): GameState {
  const newState = JSON.parse(JSON.stringify(state)) as GameState;
  
  if (newState.roundOver) {
      newState.roundOverTime -= deltaTime / FPS;
      if (newState.roundOverTime <= 0) {
          // Reset for next round or end match
      }
      return newState;
  }
  
  newState.timer -= deltaTime / FPS;
  newState.objectSpawnTimer -= deltaTime;

  const [p1, p2] = newState.players;
  
  newState.players.forEach((player, index) => {
    const playerInputs = index === 0 ? inputs.p1 : inputs.p2;
    const canAct = player.state !== 'hitstun' && player.state !== 'attacking';

    if (canAct && playerInputs.pickupDown) {
        if (player.heldObject) {
            const thrownObject: ThrowableObject = {
                ...player.heldObject,
                instanceId: nextObjectId++,
                position: { x: player.position.x, y: player.position.y + 60 },
                velocity: { x: player.facing === 'right' ? player.heldObject.throwSpeed : -player.heldObject.throwSpeed, y: -5 },
                ownerId: player.id,
            };
            newState.throwableObjects.push(thrownObject);
            player.heldObject = null;
        } else {
            const closestObject = newState.throwableObjects
                .filter(o => o.ownerId === 0) // Can only pick up grounded objects
                .map(o => ({ ...o, dist: Math.hypot(o.position.x - player.position.x, o.position.y - player.position.y) }))
                .filter(o => o.dist < PICKUP_RANGE)
                .sort((a, b) => a.dist - b.dist)[0];
            
            if (closestObject) {
                player.heldObject = closestObject;
                newState.throwableObjects = newState.throwableObjects.filter(o => o.instanceId !== closestObject.instanceId);
            }
        }
    }
  });

  updatePlayer(p1, p2, inputs.p1, deltaTime, newState.throwableObjects);
  updatePlayer(p2, p1, inputs.p2, deltaTime, newState.throwableObjects);
  
  // Object spawning
  if (newState.objectSpawnTimer <= 0 && newState.throwableObjects.filter(o => o.ownerId === 0).length < MAX_GROUND_OBJECTS) {
      newState.objectSpawnTimer = OBJECT_SPAWN_RATE_SECONDS * FPS;
      const template = THROWABLE_OBJECTS[Math.floor(Math.random() * THROWABLE_OBJECTS.length)];
      const newObject: ThrowableObject = {
          ...template,
          instanceId: nextObjectId++,
          position: { x: Math.random() * (STAGE_WIDTH - 200) + 100, y: -100 }, // Spawn above screen
          velocity: { x: (Math.random() - 0.5) * 5, y: 0 }, // small random horizontal velocity
          ownerId: 0, // Belongs to no one, but is airborne
      };
      newState.throwableObjects.push(newObject);
  }

  // Create VFX for attacks
  const handleAttackVFX = (player: Player) => {
      if (player.state === 'attacking' && player.currentMove) {
          const move = player.currentMove;
          // Create effect on the first active frame
          if (player.actionFrame - deltaTime < move.startup && player.actionFrame >= move.startup) {
              const hitbox = getAttackHitbox(player);
              if (hitbox) {
                  newState.vfx.push({
                      id: nextVFXId++,
                      type: 'hit_spark',
                      position: { x: hitbox.position.x + hitbox.width / 2, y: hitbox.position.y + hitbox.height / 2 },
                      lifetime: 8, // 8 frames
                  });
              }
          }
          // Create punch blur for P1 during active frames
          if (player.id === 1 && player.actionFrame >= move.startup && player.actionFrame < move.startup + move.active) {
            const hitbox = getAttackHitbox(player);
            if (hitbox) {
                newState.vfx.push({
                    id: nextVFXId++,
                    type: 'punch_blur',
                    position: {x: 0, y: 0}, // Position is carried by box
                    box: hitbox,
                    lifetime: 1, // Will be re-added each active frame
                });
            }
          }
      }
  };
  handleAttackVFX(p1);
  handleAttackVFX(p2);

  // Update VFX
  newState.vfx.forEach(v => v.lifetime -= deltaTime);
  newState.vfx = newState.vfx.filter(v => v.lifetime > 0);

  const p1Hurtbox = getPlayerHurtbox(p1);
  const p2Hurtbox = getPlayerHurtbox(p2);

  // Update throwable objects physics and check for collision
  const collidedObjectIds = new Set<number>();
  newState.throwableObjects.forEach(obj => {
      const groundY = STAGE_HEIGHT - GROUND_LEVEL - obj.size.height;
      const isGrounded = obj.position.y >= groundY;

      if (!isGrounded) {
        obj.velocity.y += GRAVITY * deltaTime;
        obj.position.x += obj.velocity.x * deltaTime;
        obj.position.y += obj.velocity.y * deltaTime;
      }

      if (obj.position.y > groundY) {
          obj.position.y = groundY;
          obj.velocity.x = 0;
          obj.velocity.y = 0;
          if(obj.ownerId !== 0) { // Only set ownerId to 0 if it was thrown
             obj.ownerId = 0; // It's now on the ground
          }
      }
      
      const objBox = { position: obj.position, width: obj.size.width, height: obj.size.height };
      if (obj.ownerId > 0) { // Only check for collision if it was thrown by a player
          if (obj.ownerId !== p1.id && checkCollision(objBox, p1Hurtbox)) {
              p1.health -= obj.damage;
              p1.state = 'hitstun';
              p1.hitstunFrame = 15;
              p1.velocity.x = obj.velocity.x > 0 ? 5 : -5;
              p1.velocity.y = -5;
              collidedObjectIds.add(obj.instanceId);
          }
          if (obj.ownerId !== p2.id && checkCollision(objBox, p2Hurtbox)) {
              p2.health -= obj.damage;
              p2.state = 'hitstun';
              p2.hitstunFrame = 15;
              p2.velocity.x = obj.velocity.x > 0 ? 5 : -5;
              p2.velocity.y = -5;
              collidedObjectIds.add(obj.instanceId);
          }
      }
  });
  newState.throwableObjects = newState.throwableObjects.filter(obj => !collidedObjectIds.has(obj.instanceId));
  
  // Attack Collision detection
  const p1Hitbox = getAttackHitbox(p1);
  const p2Hitbox = getAttackHitbox(p2);

  if (p1Hitbox && p1.currentMove && checkCollision(p1Hitbox, p2Hurtbox)) {
      p2.health -= p1.currentMove.damage;
      p2.state = 'hitstun';
      p2.hitstunFrame = p1.currentMove.hitstun;
      p2.velocity.x = p1.facing === 'right' ? p1.currentMove.knockback.x : -p1.currentMove.knockback.x;
      p2.velocity.y = p1.currentMove.knockback.y;
      p1.meter = Math.min(PLAYER_MAX_METER, p1.meter + p1.currentMove.meterGain);
  }

  if (p2Hitbox && p2.currentMove && checkCollision(p2Hitbox, p1Hurtbox)) {
      p1.health -= p2.currentMove.damage;
      p1.state = 'hitstun';
      p1.hitstunFrame = p2.currentMove.hitstun;
      p1.velocity.x = p2.facing === 'right' ? p2.currentMove.knockback.x : -p2.currentMove.knockback.x;
      p1.velocity.y = p2.currentMove.knockback.y;
      p2.meter = Math.min(PLAYER_MAX_METER, p2.meter + p2.currentMove.meterGain);
  }
  
  // Check for round end
  if ((p1.health <= 0 || p2.health <= 0 || newState.timer <= 0) && !newState.roundOver) {
      newState.roundOver = true;
      newState.roundOverTime = 3; // 3 seconds
      if (p1.health <= 0 && p2.health <= 0) {
          newState.roundWinner = null; // Draw
      } else if (p1.health <= 0) {
          newState.roundWinner = 2;
          newState.player2RoundsWon++;
      } else if (p2.health <= 0) {
          newState.roundWinner = 1;
          newState.player1RoundsWon++;
      } else if (newState.timer <= 0) { // Timer out
          if (p1.health < p2.health) {
              newState.roundWinner = 2;
              newState.player2RoundsWon++;
          } else if (p2.health < p1.health) {
              newState.roundWinner = 1;
              newState.player1RoundsWon++;
          } else {
              newState.roundWinner = null; // Draw
          }
      }
  }

  return newState;
}
