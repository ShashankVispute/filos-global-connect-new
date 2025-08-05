import { Bell, MessageCircle, Globe } from "lucide-react";
import filosLogo from "@/assets/filos-logo.png";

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
            <button className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group">
              <Globe size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          )}
          {showMessages && (
            <button className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group relative">
              <MessageCircle size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-primary rounded-full animate-pulse-glow"></span>
            </button>
          )}
          {showNotifications && (
            <button className="p-2.5 hover:bg-secondary/50 rounded-xl transition-all duration-300 hover-lift group relative">
              <Bell size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-destructive rounded-full animate-pulse-glow"></span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;