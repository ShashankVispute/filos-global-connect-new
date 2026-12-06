import { Bell, MessageSquare, Globe, ArrowLeft, Loader2 } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import filosLogo from "@/assets/filos-logo.png";
import NotificationsModal from "@/components/home/NotificationsModal";
import GlobalModal from "@/components/home/GlobalModal";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUnreadCounts } from "@/hooks/useUnreadCounts";

const Thoughts = lazy(() => import("@/pages/Thoughts"));

interface HeaderProps {
  title?: string;
  showNotifications?: boolean;
  showThoughts?: boolean;
  showGlobal?: boolean;
}

const Header = ({ 
  title = "Filos", 
  showNotifications = true, 
  showThoughts = true,
  showGlobal = true
}: HeaderProps) => {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [thoughtsOpen, setThoughtsOpen] = useState(false);
  const [globalOpen, setGlobalOpen] = useState(false);
  const unread = useUnreadCounts();

  const handleNotifications = () => {
    setNotificationsOpen(true);
  };

  const handleThoughts = () => {
    setThoughtsOpen(true);
  };

  const handleGlobal = () => {
    setGlobalOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 glass border-b border-border/20 animate-slide-up">
      <div className="flex items-center justify-between px-4 py-3 max-w-md mx-auto">
        <div className="flex items-center gap-3">
          <div className="relative group">
            <img 
              src={filosLogo} 
              alt="Filos" 
              className="w-8 h-8 rounded-lg shadow-soft transition-all duration-300 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-20 rounded-lg blur-sm transition-opacity duration-300"></div>
          </div>
          <h1 className="text-xl font-bold bg-gradient-primary bg-clip-text text-transparent hover:scale-105 transition-transform duration-300 cursor-default">
            {title}
          </h1>
        </div>
        
        <div className="flex items-center gap-1">
          {showGlobal && (
            <button 
              onClick={handleGlobal}
              className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group"
            >
              <Globe size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          )}
          {showThoughts && (
            <button 
              onClick={handleThoughts}
              aria-label="Thoughts"
              title="Thoughts"
              className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group relative"
            >
              <MessageSquare size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          )}
          {showNotifications && (
            <button 
              onClick={handleNotifications}
              className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group relative"
            >
              <Bell size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
              {unread.notifications > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 text-[10px] leading-4 font-bold text-center bg-destructive text-destructive-foreground rounded-full">{unread.notifications > 9 ? '9+' : unread.notifications}</span>}
            </button>
          )}
        </div>
        
        <NotificationsModal open={notificationsOpen} onOpenChange={setNotificationsOpen} />
        {thoughtsOpen && (
          <Dialog open={thoughtsOpen} onOpenChange={setThoughtsOpen}>
            <DialogContent className="w-screen h-[100dvh] max-w-none rounded-none p-0 m-0 border-none overflow-y-auto [&>button]:hidden">
              <DialogTitle className="sr-only">Thoughts</DialogTitle>
              <DialogDescription className="sr-only">Share and read community thoughts.</DialogDescription>
              <div className="sticky top-0 z-50 flex items-center gap-2 px-4 py-2.5 bg-background/95 backdrop-blur border-b border-border">
                <Button variant="ghost" size="icon" onClick={() => setThoughtsOpen(false)} aria-label="Close thoughts">
                  <ArrowLeft size={20} />
                </Button>
                <span className="font-bold text-base">Thoughts</span>
              </div>
              <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}>
                <Thoughts embedded />
              </Suspense>
            </DialogContent>
          </Dialog>
        )}
        <GlobalModal open={globalOpen} onOpenChange={setGlobalOpen} />
      </div>
    </header>
  );
};

export default Header;