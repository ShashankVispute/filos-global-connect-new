import { useState } from "react";
import MobileNavigation from "@/components/layout/MobileNavigation";
import Home from "./Home";
import Clips from "./Clips";
import Thoughts from "./Thoughts";
import Snap from "./Snap";
import Profile from "./Profile";

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");

  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <Home />;
      case "clips":
        return <Clips />;
      case "thoughts":
        return <Thoughts />;
      case "snap":
        return <Snap />;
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
