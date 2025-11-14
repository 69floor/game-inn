
import React from 'react';
import type { GameState } from '../types';
import { PLAYER_MAX_HEALTH, PLAYER_MAX_METER } from '../constants';

interface HUDProps {
  gameState: GameState;
  onExit: () => void;
}

const HealthBar: React.FC<{ health: number; reverse?: boolean }> = ({ health, reverse = false }) => {
  const widthPercentage = (health / PLAYER_MAX_HEALTH) * 100;
  return (
    <div className={`h-12 bg-gray-700 border-4 border-gray-900/50 rounded-md overflow-hidden ${reverse ? 'flex justify-end' : ''}`}>
      <div
        className="h-full bg-gradient-to-r from-yellow-400 to-red-600 transition-all duration-200 ease-out"
        style={{ width: `${widthPercentage}%` }}
      />
    </div>
  );
};

const MeterBar: React.FC<{ meter: number; reverse?: boolean }> = ({ meter, reverse = false }) => {
    const segments = Math.floor(meter / (PLAYER_MAX_METER/3));
    return (
        <div className={`flex gap-1 mt-1 ${reverse ? 'flex-row-reverse' : ''}`}>
            {[...Array(3)].map((_, i) => (
                <div key={i} className={`h-4 w-1/3 rounded-sm ${i < segments ? 'bg-cyan-400' : 'bg-gray-600'}`}/>
            ))}
        </div>
    )
}

const HUD: React.FC<HUDProps> = ({ gameState, onExit }) => {
    const { players, timer, roundOver, roundWinner } = gameState;
    const p1 = players[0];
    const p2 = players[1];

  return (
    <div className="absolute top-0 left-0 w-full h-full p-8 pointer-events-none text-white font-bold" style={{ fontFamily: '"Arial Black", Gadget, sans-serif' }}>
        {roundOver && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
                <h2 className="text-8xl text-yellow-400 animate-pulse">
                    {roundWinner ? `PLAYER ${roundWinner} WINS` : "DRAW"}
                </h2>
            </div>
        )}

      <div className="flex justify-between items-start">
        {/* Player 1 Info */}
        <div className="w-2/5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 bg-red-600 rounded-full border-4 border-gray-900/50 flex items-center justify-center text-4xl">P1</div>
            <div>
              <h2 className="text-2xl drop-shadow-lg">{p1.character.name}</h2>
              <HealthBar health={p1.health} />
              <MeterBar meter={p1.meter} />
            </div>
          </div>
        </div>

        {/* Center Info */}
        <div className="text-center">
            <div className="text-7xl drop-shadow-2xl">{Math.ceil(timer)}</div>
            <div className="flex justify-center gap-2 mt-2">
                {[...Array(gameState.player1RoundsWon)].map((_,i) => <div key={i} className="w-4 h-4 bg-red-500 rounded-full" />)}
            </div>
        </div>

        {/* Player 2 Info */}
        <div className="w-2/5">
          <div className="flex items-center gap-4 flex-row-reverse">
            <div className="w-20 h-20 bg-blue-600 rounded-full border-4 border-gray-900/50 flex items-center justify-center text-4xl">P2</div>
            <div className='flex-grow'>
              <h2 className="text-2xl drop-shadow-lg text-right">{p2.character.name}</h2>
              <HealthBar health={p2.health} reverse />
              <MeterBar meter={p2.meter} reverse />
            </div>
          </div>
           <div className="flex justify-end gap-2 mt-2">
                {[...Array(gameState.player2RoundsWon)].map((_,i) => <div key={i} className="w-4 h-4 bg-blue-500 rounded-full" />)}
            </div>
        </div>
      </div>
      
       <button onClick={onExit} className="absolute top-5 left-5 text-sm bg-gray-800/50 px-3 py-1 rounded pointer-events-auto hover:bg-gray-700">
            Exit
       </button>
    </div>
  );
};

export default HUD;
