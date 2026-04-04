import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, UserPlus, UserMinus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { clipsApi } from "@/services/clipsApi";
import { Button } from "@/components/ui/button";

interface CreatorProfileData {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
}

interface CreatorClip {
  id: string;
  media_url: string | null;
  thumbnail_url: string | null;
  caption: string | null;
  created_at: string;
}

const CreatorProfile = () => {
  const { profileId } = useParams();
  const navigate = useNavigate();

  const [currentProfileId, setCurrentProfileId] = useState("");
  const [creator, setCreator] = useState<CreatorProfileData | null>(null);
  const [clips, setClips] = useState<CreatorClip[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!profileId) return;
      setLoading(true);

      const me = await clipsApi.getCurrentProfile();
      if (me) {
        setCurrentProfileId(me.id);
      }

      const [profileRes, clipsRes, followRes] = await Promise.all([
        supabase.from("profiles").select("id, username, display_name, bio, avatar_url").eq("id", profileId).maybeSingle(),
        supabase
          .from("posts")
          .select("id, media_url, thumbnail_url, caption, created_at")
          .eq("post_type", "clip")
          .eq("profile_id", profileId)
          .order("created_at", { ascending: false }),
        me
          ? (supabase as any)
              .from("profile_follows")
              .select("id")
              .eq("follower_profile_id", me.id)
              .eq("following_profile_id", profileId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (profileRes.data) {
        setCreator(profileRes.data as CreatorProfileData);
      }
      if (clipsRes.data) {
        setClips(clipsRes.data as CreatorClip[]);
      }
      setIsFollowing(Boolean((followRes as any).data));
      setLoading(false);
    };

    loadData();
  }, [profileId]);

  const toggleFollow = async () => {
    if (!currentProfileId || !profileId || currentProfileId === profileId) return;

    const previous = isFollowing;
    setIsFollowing(!previous);
    try {
      await clipsApi.toggleFollow(currentProfileId, profileId, previous);
    } catch {
      setIsFollowing(previous);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading creator...</div>;
  }

  if (!creator) {
    return <div className="min-h-screen flex items-center justify-center">Creator not found.</div>;
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="sticky top-0 z-20 bg-background/90 backdrop-blur border-b">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted">
            <ArrowLeft size={18} />
          </button>
          <h1 className="font-semibold">@{creator.username}</h1>
          <Button size="sm" variant={isFollowing ? "secondary" : "default"} onClick={toggleFollow}>
            {isFollowing ? <UserMinus size={14} className="mr-1" /> : <UserPlus size={14} className="mr-1" />}
            {isFollowing ? "Following" : "Follow"}
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4">
        <div className="flex items-center gap-3 mb-4">
          <img
            src={creator.avatar_url || "/placeholder.svg"}
            alt={creator.username}
            className="w-16 h-16 rounded-full object-cover"
          />
          <div>
            <h2 className="text-xl font-bold">{creator.display_name}</h2>
            {creator.bio && <p className="text-muted-foreground">{creator.bio}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {clips.map((clip) => (
            <div key={clip.id} className="relative rounded-xl overflow-hidden aspect-[9/16] bg-muted">
              <video src={clip.media_url || undefined} className="h-full w-full object-cover" muted preload="metadata" />
              <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/70 to-transparent">
                <p className="text-white text-xs line-clamp-2">{clip.caption || "Untitled clip"}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CreatorProfile;
