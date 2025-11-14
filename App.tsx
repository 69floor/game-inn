
import React, { useState, useCallback } from 'react';
import { GameScreen, ControlMapping } from './types';
import { DEFAULT_P1_CONTROLS, DEFAULT_P2_CONTROLS } from './constants';
import Game from './components/Game';
import TitleScreen from './components/TitleScreen';
import OptionsScreen from './components/OptionsScreen';

const App: React.FC = () => {
  const [screen, setScreen] = useState<GameScreen>('title');
  const [p1Controls, setP1Controls] = useState<ControlMapping>(DEFAULT_P1_CONTROLS);
  const [p2Controls, setP2Controls] = useState<ControlMapping>(DEFAULT_P2_CONTROLS);

  const startGame = useCallback(() => setScreen('game'), []);
  const showOptions = useCallback(() => setScreen('options'), []);
  const showTitle = useCallback(() => setScreen('title'), []);

  const renderScreen = () => {
    switch (screen) {
      case 'title':
        return <TitleScreen onStart={startGame} onOptions={showOptions} />;
      case 'options':
        return (
          <OptionsScreen
            p1Controls={p1Controls}
            p2Controls={p2Controls}
            setP1Controls={setP1Controls}
            setP2Controls={setP2Controls}
            onBack={showTitle}
          />
        );
      case 'game':
        return <Game p1Controls={p1Controls} p2Controls={p2Controls} onExit={showTitle} />;
      default:
        return <TitleScreen onStart={startGame} onOptions={showOptions} />;
    }
  };

  return (
    <div className="w-full h-full bg-gray-900 text-white flex items-center justify-center font-sans">
      {renderScreen()}
    </div>
  );
};

export default App;
