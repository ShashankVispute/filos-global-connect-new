import { useState } from "react";
import { Heart, MessageCircle, UserPlus, Gift, TrendingUp } from "lucide-react";
import Header from "@/components/layout/Header";

const Activity = () => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = [
    { id: "all", label: "All" },
    { id: "following", label: "Following" },
    { id: "coins", label: "Coins" },
  ];

  const activities = [
    {
      id: "1",
      type: "like",
      user: {
        username: "arjun_mumbai",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
      },
      content: "liked your post",
      postImage: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=100&h=100&fit=crop",
      timestamp: "2m",
      isNew: true
    },
    {
      id: "2", 
      type: "comment",
      user: {
        username: "diya_bangalore",
        avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face"
      },
      content: "commented: \"Amazing shot! 🔥\"",
      postImage: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=100&h=100&fit=crop",
      timestamp: "5m",
      isNew: true
    },
    {
      id: "3",
      type: "follow",
      user: {
        username: "raj_kolkata",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face"
      },
      content: "started following you",
      timestamp: "1h",
      isNew: false
    },
    {
      id: "4",
      type: "coins",
      user: {
        username: "filos_system",
        avatar: "💰"
      },
      content: "You earned 50 Filos Coins for reaching 100 likes!",
      timestamp: "2h",
      isNew: false,
      coins: 50
    },
    {
      id: "5",
      type: "trending",
      user: {
        username: "filos_system", 
        avatar: "🔥"
      },
      content: "Your post is trending in Delhi! 🎉",
      postImage: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=100&h=100&fit=crop",
      timestamp: "4h",
      isNew: false
    }
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "like": return <Heart size={16} className="text-red-500" />;
      case "comment": return <MessageCircle size={16} className="text-blue-500" />;
      case "follow": return <UserPlus size={16} className="text-green-500" />;
      case "coins": return <Gift size={16} className="text-gold" />;
      case "trending": return <TrendingUp size={16} className="text-primary" />;
      default: return null;
    }
  };

  const filteredActivities = activeTab === "all" 
    ? activities 
    : activeTab === "following"
    ? activities.filter(activity => activity.type !== "coins" && activity.type !== "trending")
    : activities.filter(activity => activity.type === "coins");

  return (
    <div className="min-h-screen bg-background">
      <Header title="Activity" showNotifications={false} showGlobal={false} />
      
      <div className="pb-20 max-w-md mx-auto">
        {/* Tabs */}
        <div className="flex border-b border-border bg-card">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                  isActive 
                    ? "border-primary text-primary" 
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Activity List */}
        <div className="px-4 py-4">
          {filteredActivities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Heart size={24} className="text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No activity yet</h3>
              <p className="text-sm text-muted-foreground text-center">
                Activity from your posts and interactions will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredActivities.map((activity) => (
                <div
                  key={activity.id}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-all hover:bg-muted/50 ${
                    activity.isNew ? "bg-primary/5 border border-primary/20" : "bg-card"
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    {typeof activity.user.avatar === "string" && activity.user.avatar.startsWith("http") ? (
                      <img
                        src={activity.user.avatar}
                        alt={activity.user.username}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center text-lg">
                        {activity.user.avatar}
                      </div>
                    )}
                    
                    {/* Activity type indicator */}
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-background rounded-full flex items-center justify-center border border-border">
                      {getActivityIcon(activity.type)}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <div className="flex-1">
                        <p className="text-sm text-foreground">
                          <span className="font-semibold">{activity.user.username}</span>{" "}
                          {activity.content}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">{activity.timestamp}</span>
                          {activity.isNew && (
                            <span className="w-2 h-2 bg-primary rounded-full"></span>
                          )}
                          {activity.coins && (
                            <span className="text-xs bg-gold/20 text-gold px-2 py-0.5 rounded-full font-medium">
                              +{activity.coins} coins
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Post thumbnail */}
                      {activity.postImage && (
                        <img
                          src={activity.postImage}
                          alt="Post"
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        {activeTab === "coins" && (
          <div className="px-4 mt-6">
            <div className="bg-gradient-cultural p-4 rounded-xl text-primary-foreground">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Your Filos Coins</h3>
                <span className="text-2xl">💰</span>
              </div>
              <div className="text-2xl font-bold mb-1">2,750 coins</div>
              <p className="text-sm opacity-90 mb-3">
                Keep engaging to earn more coins and unlock rewards!
              </p>
              <button className="w-full py-2 bg-white/20 rounded-lg font-medium hover:bg-white/30 transition-colors">
                View Rewards Store
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Activity;