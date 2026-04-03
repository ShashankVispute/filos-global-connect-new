import { INTEREST_OPTIONS } from '@/hooks/useProfileData';
import { Sparkles } from 'lucide-react';

interface InterestsPickerProps {
  selected: string[];
  onChange: (interests: string[]) => void;
  maxSelections?: number;
  compact?: boolean;
}

const InterestsPicker = ({ selected, onChange, maxSelections = 10, compact = false }: InterestsPickerProps) => {
  const toggle = (key: string) => {
    if (selected.includes(key)) {
      onChange(selected.filter(k => k !== key));
    } else if (selected.length < maxSelections) {
      onChange([...selected, key]);
    }
  };

  if (compact) {
    // Display-only mode for profile view
    const selectedOptions = INTEREST_OPTIONS.filter(o => selected.includes(o.key));
    if (selectedOptions.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5">
        {selectedOptions.map(opt => (
          <span
            key={opt.key}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${opt.color} transition-all hover:scale-105`}
          >
            {opt.emoji} {opt.label}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-primary" />
          <span className="text-sm font-semibold text-foreground">Your Stars</span>
        </div>
        <span className="text-xs text-muted-foreground">{selected.length}/{maxSelections}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {INTEREST_OPTIONS.map(opt => {
          const isSelected = selected.includes(opt.key);
          return (
            <button
              key={opt.key}
              onClick={() => toggle(opt.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
                isSelected
                  ? `${opt.color} shadow-sm scale-105`
                  : 'bg-muted/50 text-muted-foreground border-border hover:bg-muted'
              }`}
            >
              {opt.emoji} {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default InterestsPicker;
