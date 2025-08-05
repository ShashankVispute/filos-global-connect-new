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
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border">
      <div className="flex items-center justify-between px-4 py-3 max-w-md mx-auto">
        <div className="flex items-center gap-2">
          <img 
            src={filosLogo} 
            alt="Filos" 
            className="w-8 h-8"
          />
          <h1 className="text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            {title}
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          {showGlobal && (
            <button className="p-2 hover:bg-muted rounded-full transition-colors relative">
              <Globe size={20} className="text-muted-foreground" />
            </button>
          )}
          {showMessages && (
            <button className="p-2 hover:bg-muted rounded-full transition-colors relative">
              <MessageCircle size={20} className="text-muted-foreground" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full"></span>
            </button>
          )}
          {showNotifications && (
            <button className="p-2 hover:bg-muted rounded-full transition-colors relative">
              <Bell size={20} className="text-muted-foreground" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;