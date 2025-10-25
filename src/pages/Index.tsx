import { useState } from "react";
import MobileNavigation from "@/components/layout/MobileNavigation";
import Home from "./Home";
import Clips from "./Clips";
import Thoughts from "./Thoughts";
import Post from "./Post";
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
