import { useState } from "react";
import MobileNavigation from "@/components/layout/MobileNavigation";
import Home from "./Home";
import Explore from "./Explore";
import Create from "./Create";
import Activity from "./Activity";
import Profile from "./Profile";

const Index = () => {
  const [activeTab, setActiveTab] = useState("home");

  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <Home />;
      case "explore":
        return <Explore />;
      case "create":
        return <Create />;
      case "activity":
        return <Activity />;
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
