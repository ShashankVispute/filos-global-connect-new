import { Shield, Star } from "lucide-react";
import filosLogo from "@/assets/filos-logo.png";
import { useKidsMode } from "@/contexts/KidsModeContext";

interface KidsHeaderProps {
  onExitRequest: () => void;
}

const KidsHeader = ({ onExitRequest }: KidsHeaderProps) => {
  const { settings } = useKidsMode();
  const remainingTime = Math.max(0, settings.screenTimeLimit - settings.screenTimeUsed);

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 shadow-lg">
      <div className="flex items-center justify-between px-4 py-3 max-w-md mx-auto">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img 
              src={filosLogo} 
              alt="Filos Kids" 
              className="w-10 h-10 rounded-xl shadow-lg"
            />
            <Star size={14} className="absolute -top-1 -right-1 text-yellow-300 fill-yellow-300" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white drop-shadow-md">
              Filos Kids 🌈
            </h1>
            <p className="text-xs text-white/80">Safe & Fun!</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Screen Time Indicator */}
          <div className="bg-white/20 rounded-full px-3 py-1 backdrop-blur-sm">
            <span className="text-sm text-white font-medium">
              ⏱️ {remainingTime}m left
            </span>
          </div>
          
          {/* Exit Button (Parent Only) */}
          <button 
            onClick={onExitRequest}
            className="p-2 bg-white/20 rounded-full backdrop-blur-sm hover:bg-white/30 transition-colors"
            title="Exit Kids Mode"
          >
            <Shield size={20} className="text-white" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default KidsHeader;
