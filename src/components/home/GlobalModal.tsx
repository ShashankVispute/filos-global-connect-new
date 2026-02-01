import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Globe, TrendingUp, MapPin, Users, Search } from "lucide-react";
import { useState } from "react";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/use-toast";

interface GlobalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GlobalModal = ({ open, onOpenChange }: GlobalModalProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const { posts } = useAppState();
  const { toast } = useToast();

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      const results = posts.filter(post => 
        post.content.caption.toLowerCase().includes(query.toLowerCase()) ||
        post.author.username.toLowerCase().includes(query.toLowerCase()) ||
        post.content.location?.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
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
            Search for posts, users, and discover global content
          </DialogDescription>
        </DialogHeader>
        
        {/* Search Bar */}
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search posts, users, locations..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Search Results */}
          {searchQuery && (
            <div>
              <h3 className="text-sm font-semibold mb-2">Search Results ({searchResults.length})</h3>
              {searchResults.length > 0 ? (
                <div className="grid grid-cols-3 gap-1">
                  {searchResults.map((post) => (
                    <div key={post.id} className="aspect-square relative overflow-hidden rounded-md">
                      <img
                        src={post.content.media[0]}
                        alt={post.content.caption}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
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