
import React, { useState, useEffect, useCallback } from 'react';
import type { ControlMapping } from '../types';

interface OptionsScreenProps {
  p1Controls: ControlMapping;
  p2Controls: ControlMapping;
  setP1Controls: React.Dispatch<React.SetStateAction<ControlMapping>>;
  setP2Controls: React.Dispatch<React.SetStateAction<ControlMapping>>;
  onBack: () => void;
}

type ControlKeys = keyof ControlMapping;

const OptionsScreen: React.FC<OptionsScreenProps> = ({
  p1Controls,
  p2Controls,
  setP1Controls,
  setP2Controls,
  onBack,
}) => {
  const [listeningFor, setListeningFor] = useState<{ player: 1 | 2; control: ControlKeys } | null>(null);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (listeningFor) {
      const { player, control } = listeningFor;
      const newKey = e.key;
      
      if (player === 1) {
        setP1Controls(prev => ({ ...prev, [control]: newKey }));
      } else {
        setP2Controls(prev => ({ ...prev, [control]: newKey }));
      }
      setListeningFor(null);
      e.preventDefault();
    }
  }, [listeningFor, setP1Controls, setP2Controls]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const renderControlRow = (player: 1 | 2, control: ControlKeys, currentKey: string) => {
    const isListening = listeningFor?.player === player && listeningFor?.control === control;
    return (
      <div key={`${player}-${control}`} className="flex justify-between items-center bg-gray-700 p-2 rounded">
        <span className="capitalize font-semibold">{control}</span>
        <button
          onClick={() => setListeningFor({ player, control })}
          className={`w-32 text-center py-1 rounded ${isListening ? 'bg-yellow-500 animate-pulse' : 'bg-gray-800 hover:bg-gray-600'}`}
        >
          {isListening ? 'Press a key...' : currentKey}
        </button>
      </div>
    );
  };

  return (
    <div className="w-full max-w-4xl bg-gray-800/70 backdrop-blur-md p-8 rounded-lg shadow-2xl">
      <h2 className="text-4xl font-bold mb-6 text-center">Controls</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-2xl font-semibold mb-4 text-red-500">Player 1</h3>
          <div className="space-y-3">
            {Object.keys(p1Controls).map(key =>
              renderControlRow(1, key as ControlKeys, p1Controls[key as ControlKeys])
            )}
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-semibold mb-4 text-blue-500">Player 2</h3>
          <div className="space-y-3">
            {Object.keys(p2Controls).map(key =>
              renderControlRow(2, key as ControlKeys, p2Controls[key as ControlKeys])
            )}
          </div>
        </div>
      </div>
      <div className="text-center mt-8">
        <button
          onClick={onBack}
          className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-3 px-8 rounded-md text-xl transition-transform transform hover:scale-105"
        >
          Back
        </button>
      </div>
    </div>
  );
};

export default OptionsScreen;
