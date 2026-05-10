import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Settings, Heart, Bookmark, Bell, Lock, HelpCircle, Info, Baby, Building2, Sparkles, Megaphone } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "@/hooks/useAppState";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { useToast } from "@/hooks/use-toast";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEnterKidsMode?: () => void;
}

const SettingsModal = ({ open, onOpenChange, onEnterKidsMode }: SettingsModalProps) => {
  const [activeSection, setActiveSection] = useState<'main' | 'liked' | 'saved'>('main');
  const { likedPosts, savedPosts } = useAppState();
  const { toggleKidsMode } = useKidsMode();
  const { toast } = useToast();
  const navigate = useNavigate();

  const go = (path: string) => { onOpenChange(false); navigate(path); };

  const handleEnterKidsMode = () => {
    toggleKidsMode();
    toast({
      title: "🌈 Kids Mode Activated!",
      description: "Entering a safe and fun environment for kids",
    });
    onOpenChange(false);
    if (onEnterKidsMode) {
      onEnterKidsMode();
    }
  };

  const settingsOptions = [
    {
      id: 'brand',
      icon: Building2,
      title: 'Brand Dashboard',
      description: 'Run campaigns & find creators',
      color: 'text-indigo-500',
      action: () => go('/business'),
    },
    {
      id: 'creator',
      icon: Sparkles,
      title: 'Creator Hub',
      description: 'Discover deals & manage collabs',
      color: 'text-amber-500',
      action: () => go('/creator-hub'),
    },
    {
      id: 'deals',
      icon: Megaphone,
      title: 'Deal Board',
      description: 'Browse all open campaigns',
      color: 'text-emerald-500',
      action: () => go('/deals'),
    },
    {
      id: 'kidsmode',
      icon: Baby,
      title: 'Kids Mode',
      description: 'Safe environment for children',
      color: 'text-pink-500',
      action: handleEnterKidsMode
    },
    {
      id: 'liked',
      icon: Heart,
      title: 'Liked Posts',
      description: `${likedPosts.length} posts`,
      color: 'text-red-500'
    },
    {
      id: 'saved',
      icon: Bookmark,
      title: 'Saved Posts',
      description: `${savedPosts.length} posts`,
      color: 'text-blue-500'
    },
    {
      id: 'notifications',
      icon: Bell,
      title: 'Notifications',
      description: 'Manage your notifications',
      color: 'text-yellow-500'
    },
    {
      id: 'privacy',
      icon: Lock,
      title: 'Privacy & Security',
      description: 'Control your privacy settings',
      color: 'text-purple-500'
    },
    {
      id: 'help',
      icon: HelpCircle,
      title: 'Help & Support',
      description: 'Get help and contact us',
      color: 'text-green-500'
    },
    {
      id: 'about',
      icon: Info,
      title: 'About',
      description: 'App version and info',
      color: 'text-gray-500'
    }
  ];

  const renderContent = () => {
    if (activeSection === 'liked') {
      return (
        <div>
          <button 
            onClick={() => setActiveSection('main')}
            className="text-primary mb-4 text-sm"
          >
            ← Back to Settings
          </button>
          <h3 className="font-semibold mb-4">Liked Posts ({likedPosts.length})</h3>
          <div className="grid grid-cols-3 gap-1 max-h-96 overflow-y-auto">
            {likedPosts.map((post) => (
              <div key={post.id} className="aspect-square relative overflow-hidden">
                <img
                  src={post.content.media[0]}
                  alt={post.content.caption}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
            ))}
          </div>
          {likedPosts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Heart size={48} className="mx-auto mb-2 opacity-20" />
              <p>No liked posts yet</p>
            </div>
          )}
        </div>
      );
    }

    if (activeSection === 'saved') {
      return (
        <div>
          <button 
            onClick={() => setActiveSection('main')}
            className="text-primary mb-4 text-sm"
          >
            ← Back to Settings
          </button>
          <h3 className="font-semibold mb-4">Saved Posts ({savedPosts.length})</h3>
          <div className="grid grid-cols-3 gap-1 max-h-96 overflow-y-auto">
            {savedPosts.map((post) => (
              <div key={post.id} className="aspect-square relative overflow-hidden">
                <img
                  src={post.content.media[0]}
                  alt={post.content.caption}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
            ))}
          </div>
          {savedPosts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Bookmark size={48} className="mx-auto mb-2 opacity-20" />
              <p>No saved posts yet</p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {settingsOptions.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.id}
              onClick={() => {
                if (option.action) {
                  option.action();
                } else if (option.id === 'liked' || option.id === 'saved') {
                  setActiveSection(option.id);
                }
              }}
              className={`w-full flex items-center gap-4 p-4 hover:bg-muted rounded-lg transition-colors border border-border/50 ${
                option.id === 'kidsmode' ? 'bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20 border-pink-200 dark:border-pink-800' : ''
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-muted ${option.color}`}>
                <Icon size={20} />
              </div>
              <div className="flex-1 text-left">
                <h3 className="font-medium text-sm">{option.title}</h3>
                <p className="text-xs text-muted-foreground">{option.description}</p>
              </div>
              {option.id === 'kidsmode' && (
                <span className="text-xl">🌈</span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) setActiveSection('main');
      onOpenChange(isOpen);
    }}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings size={20} />
            Settings
          </DialogTitle>
          <DialogDescription>
            Manage your account settings and preferences
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto">
          {renderContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SettingsModal;
