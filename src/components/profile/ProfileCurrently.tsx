import { UserProfile } from '@/hooks/useUserProfile';
import { INTEREST_OPTIONS } from '@/hooks/useProfileData';
import { Loader2, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface ProfileCurrentlyProps {
  profile: UserProfile;
  interests: string[];
}

const ProfileCurrently = ({ profile, interests }: ProfileCurrentlyProps) => {
  const { toast } = useToast();
  const [showAllInterests, setShowAllInterests] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewCacheRef = useRef<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
  }, [profile.currently_listening_title, profile.currently_listening_artist]);

  const togglePlay = async () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    const title = profile.currently_listening_title || '';
    const artist = profile.currently_listening_artist || '';
    const cacheKey = `${title}::${artist}`;

    if (audioRef.current && audioRef.current.src) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      return;
    }

    setLoadingAudio(true);
    try {
      let previewUrl = previewCacheRef.current[cacheKey];
      if (!previewUrl) {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(`${title} ${artist}`.trim())}&media=music&entity=song&limit=1`
        );
        const data = await res.json();
        previewUrl = data?.results?.[0]?.previewUrl;
      }
      if (!previewUrl) {
        toast({ title: 'Preview unavailable', description: 'Could not find an audio preview for this track.' });
        return;
      }
      previewCacheRef.current[cacheKey] = previewUrl;
      const audio = new Audio(previewUrl);
      audio.volume = 0.7;
      audio.onended = () => setIsPlaying(false);
      await audio.play();
      audioRef.current = audio;
      setIsPlaying(true);
    } catch {
      toast({ title: 'Could not play preview', variant: 'destructive' });
    } finally {
      setLoadingAudio(false);
    }
  };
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
            <button
              type="button"
              onClick={togglePlay}
              disabled={loadingAudio}
              aria-label={isPlaying ? 'Pause song preview' : 'Play song preview'}
              className="w-7 h-7 rounded-full bg-[hsl(330,70%,75%)] hover:opacity-90 active:scale-95 transition-all flex items-center justify-center shrink-0"
            >
              {loadingAudio ? (
                <Loader2 size={12} className="text-[hsl(330,40%,20%)] animate-spin" />
              ) : isPlaying ? (
                <Pause size={12} className="text-[hsl(330,40%,20%)]" />
              ) : (
                <Play size={12} className="text-[hsl(330,40%,20%)] ml-0.5" />
              )}
            </button>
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
