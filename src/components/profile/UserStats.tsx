import { cn } from "@/lib/utils";

interface UserStatsProps {
  stats: {
    posts: number;
    followers: number;
    following: number;
    coins?: number;
  };
  className?: string;
}

const UserStats = ({ stats, className }: UserStatsProps) => {
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  return (
    <div className={cn("flex items-center justify-around py-4", className)}>
      <div className="text-center">
        <div className="text-lg font-bold text-foreground">
          {formatNumber(stats.posts)}
        </div>
        <div className="text-xs text-muted-foreground">Posts</div>
      </div>
      
      <div className="text-center">
        <div className="text-lg font-bold text-foreground">
          {formatNumber(stats.followers)}
        </div>
        <div className="text-xs text-muted-foreground">Followers</div>
      </div>
      
      <div className="text-center">
        <div className="text-lg font-bold text-foreground">
          {formatNumber(stats.following)}
        </div>
        <div className="text-xs text-muted-foreground">Following</div>
      </div>
      
      {stats.coins !== undefined && (
        <div className="text-center">
          <div className="text-lg font-bold text-gold flex items-center justify-center gap-1">
            <span>💰</span>
            {formatNumber(stats.coins)}
          </div>
          <div className="text-xs text-muted-foreground">Filos Coins</div>
        </div>
      )}
    </div>
  );
};

export default UserStats;