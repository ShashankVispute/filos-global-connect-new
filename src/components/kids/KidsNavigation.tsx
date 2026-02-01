import { Gamepad2, Palette, BookOpen, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface KidsNavigationProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const KidsNavigation = ({ activeSection, onSectionChange }: KidsNavigationProps) => {
  const navItems = [
    { id: 'games', icon: Gamepad2, label: 'Games', color: 'from-green-400 to-emerald-500' },
    { id: 'creative', icon: Palette, label: 'Create', color: 'from-pink-400 to-rose-500' },
    { id: 'learn', icon: BookOpen, label: 'Learn', color: 'from-blue-400 to-cyan-500' },
    { id: 'stories', icon: Sparkles, label: 'Stories', color: 'from-purple-400 to-violet-500' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-t border-gray-200 dark:border-gray-700 z-50">
      <div className="flex items-center justify-around px-2 py-3 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={cn(
                "flex flex-col items-center justify-center p-3 rounded-2xl transition-all duration-300",
                "min-w-[70px] group",
                isActive 
                  ? `bg-gradient-to-r ${item.color} shadow-lg scale-105` 
                  : "hover:bg-gray-100 dark:hover:bg-gray-800"
              )}
            >
              <Icon 
                size={24} 
                className={cn(
                  "transition-all duration-300",
                  isActive ? "text-white" : "text-gray-500 dark:text-gray-400",
                  "group-hover:scale-110"
                )}
              />
              <span className={cn(
                "text-xs mt-1 font-bold transition-all duration-300",
                isActive ? "text-white" : "text-gray-500 dark:text-gray-400"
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

export default KidsNavigation;
