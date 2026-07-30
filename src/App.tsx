import { Stage } from './ui/Stage';
import { useGame } from './game/useGame';
import { TitleScreen } from './screens/TitleScreen';
import { PrologueScreen } from './screens/PrologueScreen';
import { ChartScreen } from './screens/ChartScreen';
import { IslandScreen } from './screens/IslandScreen';
import './styles/screens.css';

export default function App() {
  const game = useGame();

  return (
    <Stage>
      {game.screen.kind === 'title' && (
        <TitleScreen
          save={game.save}
          onStart={game.startNew}
          onContinue={game.continueGame}
          onReset={game.resetGame}
        />
      )}
      {game.screen.kind === 'prologue' && <PrologueScreen onDone={game.continueGame} />}
      {game.screen.kind === 'chart' && game.save && (
        <ChartScreen
          playerName={game.save.playerName}
          progress={game.save.progress}
          onSailIn={game.sailIn}
        />
      )}
      {game.screen.kind === 'island' && game.run && game.save && (
        <IslandScreen
          run={game.run}
          onStopComplete={game.completeStop}
          onLoadUpAgain={game.loadUpAgain}
          onBackToChart={game.backToChart}
        />
      )}
    </Stage>
  );
}
