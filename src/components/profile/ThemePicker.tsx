import { PROFILE_THEMES, ProfileTheme } from '@/hooks/useProfileData';
import { Check, Sparkles } from 'lucide-react';

interface ThemePickerProps {
  currentTheme: string;
  onSelect: (themeKey: string) => void;
}

const ThemePicker = ({ currentTheme, onSelect }: ThemePickerProps) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles size={16} className="text-primary" />
        <span className="text-sm font-semibold text-foreground">Pick your vibe</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {PROFILE_THEMES.map((t) => {
          const isActive = currentTheme === t.key;
          return (
            <button
              key={t.key}
              onClick={() => onSelect(t.key)}
              className={`relative rounded-xl p-1 transition-all duration-300 ${
                isActive ? 'ring-2 ring-primary ring-offset-2 scale-105' : 'hover:scale-105'
              }`}
            >
              <div className={`h-12 rounded-lg bg-gradient-to-br ${t.gradient} flex items-center justify-center`}>
                {isActive && (
                  <div className="bg-white/30 backdrop-blur-sm rounded-full p-1">
                    <Check size={12} className="text-white" />
                  </div>
                )}
              </div>
              <span className="text-[10px] font-medium text-muted-foreground mt-1 block text-center truncate">
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ThemePicker;
