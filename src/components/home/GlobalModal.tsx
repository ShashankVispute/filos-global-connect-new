import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Globe, TrendingUp, MapPin, Users, Search, UserPlus, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { clipsApi } from "@/services/clipsApi";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface GlobalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GlobalModal = ({ open, onOpenChange }: GlobalModalProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const { profileId: currentProfileId } = useCurrentProfileId();
  const { toast } = useToast();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const getRank = (query: string, profile: { username: string; display_name: string; bio: string | null }) => {
    const username = profile.username.toLowerCase();
    const displayName = profile.display_name.toLowerCase();
    const bio = (profile.bio || "").toLowerCase();

    if (username === query) return 0;
    if (username.startsWith(query)) return 1;
    if (displayName.startsWith(query)) return 2;
    if (username.includes(query)) return 3;
    if (displayName.includes(query)) return 4;
    if (bio.includes(query)) return 5;
    return 6;
  };

  useEffect(() => {
    const runSearch = async () => {
      if (!debouncedQuery) {
        setSearchResults([]);
        return;
      }

      setSearching(true);
      const safeQuery = debouncedQuery.replace(/[,%]/g, " ");

      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url, bio")
        .or(
          `username.ilike.%${safeQuery}%,display_name.ilike.%${safeQuery}%,bio.ilike.%${safeQuery}%`
        )
        .limit(25);

      if (error) {
        setSearching(false);
        toast({
          title: "Search failed",
          description: "Could not fetch accounts right now.",
          variant: "destructive",
        });
        return;
      }

      const rows = data || [];
      const sorted = [...rows].sort((a: any, b: any) => {
        const rankA = getRank(safeQuery, a);
        const rankB = getRank(safeQuery, b);
        if (rankA !== rankB) return rankA - rankB;
        return a.username.localeCompare(b.username);
      });

      let following = new Set<string>();
      if (currentProfileId && sorted.length > 0) {
        const ids = sorted.map((p: any) => p.id).filter(Boolean);
        const followsRes = await (supabase as any)
          .from("profile_follows")
          .select("following_profile_id")
          .eq("follower_profile_id", currentProfileId)
          .in("following_profile_id", ids);

        following = new Set((followsRes.data || []).map((f: any) => f.following_profile_id));
      }

      setSearchResults(
        sorted.map((profile: any) => ({
          ...profile,
          isFollowing: following.has(profile.id),
        }))
      );
      setSearching(false);
    };

    runSearch();
  }, [currentProfileId, debouncedQuery, toast]);

  const toggleFollow = async (targetProfileId: string, isFollowing: boolean) => {
    if (!currentProfileId) {
      toast({ title: "Sign in required", description: "Please sign in to follow people." });
      return;
    }

    if (targetProfileId === currentProfileId) {
      return;
    }

    setSearchResults((prev) =>
      prev.map((row) => (row.id === targetProfileId ? { ...row, isFollowing: !isFollowing } : row))
    );

    try {
      await clipsApi.toggleFollow(currentProfileId, targetProfileId, isFollowing);
    } catch {
      setSearchResults((prev) =>
        prev.map((row) => (row.id === targetProfileId ? { ...row, isFollowing } : row))
      );
      toast({ title: "Action failed", description: "Could not update follow status.", variant: "destructive" });
    }
  };

  const openProfile = (username: string) => {
    onOpenChange(false);
    navigate(`/profile/${username}`);
  };

  const handleFeatureClick = (title: string) => {
    toast({
      title: `🌍 ${title}`,
      description: "This feature is coming soon!",
    });
  };

  const globalFeatures = [
    {
      id: '1',
      title: 'Trending Now',
      description: 'See what\'s popular worldwide',
      icon: TrendingUp,
      stats: '2.3M posts'
    },
    {
      id: '2',
      title: 'Nearby Stories',
      description: 'Discover content from your area',
      icon: MapPin,
      stats: '156 nearby'
    },
    {
      id: '3',
      title: 'Global Community',
      description: 'Connect with users worldwide',
      icon: Users,
      stats: '45M users'
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe size={20} />
            Global Search & Features
          </DialogTitle>
          <DialogDescription>
            Search user accounts and discover global content
          </DialogDescription>
        </DialogHeader>
        
        {/* Search Bar */}
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search users by username, name, or bio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Search Results */}
          {searchQuery && (
            <div>
              <h3 className="text-sm font-semibold mb-2">Search Results ({searchResults.length})</h3>
              {searching ? (
                <p className="text-sm text-muted-foreground text-center py-4">Searching...</p>
              ) : searchResults.length > 0 ? (
                <div className="space-y-2">
                  {searchResults.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => openProfile(user.username)}
                      className="w-full text-left flex items-center gap-3 p-3 border border-border/50 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <img
                        src={user.avatar_url || "/placeholder.svg"}
                        alt={user.username}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">@{user.username}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.display_name}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={user.isFollowing ? "secondary" : "default"}
                        disabled={user.id === currentProfileId}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFollow(user.id, user.isFollowing);
                        }}
                      >
                        {user.isFollowing ? (
                          <>
                            <UserCheck size={14} className="mr-1" /> Following
                          </>
                        ) : (
                          <>
                            <UserPlus size={14} className="mr-1" /> Follow
                          </>
                        )}
                      </Button>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No results found</p>
              )}
            </div>
          )}

          {/* Global Features */}
          {!searchQuery && (
            <>
              <h3 className="text-sm font-semibold">Explore</h3>
              {globalFeatures.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.id} onClick={() => handleFeatureClick(feature.title)} className="flex items-center gap-4 p-4 hover:bg-muted rounded-lg transition-colors cursor-pointer border border-border/50">
                    <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center">
                      <Icon size={20} className="text-primary-foreground" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-sm">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                      <p className="text-xs text-primary font-medium">{feature.stats}</p>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default GlobalModal;