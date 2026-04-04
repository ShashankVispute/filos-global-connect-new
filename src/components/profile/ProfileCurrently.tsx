import { UserProfile } from '@/hooks/useUserProfile';
import { INTEREST_OPTIONS } from '@/hooks/useProfileData';
import { Play } from 'lucide-react';
import { useState } from 'react';

interface ProfileCurrentlyProps {
  profile: UserProfile;
  interests: string[];
}

const ProfileCurrently = ({ profile, interests }: ProfileCurrentlyProps) => {
  const [showAllInterests, setShowAllInterests] = useState(false);
  const selectedInterests = INTEREST_OPTIONS.filter(o => interests.includes(o.key));
  const interestsToRender = showAllInterests ? selectedInterests : selectedInterests.slice(0, 6);

  return (
    <div className="space-y-3">
      {/* Currently into - interests */}
      {selectedInterests.length > 0 && (
        <div className="rounded-2xl bg-[hsl(50,90%,70%)] p-4">
          <p className="text-xs font-bold text-[hsl(50,30%,25%)] mb-2 lowercase">currently</p>
          <div className="flex flex-wrap gap-2">
            {interestsToRender.map(opt => (
              <span
                key={opt.key}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[hsl(330,70%,75%)] text-[hsl(330,40%,20%)] border border-[hsl(330,60%,65%)]"
              >
                ☆ {opt.label.toLowerCase()}
              </span>
            ))}
            {selectedInterests.length > 6 && (
              <button
                onClick={() => setShowAllInterests(prev => !prev)}
                className="text-xs text-[hsl(50,30%,35%)] self-center font-medium underline"
              >
                {showAllInterests ? 'show less' : 'show all'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Listening */}
      {profile.currently_listening_title && (
        <div className="rounded-2xl bg-[hsl(50,90%,70%)] px-4 py-3 flex items-center gap-3">
          <p className="text-xs font-bold text-[hsl(50,30%,25%)] min-w-[60px]">listening</p>
          <div className="flex items-center gap-2 flex-1">
            {profile.currently_listening_cover && (
              <img
                src={profile.currently_listening_cover}
                alt=""
                className="w-8 h-8 rounded-md object-cover"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[hsl(50,30%,15%)] truncate">
                {profile.currently_listening_title}
              </p>
              <p className="text-[10px] text-[hsl(50,30%,35%)] truncate">
                {profile.currently_listening_artist}
              </p>
            </div>
            <div className="w-7 h-7 rounded-full bg-[hsl(330,70%,75%)] flex items-center justify-center">
              <Play size={12} className="text-[hsl(330,40%,20%)] ml-0.5" />
            </div>
          </div>
        </div>
      )}

      {/* Watching */}
      {profile.currently_watching && (
        <div className="rounded-2xl bg-[hsl(50,90%,70%)] px-4 py-3 flex items-center gap-3">
          <p className="text-xs font-bold text-[hsl(50,30%,25%)] min-w-[60px]">watching</p>
          <div className="flex items-center gap-2 flex-1">
            {profile.currently_watching_cover && (
              <img
                src={profile.currently_watching_cover}
                alt=""
                className="w-8 h-8 rounded-md object-cover"
              />
            )}
            <p className="text-xs font-semibold text-[hsl(330,70%,75%)] bg-[hsl(330,70%,85%)] px-3 py-1 rounded-full">
              {profile.currently_watching}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileCurrently;
