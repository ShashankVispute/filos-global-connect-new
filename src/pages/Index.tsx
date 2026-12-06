import { useState } from "react";
import MobileNavigation from "@/components/layout/MobileNavigation";
import Home from "./Home";
import Clips from "./Clips";
import ChatModal from "@/components/home/ChatModal";
import Post from "./Post";
import Profile from "./Profile";
import KidsMode from "./KidsMode";
import { useKidsMode } from "@/contexts/KidsModeContext";

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");
  const { isKidsModeActive } = useKidsMode();

  // If Kids Mode is active, show Kids Mode screen
  if (isKidsModeActive) {
    return <KidsMode />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <Home />;
      case "clips":
        return <Clips />;
      case "chats":
        return <ChatModal open={true} onOpenChange={() => {}} embedded />;
      case "post":
        return <Post />;
      case "profile":
        return <Profile />;
      default:
        return <Home />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {renderContent()}
      <MobileNavigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;
