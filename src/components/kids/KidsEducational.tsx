import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Lesson {
  id: string;
  title: string;
  emoji: string;
  color: string;
  category: string;
}

const lessons: Lesson[] = [
  { id: 'abc', title: 'Learn ABCs', emoji: '🔤', color: 'from-red-400 to-pink-500', category: 'Letters' },
  { id: 'numbers', title: 'Numbers 1-10', emoji: '🔢', color: 'from-blue-400 to-cyan-500', category: 'Math' },
  { id: 'animals', title: 'Animal Names', emoji: '🦁', color: 'from-amber-400 to-yellow-500', category: 'Nature' },
  { id: 'colors', title: 'Learn Colors', emoji: '🌈', color: 'from-purple-400 to-pink-500', category: 'Art' },
  { id: 'shapes', title: 'Fun Shapes', emoji: '🔷', color: 'from-green-400 to-teal-500', category: 'Math' },
  { id: 'fruits', title: 'Yummy Fruits', emoji: '🍎', color: 'from-red-400 to-orange-500', category: 'Food' },
];

// ABC Lesson Component
const ABCLesson = ({ onBack }: { onBack: () => void }) => {
  const { toast } = useToast();
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);

  const letterExamples: Record<string, { word: string; emoji: string }> = {
    'A': { word: 'Apple', emoji: '🍎' },
    'B': { word: 'Ball', emoji: '⚽' },
    'C': { word: 'Cat', emoji: '🐱' },
    'D': { word: 'Dog', emoji: '🐶' },
    'E': { word: 'Elephant', emoji: '🐘' },
    'F': { word: 'Fish', emoji: '🐟' },
    'G': { word: 'Grapes', emoji: '🍇' },
    'H': { word: 'House', emoji: '🏠' },
    'I': { word: 'Ice Cream', emoji: '🍦' },
    'J': { word: 'Juice', emoji: '🧃' },
    'K': { word: 'Kite', emoji: '🪁' },
    'L': { word: 'Lion', emoji: '🦁' },
    'M': { word: 'Moon', emoji: '🌙' },
    'N': { word: 'Nose', emoji: '👃' },
    'O': { word: 'Orange', emoji: '🍊' },
    'P': { word: 'Penguin', emoji: '🐧' },
    'Q': { word: 'Queen', emoji: '👑' },
    'R': { word: 'Rainbow', emoji: '🌈' },
    'S': { word: 'Sun', emoji: '☀️' },
    'T': { word: 'Tree', emoji: '🌳' },
    'U': { word: 'Umbrella', emoji: '☂️' },
    'V': { word: 'Violin', emoji: '🎻' },
    'W': { word: 'Watermelon', emoji: '🍉' },
    'X': { word: 'Xylophone', emoji: '🎵' },
    'Y': { word: 'Yo-Yo', emoji: '🪀' },
    'Z': { word: 'Zebra', emoji: '🦓' },
  };

  const handleLetterClick = (letter: string) => {
    setSelectedLetter(letter);
    const example = letterExamples[letter];
    toast({
      title: `${letter} is for ${example.word}! ${example.emoji}`,
      description: `Great job learning the letter ${letter}!`,
    });
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Button onClick={onBack} variant="outline" className="rounded-full">
          ← Back
        </Button>
        <h2 className="text-xl font-bold">🔤 Learn ABCs</h2>
      </div>

      {selectedLetter && (
        <div className="text-center p-6 bg-white/70 rounded-3xl animate-fade-in">
          <span className="text-8xl font-bold text-primary">{selectedLetter}</span>
          <p className="text-2xl mt-2">
            {letterExamples[selectedLetter].emoji} {letterExamples[selectedLetter].word}
          </p>
        </div>
      )}
      
      <div className="grid grid-cols-6 gap-2">
        {alphabet.map((letter) => (
          <button
            key={letter}
            onClick={() => handleLetterClick(letter)}
            className={cn(
              "aspect-square rounded-xl text-2xl font-bold transition-all duration-300",
              "bg-gradient-to-br from-blue-400 to-purple-500 text-white",
              "hover:scale-110 hover:shadow-lg",
              selectedLetter === letter && "ring-4 ring-yellow-400"
            )}
          >
            {letter}
          </button>
        ))}
      </div>
    </div>
  );
};

// Colors Lesson
const ColorsLesson = ({ onBack }: { onBack: () => void }) => {
  const { toast } = useToast();
  const colorList = [
    { name: 'Red', color: '#FF6B6B', emoji: '🍎' },
    { name: 'Orange', color: '#FF9F43', emoji: '🍊' },
    { name: 'Yellow', color: '#FECA57', emoji: '🌟' },
    { name: 'Green', color: '#10AC84', emoji: '🌿' },
    { name: 'Blue', color: '#54A0FF', emoji: '🌊' },
    { name: 'Purple', color: '#9B59B6', emoji: '🍇' },
    { name: 'Pink', color: '#FF6B9D', emoji: '🌸' },
    { name: 'Brown', color: '#8B4513', emoji: '🐻' },
  ];

  const [selectedColor, setSelectedColor] = useState<typeof colorList[0] | null>(null);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Button onClick={onBack} variant="outline" className="rounded-full">
          ← Back
        </Button>
        <h2 className="text-xl font-bold">🌈 Learn Colors</h2>
      </div>

      {selectedColor && (
        <div 
          className="text-center p-6 rounded-3xl animate-fade-in text-white"
          style={{ backgroundColor: selectedColor.color }}
        >
          <span className="text-6xl">{selectedColor.emoji}</span>
          <p className="text-3xl font-bold mt-2">{selectedColor.name}</p>
        </div>
      )}
      
      <div className="grid grid-cols-4 gap-3">
        {colorList.map((item) => (
          <button
            key={item.name}
            onClick={() => {
              setSelectedColor(item);
              toast({
                title: `This is ${item.name}! ${item.emoji}`,
                description: `Great job learning colors!`,
              });
            }}
            className="aspect-square rounded-2xl transition-all duration-300 hover:scale-110 shadow-lg"
            style={{ backgroundColor: item.color }}
          />
        ))}
      </div>
    </div>
  );
};

const KidsEducational = () => {
  const { toast } = useToast();
  const [activeLesson, setActiveLesson] = useState<string | null>(null);

  const handleStartLesson = (lessonId: string) => {
    if (lessonId === 'abc' || lessonId === 'colors') {
      setActiveLesson(lessonId);
    } else {
      toast({
        title: `${lessons.find(l => l.id === lessonId)?.emoji} Coming Soon!`,
        description: "This lesson will be available soon!",
      });
    }
  };

  if (activeLesson === 'abc') {
    return <ABCLesson onBack={() => setActiveLesson(null)} />;
  }

  if (activeLesson === 'colors') {
    return <ColorsLesson onBack={() => setActiveLesson(null)} />;
  }

  return (
    <div className="p-4 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground">📚 Learn & Grow!</h2>
        <p className="text-muted-foreground">Fun lessons for curious minds</p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        {lessons.map((lesson) => (
          <button
            key={lesson.id}
            onClick={() => handleStartLesson(lesson.id)}
            className={cn(
              "p-5 rounded-3xl bg-gradient-to-br text-white shadow-lg",
              "transform hover:scale-105 transition-all duration-300",
              "flex flex-col items-center gap-2",
              lesson.color
            )}
          >
            <span className="text-4xl">{lesson.emoji}</span>
            <span className="font-bold">{lesson.title}</span>
            <span className="text-xs text-white/80 bg-white/20 px-2 py-0.5 rounded-full">
              {lesson.category}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default KidsEducational;
