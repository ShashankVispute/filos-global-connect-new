import { PROFILE_THEMES } from '@/hooks/useProfileData';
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
      <div className="grid grid-cols-5 gap-2">
        {PROFILE_THEMES.map((t) => {
          const isActive = currentTheme === t.key;
          const isNormal = t.key === 'normal';
          return (
            <button
              key={t.key}
              onClick={() => onSelect(t.key)}
              title={t.label}
              className={`relative rounded-xl p-1 transition-all duration-300 ${
                isActive ? 'ring-2 ring-primary ring-offset-2 scale-105' : 'hover:scale-105'
              }`}
            >
              {isNormal ? (
                <div
                  className="h-12 rounded-lg flex flex-col items-center justify-center gap-[3px] overflow-hidden"
                  style={{ background: '#ffffff', border: '1.5px solid #e5e7eb' }}
                >
                  <div className="flex gap-[3px]">
                    <div className="w-2 h-2 rounded-sm bg-gray-200" />
                    <div className="w-2 h-2 rounded-sm bg-gray-200" />
                    <div className="w-2 h-2 rounded-sm bg-gray-200" />
                  </div>
                  <div className="w-6 h-[2px] rounded bg-gray-300" />
                  <div className="w-4 h-[2px] rounded bg-gray-200" />
                  {isActive && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-black/10 backdrop-blur-[1px] rounded-full p-1">
                        <Check size={12} className="text-gray-800" />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="h-12 rounded-lg border border-black/10 flex items-center justify-center"
                  style={{ backgroundColor: t.cssGradient }}
                >
                  {isActive && (
                    <div className={`${t.textColor === 'text-white' ? 'bg-white/25' : 'bg-black/15'} backdrop-blur-sm rounded-full p-1`}>
                      <Check size={12} className={t.textColor === 'text-white' ? 'text-white' : 'text-gray-900'} />
                    </div>
                  )}
                </div>
              )}
              <span className="text-[9px] font-medium text-muted-foreground mt-1 block text-center truncate leading-tight">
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
