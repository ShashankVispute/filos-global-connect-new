import { ProfileWidget } from '@/hooks/useProfileData';
import { Music, FileText, Trophy, Eye, EyeOff } from 'lucide-react';

interface ProfileWidgetsProps {
  widgets: ProfileWidget[];
  onToggle?: (widgetKey: string) => void;
  editable?: boolean;
  themeGradient: string;
  recentPosts?: string[];
  achievements?: { title: string; icon: string }[];
}

const WIDGET_META: Record<string, { icon: typeof Music; label: string }> = {
  music: { icon: Music, label: '🎵 Now Playing' },
  recent_posts: { icon: FileText, label: '📝 Recent Posts' },
  badges: { icon: Trophy, label: '🏆 Achievements' },
};

const ProfileWidgets = ({
  widgets,
  onToggle,
  editable = false,
  themeGradient,
  recentPosts = [],
  achievements = [],
}: ProfileWidgetsProps) => {
  const enabledWidgets = widgets.filter(w => w.is_enabled);

  if (!editable && enabledWidgets.length === 0) return null;

  return (
    <div className="space-y-3">
      {/* Edit mode: show all with toggles */}
      {editable && (
        <div className="space-y-2">
          {widgets.map(w => {
            const meta = WIDGET_META[w.widget_key];
            if (!meta) return null;
            return (
              <button
                key={w.widget_key}
                onClick={() => onToggle?.(w.widget_key)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all duration-200 ${
                  w.is_enabled
                    ? 'bg-primary/5 border-primary/20'
                    : 'bg-muted/30 border-border/30 opacity-60'
                }`}
              >
                <span className="text-sm">{meta.label}</span>
                <div className="ml-auto">
                  {w.is_enabled ? (
                    <Eye size={14} className="text-primary" />
                  ) : (
                    <EyeOff size={14} className="text-muted-foreground" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Display mode */}
      {!editable && enabledWidgets.map(w => {
        if (w.widget_key === 'music') {
          return (
            <div key="music" className="p-3 rounded-xl bg-muted/40 border border-border/30 animate-fade-in">
              <div className="flex items-center gap-2 mb-2">
                <Music size={12} className="text-primary" />
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Now Playing</span>
              </div>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${themeGradient} flex items-center justify-center animate-float`}>
                  <span className="text-lg">🎵</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">Classical Fusion Beat</p>
                  <p className="text-[10px] text-muted-foreground truncate">DJ Priya</p>
                </div>
                <div className="flex gap-0.5">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-0.5 bg-primary rounded-full animate-pulse`}
                      style={{ height: `${8 + Math.random() * 12}px`, animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        }

        if (w.widget_key === 'recent_posts' && recentPosts.length > 0) {
          return (
            <div key="recent_posts" className="p-3 rounded-xl bg-muted/40 border border-border/30 animate-fade-in">
              <div className="flex items-center gap-2 mb-2">
                <FileText size={12} className="text-primary" />
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Recent Posts</span>
              </div>
              <div className="flex gap-1.5">
                {recentPosts.slice(0, 3).map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt={`Recent ${i}`}
                    className="w-16 h-16 rounded-lg object-cover hover:scale-105 transition-transform"
                  />
                ))}
              </div>
            </div>
          );
        }

        if (w.widget_key === 'badges' && achievements.length > 0) {
          return (
            <div key="badges" className="p-3 rounded-xl bg-muted/40 border border-border/30 animate-fade-in">
              <div className="flex items-center gap-2 mb-2">
                <Trophy size={12} className="text-primary" />
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Achievements</span>
              </div>
              <div className="flex gap-2">
                {achievements.slice(0, 4).map((a, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-1 hover:scale-110 transition-transform"
                  >
                    <span className="text-2xl">{a.icon}</span>
                    <span className="text-[8px] text-muted-foreground truncate max-w-[50px]">{a.title}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};

export default ProfileWidgets;
