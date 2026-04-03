import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import ThemePicker from "./ThemePicker";
import InterestsPicker from "./InterestsPicker";
import ProfileWidgets from "./ProfileWidgets";
import { ProfileWidget } from "@/hooks/useProfileData";
import { Palette } from "lucide-react";

interface ProfileCustomizeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: string;
  interests: string[];
  widgets: ProfileWidget[];
  onThemeChange: (theme: string) => void;
  onInterestsChange: (interests: string[]) => void;
  onWidgetToggle: (widgetKey: string) => void;
}

const ProfileCustomizeModal = ({
  open, onOpenChange,
  theme, interests, widgets,
  onThemeChange, onInterestsChange, onWidgetToggle,
}: ProfileCustomizeModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette size={20} className="text-primary" />
            Customize Profile
          </DialogTitle>
          <DialogDescription>
            Express yourself in 1 tap ✨
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <ThemePicker currentTheme={theme} onSelect={onThemeChange} />

          <div className="h-px bg-border" />

          <InterestsPicker selected={interests} onChange={onInterestsChange} />

          <div className="h-px bg-border" />

          <div className="space-y-2">
            <span className="text-sm font-semibold text-foreground">Widgets</span>
            <ProfileWidgets
              widgets={widgets}
              onToggle={onWidgetToggle}
              editable
              themeGradient=""
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProfileCustomizeModal;
