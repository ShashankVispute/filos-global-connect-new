import { useState } from 'react';
import { Camera, Film, MessageCircle, Trash2 } from 'lucide-react';
import { UserPost } from '@/hooks/useUserProfile';
import { formatDistanceToNow } from 'date-fns';

interface ProfileContentTabsProps {
  photos: UserPost[];
  clips: UserPost[];
  thoughts: UserPost[];
  onDeletePost?: (postId: string) => void;
}

const ProfileContentTabs = ({ photos, clips, thoughts, onDeletePost }: ProfileContentTabsProps) => {
  const [activeTab, setActiveTab] = useState('photos');

  const tabs = [
    { id: 'photos', label: 'Photos', icon: Camera, count: photos.length },
    { id: 'clips', label: 'Clips', icon: Film, count: clips.length },
    { id: 'thoughts', label: 'Thoughts', icon: MessageCircle, count: thoughts.length },
  ];

  return (
    <div>
      {/* Tab Bar */}
      <div className="flex border-b border-border">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 border-b-2 transition-colors text-xs font-semibold ${
                isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon size={14} />
              {tab.label}
              <span className="text-[10px] opacity-60">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* Photos Grid */}
      {activeTab === 'photos' && (
        <div className="grid grid-cols-3 gap-1 p-1">
          {photos.length > 0 ? (
            photos.map(post => (
              <div key={post.id} className="aspect-square relative overflow-hidden rounded-sm group">
                <img
                  src={post.media_url || ''}
                  alt={post.caption}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-end justify-center opacity-0 group-hover:opacity-100">
                  <p className="text-white text-[10px] p-1 truncate">{post.caption}</p>
                </div>
                {onDeletePost && (
                  <button
                    onClick={() => onDeletePost(post.id)}
                    className="absolute top-1 right-1 p-1 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={10} className="text-white" />
                  </button>
                )}
              </div>
            ))
          ) : (
            <EmptyState icon={Camera} text="No photos yet" />
          )}
        </div>
      )}

      {/* Clips Grid */}
      {activeTab === 'clips' && (
        <div className="grid grid-cols-2 gap-2 p-2">
          {clips.length > 0 ? (
            clips.map(post => (
              <div key={post.id} className="relative aspect-[9/16] rounded-xl overflow-hidden group">
                <img
                  src={post.media_url || post.thumbnail_url || ''}
                  alt={post.caption}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                  <div>
                    <p className="text-white text-xs font-medium">{post.caption}</p>
                    <p className="text-white/60 text-[10px]">
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                {onDeletePost && (
                  <button
                    onClick={() => onDeletePost(post.id)}
                    className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={12} className="text-white" />
                  </button>
                )}
              </div>
            ))
          ) : (
            <EmptyState icon={Film} text="No clips yet" />
          )}
        </div>
      )}

      {/* Thoughts */}
      {activeTab === 'thoughts' && (
        <div className="p-3 space-y-2">
          {thoughts.length > 0 ? (
            thoughts.map(post => (
              <div key={post.id} className="p-3 rounded-xl bg-muted/50 border border-border/30 group relative">
                <p className="text-sm text-foreground">{post.caption}</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                </p>
                {onDeletePost && (
                  <button
                    onClick={() => onDeletePost(post.id)}
                    className="absolute top-2 right-2 p-1 bg-muted rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={12} className="text-muted-foreground" />
                  </button>
                )}
              </div>
            ))
          ) : (
            <EmptyState icon={MessageCircle} text="No thoughts yet" />
          )}
        </div>
      )}
    </div>
  );
};

const EmptyState = ({ icon: Icon, text }: { icon: typeof Camera; text: string }) => (
  <div className="col-span-full flex flex-col items-center justify-center py-16">
    <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center mb-3">
      <Icon size={20} className="text-muted-foreground" />
    </div>
    <p className="text-sm text-muted-foreground">{text}</p>
  </div>
);

export default ProfileContentTabs;
