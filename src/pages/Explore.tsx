import { useState, useMemo } from "react";
import { Search, Filter, TrendingUp, MapPin, Users, Hash } from "lucide-react";
import Header from "@/components/layout/Header";
import { mockTrendingTopics, mockLanguages } from "@/data/mockData";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { isContentSafeForKids } from "@/utils/contentFilter";

const Explore = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("trending");
  const { isKidsModeActive } = useKidsMode();

  // Filter trending topics for kids mode
  const filteredTrendingTopics = useMemo(() => {
    if (!isKidsModeActive) return mockTrendingTopics;
    return mockTrendingTopics.filter(topic => isContentSafeForKids(topic.tag));
  }, [isKidsModeActive]);

  const filters = [
    { id: "trending", label: "Trending", icon: TrendingUp },
    { id: "location", label: "Location", icon: MapPin },
    { id: "people", label: "People", icon: Users },
    { id: "hashtags", label: "Hashtags", icon: Hash },
  ];

  const exploreGrid = [
    "https://images.unsplash.com/photo-1519904981063-b0cf448d479e?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1542391481-52d4e84b2943?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=200&h=200&fit=crop",
    "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=200&h=200&fit=crop"
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header title="Explore" showGlobal={false} />
      
      <div className="px-4 py-4 pb-20 max-w-md mx-auto">
        {/* Search Bar */}
        <div className="relative mb-4">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search posts, people, places..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide">
          {filters.map((filter) => {
            const Icon = filter.icon;
            const isActive = activeFilter === filter.id;
            
            return (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                  isActive 
                    ? "bg-gradient-primary text-primary-foreground shadow-cultural" 
                    : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Icon size={14} />
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* Content based on active filter */}
        {activeFilter === "trending" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Trending in India</h2>
            <div className="space-y-3">
              {filteredTrendingTopics.map((topic, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-card rounded-xl border border-border hover:shadow-sm transition-all">
                  <div>
                    <div className="font-medium text-foreground">{topic.tag}</div>
                    <div className="text-sm text-muted-foreground">{topic.posts} posts</div>
                  </div>
                  <TrendingUp size={16} className="text-primary" />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeFilter === "location" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Popular Locations</h2>
            <div className="grid grid-cols-2 gap-3">
              {["Mumbai", "Delhi", "Bangalore", "Chennai", "Kolkata", "Jaipur"].map((city) => (
                <div key={city} className="relative aspect-square rounded-xl overflow-hidden">
                  <img 
                    src={`https://images.unsplash.com/photo-1${Math.floor(Math.random() * 1000000000)}?w=200&h=200&fit=crop`}
                    alt={city}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                    <div className="p-3 text-white">
                      <div className="font-semibold">{city}</div>
                      <div className="text-xs opacity-90">{Math.floor(Math.random() * 100)}K posts</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeFilter === "people" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Suggested for you</h2>
            <div className="space-y-3">
              {[
                { name: "Arjun Kapoor", username: "@arjun_creator", followers: "125K", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face" },
                { name: "Deepika Patel", username: "@deepika_art", followers: "89K", avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b5cc?w=150&h=150&fit=crop&crop=face" },
                { name: "Rahul Singh", username: "@rahul_travel", followers: "67K", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face" }
              ].map((person, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-card rounded-xl border border-border">
                  <div className="flex items-center gap-3">
                    <img src={person.avatar} alt={person.name} className="w-12 h-12 rounded-full" />
                    <div>
                      <div className="font-medium text-foreground">{person.name}</div>
                      <div className="text-sm text-muted-foreground">{person.username} • {person.followers} followers</div>
                    </div>
                  </div>
                  <button className="px-4 py-1.5 bg-gradient-primary text-primary-foreground rounded-full text-sm font-medium">
                    Follow
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeFilter === "hashtags" && (
          <div className="grid grid-cols-3 gap-1">
            {exploreGrid.map((imageUrl, index) => (
              <div key={index} className="aspect-square relative overflow-hidden rounded-lg">
                <img
                  src={imageUrl}
                  alt={`Explore ${index + 1}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors"></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Explore;