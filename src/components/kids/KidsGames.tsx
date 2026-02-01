import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Game {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description: string;
}

const games: Game[] = [
  { id: 'memory', name: 'Memory Match', emoji: '🧠', color: 'from-yellow-400 to-orange-500', description: 'Find matching pairs!' },
  { id: 'puzzle', name: 'Jigsaw Fun', emoji: '🧩', color: 'from-blue-400 to-purple-500', description: 'Complete the puzzle!' },
  { id: 'counting', name: 'Count Stars', emoji: '⭐', color: 'from-pink-400 to-red-500', description: 'Count and learn!' },
  { id: 'colors', name: 'Color Match', emoji: '🎨', color: 'from-green-400 to-teal-500', description: 'Match the colors!' },
  { id: 'animals', name: 'Animal Sounds', emoji: '🦁', color: 'from-amber-400 to-yellow-500', description: 'Learn animal sounds!' },
  { id: 'shapes', name: 'Shape Builder', emoji: '🔷', color: 'from-indigo-400 to-blue-500', description: 'Build with shapes!' },
];

// Simple Memory Game Component
const MemoryGame = ({ onBack }: { onBack: () => void }) => {
  const { toast } = useToast();
  const [cards, setCards] = useState(() => {
    const emojis = ['🌟', '🎈', '🌈', '🦋', '🌸', '🐶'];
    const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    return shuffled.map((emoji, index) => ({
      id: index,
      emoji,
      flipped: false,
      matched: false,
    }));
  });
  const [flippedCards, setFlippedCards] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const handleCardClick = (index: number) => {
    if (flippedCards.length === 2) return;
    if (cards[index].flipped || cards[index].matched) return;

    const newCards = [...cards];
    newCards[index].flipped = true;
    setCards(newCards);

    const newFlipped = [...flippedCards, index];
    setFlippedCards(newFlipped);

    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      const [first, second] = newFlipped;
      
      if (cards[first].emoji === cards[second].emoji) {
        setTimeout(() => {
          const matchedCards = [...cards];
          matchedCards[first].matched = true;
          matchedCards[second].matched = true;
          setCards(matchedCards);
          setFlippedCards([]);
          
          // Check if all matched
          if (matchedCards.every(c => c.matched)) {
            toast({
              title: "🎉 You Won!",
              description: `Amazing! You completed it in ${moves + 1} moves!`,
            });
          }
        }, 500);
      } else {
        setTimeout(() => {
          const resetCards = [...cards];
          resetCards[first].flipped = false;
          resetCards[second].flipped = false;
          setCards(resetCards);
          setFlippedCards([]);
        }, 1000);
      }
    }
  };

  const resetGame = () => {
    const emojis = ['🌟', '🎈', '🌈', '🦋', '🌸', '🐶'];
    const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    setCards(shuffled.map((emoji, index) => ({
      id: index,
      emoji,
      flipped: false,
      matched: false,
    })));
    setFlippedCards([]);
    setMoves(0);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Button onClick={onBack} variant="outline" className="rounded-full">
          ← Back
        </Button>
        <div className="text-lg font-bold">Moves: {moves}</div>
        <Button onClick={resetGame} className="rounded-full bg-gradient-to-r from-yellow-400 to-orange-500">
          🔄 Reset
        </Button>
      </div>
      
      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
        {cards.map((card, index) => (
          <button
            key={index}
            onClick={() => handleCardClick(index)}
            className={cn(
              "aspect-square rounded-2xl text-4xl flex items-center justify-center transition-all duration-300 transform",
              card.flipped || card.matched
                ? "bg-white shadow-lg scale-105"
                : "bg-gradient-to-br from-purple-400 to-pink-500 hover:scale-105"
            )}
          >
            {card.flipped || card.matched ? card.emoji : "❓"}
          </button>
        ))}
      </div>
    </div>
  );
};

// Counting Game Component
const CountingGame = ({ onBack }: { onBack: () => void }) => {
  const { toast } = useToast();
  const [count, setCount] = useState(() => Math.floor(Math.random() * 10) + 1);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const stars = Array(count).fill('⭐');
  const options = [count - 1, count, count + 1, count + 2].filter(n => n > 0).sort(() => Math.random() - 0.5).slice(0, 4);

  const handleAnswer = (answer: number) => {
    setSelectedAnswer(answer);
    if (answer === count) {
      setScore(s => s + 1);
      toast({
        title: "🎉 Correct!",
        description: "Great counting!",
      });
      setTimeout(() => {
        setCount(Math.floor(Math.random() * 10) + 1);
        setSelectedAnswer(null);
      }, 1000);
    } else {
      toast({
        title: "Try Again!",
        description: `That's not quite right. Count again!`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <Button onClick={onBack} variant="outline" className="rounded-full">
          ← Back
        </Button>
        <div className="text-lg font-bold bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-4 py-2 rounded-full">
          Score: {score}
        </div>
      </div>
      
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-bold text-foreground">How many stars? ⭐</h2>
        
        <div className="flex flex-wrap justify-center gap-2 p-6 bg-white/50 rounded-3xl min-h-[120px]">
          {stars.map((_, i) => (
            <span key={i} className="text-4xl animate-bounce" style={{ animationDelay: `${i * 0.1}s` }}>
              ⭐
            </span>
          ))}
        </div>
        
        <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto">
          {options.map((option) => (
            <button
              key={option}
              onClick={() => handleAnswer(option)}
              disabled={selectedAnswer !== null}
              className={cn(
                "text-3xl font-bold p-6 rounded-2xl transition-all duration-300",
                selectedAnswer === option
                  ? option === count
                    ? "bg-green-500 text-white scale-105"
                    : "bg-red-500 text-white"
                  : "bg-white shadow-lg hover:scale-105 hover:shadow-xl"
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const KidsGames = () => {
  const { toast } = useToast();
  const [activeGame, setActiveGame] = useState<string | null>(null);

  const handlePlayGame = (gameId: string) => {
    if (gameId === 'memory' || gameId === 'counting') {
      setActiveGame(gameId);
    } else {
      toast({
        title: `${games.find(g => g.id === gameId)?.emoji} Coming Soon!`,
        description: "This game will be available soon!",
      });
    }
  };

  if (activeGame === 'memory') {
    return <MemoryGame onBack={() => setActiveGame(null)} />;
  }

  if (activeGame === 'counting') {
    return <CountingGame onBack={() => setActiveGame(null)} />;
  }

  return (
    <div className="p-4 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground">🎮 Fun Games!</h2>
        <p className="text-muted-foreground">Choose a game to play</p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        {games.map((game) => (
          <button
            key={game.id}
            onClick={() => handlePlayGame(game.id)}
            className={cn(
              "p-6 rounded-3xl bg-gradient-to-br text-white shadow-lg",
              "transform hover:scale-105 transition-all duration-300",
              "flex flex-col items-center gap-2",
              game.color
            )}
          >
            <span className="text-5xl">{game.emoji}</span>
            <span className="font-bold text-lg">{game.name}</span>
            <span className="text-xs text-white/80">{game.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default KidsGames;
