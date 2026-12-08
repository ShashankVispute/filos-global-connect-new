import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Settings, Heart, Bookmark, Bell, Lock, HelpCircle, Info, Baby, Building2, Sparkles, Megaphone, LogOut, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "@/hooks/useAppState";
import { useKidsMode } from "@/contexts/KidsModeContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEnterKidsMode?: () => void;
}

const SettingsModal = ({ open, onOpenChange, onEnterKidsMode }: SettingsModalProps) => {
  const [activeSection, setActiveSection] = useState<'main' | 'liked' | 'saved' | 'privacy'>('main');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const { likedPosts, savedPosts } = useAppState();
  const { toggleKidsMode } = useKidsMode();
  const { signOut, user } = useAuthContext();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open || !user?.id) return;
    supabase
      .from("profiles")
      .select("is_private")
      .or(`user_id.eq.${user.id},id.eq.${user.id}`)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setIsPrivate(!!(data as any).is_private);
      });
  }, [open, user?.id]);

  const handleTogglePrivacy = async (next: boolean) => {
    if (!user?.id) return;
    setIsPrivate(next);
    setSavingPrivacy(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_private: next } as any)
        .or(`user_id.eq.${user.id},id.eq.${user.id}`);
      if (error) throw error;
      toast({
        title: next ? "Account is now private" : "Account is now public",
        description: next
          ? "Only your followers can see your posts and stories."
          : "Anyone can see your posts and stories.",
      });
    } catch {
      setIsPrivate(!next);
      toast({ title: "Could not update privacy", variant: "destructive" });
    } finally {
      setSavingPrivacy(false);
    }
  };

  const go = (path: string) => { onOpenChange(false); navigate(path); };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      toast({
        title: "Logged out",
        description: "You have been signed out of Filos.",
      });
      onOpenChange(false);
      navigate("/auth/login", { replace: true });
    } catch (err) {
      console.error("Logout error", err);
      toast({
        title: "Logout failed",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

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
      action: () => go('/coming-soon?feature=brand'),
    },
    {
      id: 'creator',
      icon: Sparkles,
      title: 'Creator Hub',
      description: 'Discover deals & manage collabs',
      color: 'text-amber-500',
      action: () => go('/coming-soon?feature=creator'),
    },
    {
      id: 'deals',
      icon: Megaphone,
      title: 'Deal Board',
      description: 'Browse all open campaigns',
      color: 'text-emerald-500',
      action: () => go('/coming-soon?feature=deals'),
    },
    {
      id: 'kidsmode',
      icon: Baby,
      title: 'Kids Mode',
      description: 'Safe environment for children',
      color: 'text-pink-500',
      action: () => go('/coming-soon?feature=kidsmode'),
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

    if (activeSection === 'privacy') {
      return (
        <div className="space-y-4">
          <button
            onClick={() => setActiveSection('main')}
            className="text-primary text-sm"
          >
            ← Back to Settings
          </button>
          <div className="p-4 rounded-xl border border-border/60 bg-muted/40 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-purple-500" />
                <h3 className="font-semibold text-sm">Private Account</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                When private, only your followers can view your posts, clips, thoughts, and stories.
              </p>
            </div>
            <Switch
              checked={isPrivate}
              disabled={savingPrivacy}
              onCheckedChange={handleTogglePrivacy}
              aria-label="Private Account"
            />
          </div>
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
                } else if (option.id === 'liked' || option.id === 'saved' || option.id === 'privacy') {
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

        {/* Log Out Option */}
        <div className="pt-2 border-t border-border/50">
          {!showLogoutConfirm ? (
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center gap-4 p-4 rounded-lg transition-all duration-200 border border-destructive/20 bg-destructive/5 hover:bg-destructive/10 text-destructive group"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center bg-destructive/10 text-destructive group-hover:scale-105 transition-transform">
                <LogOut size={20} />
              </div>
              <div className="flex-1 text-left">
                <h3 className="font-semibold text-sm">Log Out</h3>
                <p className="text-xs text-destructive/70">Sign out of your account</p>
              </div>
            </button>
          ) : (
            <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 space-y-3 animate-in fade-in zoom-in-95">
              <div className="flex items-center gap-3">
                <LogOut size={20} className="text-destructive shrink-0" />
                <div>
                  <h4 className="font-semibold text-sm text-foreground">Log out of Filos?</h4>
                  <p className="text-xs text-muted-foreground">You will need to sign back in to access your profile.</p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  disabled={isLoggingOut}
                  onClick={() => setShowLogoutConfirm(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex-1 text-xs font-semibold gap-1.5"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                >
                  {isLoggingOut ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Logging out...
                    </>
                  ) : (
                    <>
                      <LogOut size={14} />
                      Confirm Log Out
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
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
