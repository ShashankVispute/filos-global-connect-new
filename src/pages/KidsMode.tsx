import { useState } from "react";
import { useKidsMode } from "@/contexts/KidsModeContext";
import KidsHeader from "@/components/kids/KidsHeader";
import KidsGames from "@/components/kids/KidsGames";
import KidsCreative from "@/components/kids/KidsCreative";
import KidsEducational from "@/components/kids/KidsEducational";
import KidsStories from "@/components/kids/KidsStories";
import KidsNavigation from "@/components/kids/KidsNavigation";
import ExitKidsModeModal from "@/components/kids/ExitKidsModeModal";

const KidsMode = () => {
  const [activeSection, setActiveSection] = useState("games");
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const { isScreenTimeLimitReached, settings } = useKidsMode();

  const renderContent = () => {
    if (isScreenTimeLimitReached) {
      return (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center space-y-4">
            <div className="text-6xl">⏰</div>
            <h2 className="text-2xl font-bold text-foreground">Time's Up!</h2>
            <p className="text-muted-foreground">
              You've reached your {settings.screenTimeLimit} minute limit for today.
            </p>
            <p className="text-sm text-muted-foreground">
              Come back tomorrow for more fun!
            </p>
          </div>
        </div>
      );
    }

    switch (activeSection) {
      case "games":
        return <KidsGames />;
      case "creative":
        return <KidsCreative />;
      case "learn":
        return <KidsEducational />;
      case "stories":
        return <KidsStories />;
      default:
        return <KidsGames />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-100 via-pink-50 to-blue-100 dark:from-purple-900/20 dark:via-pink-900/10 dark:to-blue-900/20 flex flex-col">
      <KidsHeader onExitRequest={() => setExitModalOpen(true)} />
      
      <main className="flex-1 overflow-y-auto pb-24">
        {renderContent()}
      </main>

      <KidsNavigation 
        activeSection={activeSection} 
        onSectionChange={setActiveSection} 
      />

      <ExitKidsModeModal 
        open={exitModalOpen} 
        onOpenChange={setExitModalOpen} 
      />
    </div>
  );
};

export default KidsMode;
