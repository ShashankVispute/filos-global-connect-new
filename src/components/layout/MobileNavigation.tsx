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
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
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
                "flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-200",
                "min-w-[48px] min-h-[48px]",
                isCreate && "bg-gradient-primary text-primary-foreground shadow-cultural scale-110",
                !isCreate && isActive && "text-primary",
                !isCreate && !isActive && "text-muted-foreground hover:text-foreground"
              )}
              aria-label={item.label}
            >
              <Icon 
                size={isCreate ? 20 : 18} 
                className={cn(
                  "transition-transform duration-200",
                  isActive && !isCreate && "scale-110"
                )}
              />
              <span className={cn(
                "text-xs mt-1 font-medium",
                isCreate && "sr-only"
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