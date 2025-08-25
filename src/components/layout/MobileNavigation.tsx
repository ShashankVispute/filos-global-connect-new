import { Home, Film, Camera, Search, User, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const MobileNavigation = ({ activeTab, onTabChange }: MobileNavigationProps) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'reels', icon: Film, label: 'Reels' },
    { id: 'thoughts', icon: MessageSquare, label: 'Thoughts' },
    { id: 'snap', icon: Camera, label: 'Snap' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 glass border-t border-border/20 z-50 animate-slide-up">
      <div className="flex items-center justify-around px-2 py-2 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const isSnap = item.id === 'snap';
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300",
                "min-w-[48px] min-h-[48px] group",
                isSnap && "bg-gradient-primary text-primary-foreground shadow-glow scale-110 hover:scale-115 btn-modern",
                !isSnap && isActive && "text-primary bg-primary/10 scale-105",
                !isSnap && !isActive && "text-muted-foreground hover:text-primary hover:bg-secondary/50 hover-lift"
              )}
              aria-label={item.label}
            >
              <Icon 
                size={isSnap ? 22 : 18} 
                className={cn(
                  "transition-all duration-300",
                  isActive && !isSnap && "scale-110",
                  isSnap && "group-hover:rotate-12",
                  !isSnap && "group-hover:scale-110"
                )}
              />
              <span className={cn(
                "text-xs mt-1 font-medium transition-all duration-300",
                isSnap && "sr-only",
                isActive && !isSnap && "text-primary font-semibold"
              )}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNavigation;