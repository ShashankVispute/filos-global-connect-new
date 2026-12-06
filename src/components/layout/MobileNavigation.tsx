import { Home, Film, Camera, User, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUnreadCounts } from "@/hooks/useUnreadCounts";

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const MobileNavigation = ({ activeTab, onTabChange }: MobileNavigationProps) => {
  const unread = useUnreadCounts();
  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'clips', icon: Film, label: 'Clips' },
    { id: 'chats', icon: MessageCircle, label: 'Chats', badge: unread.messages },
    { id: 'post', icon: Camera, label: 'Post' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 glass border-t border-border/20 z-50 animate-slide-up">
      <div className="flex items-center justify-around px-2 py-2 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "relative flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300",
                "min-w-[48px] min-h-[48px] group",
                isActive && "text-primary bg-primary/10 scale-105",
                !isActive && "text-muted-foreground hover:text-primary hover:bg-secondary/50 hover-lift"
              )}
              aria-label={item.label}
            >
              <Icon 
                size={18} 
                className={cn(
                  "transition-all duration-300",
                  isActive && "scale-110",
                  "group-hover:scale-110"
                )}
              />
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-1 right-1.5 min-w-4 h-4 px-1 text-[10px] leading-4 font-bold text-center bg-primary text-primary-foreground rounded-full">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              ) : null}
              <span className={cn(
                "text-xs mt-1 font-medium transition-all duration-300",
                isActive && "text-primary font-semibold"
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