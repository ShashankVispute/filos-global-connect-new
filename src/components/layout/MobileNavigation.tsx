import { Home, Search, Plus, Heart, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const MobileNavigation = ({ activeTab, onTabChange }: MobileNavigationProps) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'explore', icon: Search, label: 'Explore' },
    { id: 'create', icon: Plus, label: 'Create' },
    { id: 'activity', icon: Heart, label: 'Activity' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 glass border-t border-border/20 z-50 animate-slide-up">
      <div className="flex items-center justify-around px-2 py-2 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const isCreate = item.id === 'create';
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300",
                "min-w-[48px] min-h-[48px] group",
                isCreate && "bg-gradient-primary text-primary-foreground shadow-glow scale-110 hover:scale-115 btn-modern",
                !isCreate && isActive && "text-primary bg-primary/10 scale-105",
                !isCreate && !isActive && "text-muted-foreground hover:text-primary hover:bg-secondary/50 hover-lift"
              )}
              aria-label={item.label}
            >
              <Icon 
                size={isCreate ? 22 : 18} 
                className={cn(
                  "transition-all duration-300",
                  isActive && !isCreate && "scale-110",
                  isCreate && "group-hover:rotate-90",
                  !isCreate && "group-hover:scale-110"
                )}
              />
              <span className={cn(
                "text-xs mt-1 font-medium transition-all duration-300",
                isCreate && "sr-only",
                isActive && !isCreate && "text-primary font-semibold"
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