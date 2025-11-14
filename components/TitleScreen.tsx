import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  onOptions: () => void;
}

const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onOptions }) => {
  return (
    <div className="text-center bg-gray-800/50 backdrop-blur-sm p-12 rounded-lg shadow-2xl">
      <h1 className="text-8xl font-extrabold text-red-500 tracking-tighter" style={{ fontFamily: '"Arial Black", Gadget, sans-serif' }}>
        OFFICE RAGE
      </h1>
      <p className="text-gray-300 mt-2 mb-10 text-xl">The cubicles can't contain this conflict.</p>
      <div className="space-y-4">
        <button
          onClick={onStart}
          className="w-64 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-md text-2xl transition-transform transform hover:scale-105"
        >
          Start Match
        </button>
        <button
          onClick={onOptions}
          className="w-64 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-md text-2xl transition-transform transform hover:scale-105"
        >
          Options
        </button>
      </div>
      <p className="text-sm text-gray-500 mt-12">
        P1: WASD+G (Attack), F (Pickup) | P2: Arrows+L (Attack), K (Pickup)
      </p>
    </div>
  );
};

export default TitleScreen;