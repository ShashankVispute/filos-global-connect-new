import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const colors = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F1948A', '#82E0AA'
];

const KidsCreative = () => {
  const { toast } = useToast();
  const [selectedColor, setSelectedColor] = useState(colors[0]);
  const [drawing, setDrawing] = useState<{ x: number; y: number; color: string }[]>([]);
  const [stickers, setStickers] = useState<{ x: number; y: number; emoji: string }[]>([]);
  const [activeTab, setActiveTab] = useState<'draw' | 'stickers'>('draw');

  const stickerOptions = ['⭐', '🌈', '🦋', '🌸', '🐶', '🐱', '🦄', '🎈', '🌟', '💖', '🌺', '🍎'];
  const [selectedSticker, setSelectedSticker] = useState(stickerOptions[0]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (activeTab === 'draw') {
      setDrawing([...drawing, { x, y, color: selectedColor }]);
    } else {
      setStickers([...stickers, { x, y, emoji: selectedSticker }]);
    }
  };

  const clearCanvas = () => {
    setDrawing([]);
    setStickers([]);
    toast({
      title: "🧹 Canvas Cleared!",
      description: "Start a new masterpiece!",
    });
  };

  const saveArtwork = () => {
    toast({
      title: "🎨 Artwork Saved!",
      description: "Your masterpiece has been saved!",
    });
  };

  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground">🎨 Create Art!</h2>
        <p className="text-muted-foreground">Express your creativity</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 justify-center">
        <Button
          onClick={() => setActiveTab('draw')}
          className={cn(
            "rounded-full",
            activeTab === 'draw' 
              ? "bg-gradient-to-r from-pink-400 to-rose-500" 
              : "bg-gray-200 text-gray-700"
          )}
        >
          🖌️ Draw
        </Button>
        <Button
          onClick={() => setActiveTab('stickers')}
          className={cn(
            "rounded-full",
            activeTab === 'stickers' 
              ? "bg-gradient-to-r from-purple-400 to-violet-500" 
              : "bg-gray-200 text-gray-700"
          )}
        >
          ⭐ Stickers
        </Button>
      </div>

      {/* Color/Sticker Palette */}
      <div className="flex flex-wrap gap-2 justify-center p-3 bg-white/50 rounded-2xl">
        {activeTab === 'draw' ? (
          colors.map((color) => (
            <button
              key={color}
              onClick={() => setSelectedColor(color)}
              className={cn(
                "w-10 h-10 rounded-full transition-all duration-200",
                selectedColor === color ? "ring-4 ring-offset-2 ring-gray-400 scale-110" : ""
              )}
              style={{ backgroundColor: color }}
            />
          ))
        ) : (
          stickerOptions.map((sticker) => (
            <button
              key={sticker}
              onClick={() => setSelectedSticker(sticker)}
              className={cn(
                "w-10 h-10 text-2xl rounded-full bg-white transition-all duration-200",
                selectedSticker === sticker ? "ring-4 ring-offset-2 ring-purple-400 scale-110" : ""
              )}
            >
              {sticker}
            </button>
          ))
        )}
      </div>

      {/* Canvas */}
      <div
        onClick={handleCanvasClick}
        className="relative w-full h-80 bg-white rounded-3xl shadow-lg cursor-crosshair overflow-hidden"
      >
        {/* Draw dots */}
        {drawing.map((dot, i) => (
          <div
            key={`dot-${i}`}
            className="absolute w-6 h-6 rounded-full -translate-x-1/2 -translate-y-1/2"
            style={{ 
              left: dot.x, 
              top: dot.y, 
              backgroundColor: dot.color,
            }}
          />
        ))}
        
        {/* Stickers */}
        {stickers.map((sticker, i) => (
          <div
            key={`sticker-${i}`}
            className="absolute text-3xl -translate-x-1/2 -translate-y-1/2"
            style={{ left: sticker.x, top: sticker.y }}
          >
            {sticker.emoji}
          </div>
        ))}

        {/* Empty state */}
        {drawing.length === 0 && stickers.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            <p className="text-lg">Tap to create! ✨</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 justify-center">
        <Button
          onClick={clearCanvas}
          variant="outline"
          className="rounded-full"
        >
          🧹 Clear
        </Button>
        <Button
          onClick={saveArtwork}
          className="rounded-full bg-gradient-to-r from-green-400 to-emerald-500"
        >
          💾 Save
        </Button>
      </div>
    </div>
  );
};

export default KidsCreative;
