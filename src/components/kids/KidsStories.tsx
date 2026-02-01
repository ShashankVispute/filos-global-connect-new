import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Story {
  id: string;
  title: string;
  emoji: string;
  color: string;
  pages: { text: string; emoji: string }[];
}

const stories: Story[] = [
  {
    id: 'bunny',
    title: 'The Happy Bunny',
    emoji: '🐰',
    color: 'from-pink-400 to-rose-500',
    pages: [
      { text: 'Once upon a time, there was a little bunny named Fluffy.', emoji: '🐰' },
      { text: 'Fluffy loved to hop around the garden every morning.', emoji: '🌷' },
      { text: 'One day, Fluffy found a beautiful rainbow in the sky!', emoji: '🌈' },
      { text: 'Fluffy made many friends under the rainbow.', emoji: '🦋' },
      { text: 'And they all lived happily ever after! The End.', emoji: '✨' },
    ],
  },
  {
    id: 'star',
    title: 'The Little Star',
    emoji: '⭐',
    color: 'from-yellow-400 to-amber-500',
    pages: [
      { text: 'High up in the night sky, there lived a tiny star.', emoji: '⭐' },
      { text: 'The little star wanted to shine brighter than ever!', emoji: '✨' },
      { text: 'She practiced glowing every night.', emoji: '🌙' },
      { text: 'Soon, she became the brightest star in the sky!', emoji: '🌟' },
      { text: 'All the other stars cheered for her! The End.', emoji: '🎉' },
    ],
  },
  {
    id: 'dragon',
    title: 'The Friendly Dragon',
    emoji: '🐉',
    color: 'from-green-400 to-emerald-500',
    pages: [
      { text: 'In a cave by the mountains, lived a small dragon.', emoji: '🐉' },
      { text: 'The dragon was very shy and had no friends.', emoji: '😢' },
      { text: 'One day, a kind princess came to visit.', emoji: '👸' },
      { text: 'They became the best of friends!', emoji: '💖' },
      { text: 'The dragon was never lonely again! The End.', emoji: '🎊' },
    ],
  },
  {
    id: 'ocean',
    title: 'Under the Sea',
    emoji: '🐠',
    color: 'from-blue-400 to-cyan-500',
    pages: [
      { text: 'Deep in the ocean, a little fish named Bubbles swam.', emoji: '🐠' },
      { text: 'Bubbles loved exploring coral reefs.', emoji: '🪸' },
      { text: 'One day, Bubbles met a friendly octopus.', emoji: '🐙' },
      { text: 'Together they found hidden treasure!', emoji: '💎' },
      { text: 'They shared the treasure with all their friends! The End.', emoji: '🎁' },
    ],
  },
];

const StoryReader = ({ story, onBack }: { story: Story; onBack: () => void }) => {
  const [currentPage, setCurrentPage] = useState(0);

  const nextPage = () => {
    if (currentPage < story.pages.length - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const page = story.pages[currentPage];

  return (
    <div className="p-4 space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <Button onClick={onBack} variant="outline" className="rounded-full">
          ← Back
        </Button>
        <span className="text-sm font-medium text-muted-foreground">
          Page {currentPage + 1} of {story.pages.length}
        </span>
      </div>

      <div className={cn(
        "flex-1 rounded-3xl p-6 flex flex-col items-center justify-center text-white bg-gradient-to-br",
        story.color
      )}>
        <span className="text-8xl mb-6 animate-bounce">{page.emoji}</span>
        <p className="text-xl text-center font-medium leading-relaxed max-w-sm">
          {page.text}
        </p>
      </div>

      {/* Page Dots */}
      <div className="flex justify-center gap-2">
        {story.pages.map((_, idx) => (
          <div
            key={idx}
            className={cn(
              "w-3 h-3 rounded-full transition-all duration-300",
              idx === currentPage 
                ? "bg-primary scale-125" 
                : "bg-gray-300"
            )}
          />
        ))}
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center gap-4">
        <Button
          onClick={prevPage}
          disabled={currentPage === 0}
          variant="outline"
          size="lg"
          className="rounded-full flex-1"
        >
          <ChevronLeft size={24} />
          Previous
        </Button>
        <Button
          onClick={nextPage}
          disabled={currentPage === story.pages.length - 1}
          size="lg"
          className={cn(
            "rounded-full flex-1 bg-gradient-to-r",
            story.color
          )}
        >
          {currentPage === story.pages.length - 1 ? 'The End! 🎉' : 'Next'}
          {currentPage !== story.pages.length - 1 && <ChevronRight size={24} />}
        </Button>
      </div>
    </div>
  );
};

const KidsStories = () => {
  const [activeStory, setActiveStory] = useState<Story | null>(null);

  if (activeStory) {
    return <StoryReader story={activeStory} onBack={() => setActiveStory(null)} />;
  }

  return (
    <div className="p-4 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground">📖 Story Time!</h2>
        <p className="text-muted-foreground">Choose a magical story to read</p>
      </div>
      
      <div className="space-y-4">
        {stories.map((story) => (
          <button
            key={story.id}
            onClick={() => setActiveStory(story)}
            className={cn(
              "w-full p-5 rounded-3xl bg-gradient-to-r text-white shadow-lg",
              "transform hover:scale-[1.02] transition-all duration-300",
              "flex items-center gap-4",
              story.color
            )}
          >
            <span className="text-5xl">{story.emoji}</span>
            <div className="text-left flex-1">
              <span className="font-bold text-xl block">{story.title}</span>
              <span className="text-sm text-white/80">{story.pages.length} pages</span>
            </div>
            <span className="text-3xl">📖</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default KidsStories;
