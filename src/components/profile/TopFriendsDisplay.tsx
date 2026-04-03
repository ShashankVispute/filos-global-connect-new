import { TopFriend } from '@/hooks/useProfileData';
import { Heart } from 'lucide-react';

interface TopFriendsDisplayProps {
  friends: TopFriend[];
  themeGradient: string;
}

const TopFriendsDisplay = ({ friends, themeGradient }: TopFriendsDisplayProps) => {
  if (friends.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Heart size={14} className="text-pink-500" />
        <span className="text-xs font-semibold text-foreground">My People</span>
      </div>
      <div className="flex gap-3 justify-center">
        {friends.map((f, i) => (
          <div
            key={f.id}
            className="flex flex-col items-center gap-1 group"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className={`relative p-0.5 rounded-full bg-gradient-to-br ${themeGradient} animate-pulse-glow`}>
              <img
                src={f.profile?.avatar_url || '/placeholder.svg'}
                alt={f.profile?.display_name || 'Friend'}
                className="w-14 h-14 rounded-full object-cover border-2 border-background"
              />
              {f.profile?.is_online && (
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-success rounded-full border-2 border-background" />
              )}
            </div>
            <span className="text-[10px] font-medium text-muted-foreground group-hover:text-foreground transition-colors truncate max-w-[60px]">
              {f.profile?.display_name?.split(' ')[0] || 'Friend'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopFriendsDisplay;
