import { Bell, MessageCircle, Globe } from "lucide-react";
import { useState } from "react";
import filosLogo from "@/assets/filos-logo.png";
import NotificationsModal from "@/components/home/NotificationsModal";
import MessagesModal from "@/components/home/MessagesModal";
import GlobalModal from "@/components/home/GlobalModal";
import { toast } from "sonner";

interface HeaderProps {
  title?: string;
  showNotifications?: boolean;
  showMessages?: boolean;
  showGlobal?: boolean;
}

const Header = ({ 
  title = "Filos", 
  showNotifications = true, 
  showMessages = true,
  showGlobal = true
}: HeaderProps) => {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [globalOpen, setGlobalOpen] = useState(false);

  const handleNotifications = () => {
    setNotificationsOpen(true);
    toast.success("Opening notifications!");
  };

  const handleMessages = () => {
    setMessagesOpen(true);
    toast.success("Opening messages!");
  };

  const handleGlobal = () => {
    setGlobalOpen(true);
    toast.success("Opening global features!");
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
          {showMessages && (
            <button 
              onClick={handleMessages}
              className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group relative"
            >
              <MessageCircle size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-primary rounded-full animate-pulse-glow"></span>
            </button>
          )}
          {showNotifications && (
            <button 
              onClick={handleNotifications}
              className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group relative"
            >
              <Bell size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-destructive rounded-full animate-pulse-glow"></span>
            </button>
          )}
        </div>
        
        <NotificationsModal open={notificationsOpen} onOpenChange={setNotificationsOpen} />
        <MessagesModal open={messagesOpen} onOpenChange={setMessagesOpen} />
        <GlobalModal open={globalOpen} onOpenChange={setGlobalOpen} />
      </div>
    </header>
  );
};

export default Header;