import { supabase } from "@/integrations/supabase/client";
import { getUserAffinity, scoreContentItem } from "@/services/recommendationEngine";

export interface ClipAuthor {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}

export interface ClipItem {
  id: string;
  profileId: string;
  videoUrl: string;
  thumbnailUrl: string;
  caption: string;
  hashtags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt: string;
  author: ClipAuthor;
  isLiked: boolean;
  isFollowing: boolean;
  musicTitle?: string | null;
  musicArtist?: string | null;
  musicCover?: string | null;
  musicPreviewUrl?: string | null;
}

export interface ClipComment {
  id: string;
  clipId: string;
  profileId: string;
  content: string;
  createdAt: string;
  author: ClipAuthor;
}

export interface UploadClipInput {
  profileId: string;
  videoFile: File;
  coverFile?: File;
  caption: string;
  hashtags: string[];
  musicTitle?: string | null;
  musicArtist?: string | null;
  musicCover?: string | null;
  musicPreviewUrl?: string | null;
  onProgress?: (percent: number) => void;
}

export interface FeedQuery {
  profileId: string;
  limit?: number;
  offset?: number;
  excludeClipIds?: string[];
}

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const MIN_SECONDS = 10;
const MAX_SECONDS = 60;

const sb = supabase as any;

const toAuthor = (profile: any): ClipAuthor => ({
  id: profile?.id ?? "",
  username: profile?.username ?? "creator",
  displayName: profile?.display_name ?? profile?.username ?? "Creator",
  avatarUrl: profile?.avatar_url || "/placeholder.svg",
});

const extractHashtags = (caption: string): string[] => {
  const matches = caption.match(/#[a-zA-Z0-9_]+/g) || [];
  return Array.from(new Set(matches.map((tag) => tag.toLowerCase())));
};

const getVideoDuration = async (file: File): Promise<number> => {
  const url = URL.createObjectURL(file);
  try {
    const duration = await new Promise<number>((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => resolve(video.duration || 0);
      video.onerror = () => reject(new Error("Unable to read video metadata"));
      video.src = url;
    });
    return duration;
  } finally {
    URL.revokeObjectURL(url);
  }
};

const uploadWithCloudinary = (file: File, resourceType: "video" | "image", onProgress?: (percent: number) => void): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
      reject(new Error("Cloudinary is not configured"));
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const request = new XMLHttpRequest();
    request.open("POST", endpoint);

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable || !onProgress) return;
      const percent = Math.round((event.loaded / event.total) * 100);
      onProgress(Math.min(percent, 99));
    };

    request.onerror = () => reject(new Error("Cloudinary upload failed"));
    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error("Cloudinary upload failed"));
        return;
      }
      const parsed = JSON.parse(request.responseText);
      resolve(parsed.secure_url as string);
    };

    request.send(formData);
  });
};

const uploadWithSupabase = async (
  bucket: string,
  profileId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> => {
  if (onProgress) {
    onProgress(20);
  }

  const ext = file.name.split(".").pop() || "bin";
  const objectPath = `${profileId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(objectPath, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (error) {
    throw error;
  }

  if (onProgress) {
    onProgress(90);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl;
};

const uploadMedia = async (
  profileId: string,
  file: File,
  resourceType: "video" | "image",
  onProgress?: (percent: number) => void,
): Promise<string> => {
  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET) {
    return uploadWithCloudinary(file, resourceType, onProgress);
  }

  const bucket = resourceType === "video" ? "clips" : "clips";
  return uploadWithSupabase(bucket, profileId, file, onProgress);
};

const scoreClip = (clip: any, interests: string[]) => {
  const tags: string[] = clip.tags || [];
  const matches = tags.filter((tag: string) => interests.includes(tag.toLowerCase())).length;
  const engagement = (clip.likes_count || 0) * 2 + (clip.comments_count || 0) * 3 + (clip.shares_count || 0) * 4;
  const recency = Math.max(0, 1000000000 - new Date(clip.created_at).getTime() / 1000);
  return matches * 1000 + engagement + recency / 100000;
};

export const clipsApi = {
  // Equivalent to POST /clips/upload
  async uploadClip(input: UploadClipInput): Promise<ClipItem> {
    const { profileId, videoFile, coverFile, caption, hashtags, musicTitle, musicArtist, musicCover, musicPreviewUrl, onProgress } = input;

    if (!videoFile.type.startsWith("video/")) {
      throw new Error("Please upload a valid video file");
    }
    if (videoFile.size > MAX_VIDEO_BYTES) {
      throw new Error("Video size must be below 60MB");
    }

    const duration = await getVideoDuration(videoFile);
    if (duration < MIN_SECONDS || duration > MAX_SECONDS) {
      throw new Error("Video duration must be between 10 and 60 seconds");
    }

    const captionTags = extractHashtags(caption);
    const mergedTags = Array.from(new Set([...hashtags, ...captionTags])).map((t) => t.toLowerCase());

    const videoUrl = await uploadMedia(profileId, videoFile, "video", onProgress);
    const thumbnailUrl = coverFile
      ? await uploadMedia(profileId, coverFile, "image")
      : "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1080&q=80&auto=format&fit=crop";

    if (onProgress) {
      onProgress(100);
    }

    const { data, error } = await sb
      .from("posts")
      .insert({
        profile_id: profileId,
        post_type: "clip",
        caption,
        media_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        tags: mergedTags,
        music_title: musicTitle || null,
        music_artist: musicArtist || null,
        music_cover: musicCover || null,
        music_preview_url: musicPreviewUrl || null,
      })
      .select("id, profile_id, media_url, thumbnail_url, caption, tags, likes_count, comments_count, shares_count, created_at, music_title, music_artist, music_cover, music_preview_url, profiles!posts_profile_id_fkey(*)")
      .single();

    if (error) throw error;

    return {
      id: data.id,
      profileId: data.profile_id,
      videoUrl: data.media_url,
      thumbnailUrl: data.thumbnail_url,
      caption: data.caption || "",
      hashtags: data.tags || [],
      likesCount: data.likes_count || 0,
      commentsCount: data.comments_count || 0,
      sharesCount: data.shares_count || 0,
      createdAt: data.created_at,
      author: toAuthor(data.profiles),
      isLiked: false,
      isFollowing: false,
      musicTitle: data.music_title || null,
      musicArtist: data.music_artist || null,
      musicCover: data.music_cover || null,
      musicPreviewUrl: data.music_preview_url || null,
    };
  },

  // Equivalent to GET /clips/feed
  async getFeed(query: FeedQuery): Promise<ClipItem[]> {
    const { profileId, limit = 8, offset = 0, excludeClipIds = [] } = query;

    const [interestsResult, blockedResult, likesResult, followsResult, profileResult, postsResult] = await Promise.all([
      sb.from("profile_interests").select("interest_key").eq("profile_id", profileId),
      sb.from("profile_blocks").select("blocked_profile_id").eq("blocker_profile_id", profileId),
      sb.from("clip_likes").select("clip_id").eq("profile_id", profileId),
      sb.from("profile_follows").select("following_profile_id").eq("follower_profile_id", profileId),
      sb.from("profiles").select("gender").eq("id", profileId).maybeSingle(),
      sb
        .from("posts")
        .select("id, profile_id, media_url, thumbnail_url, caption, tags, likes_count, comments_count, shares_count, created_at, music_title, music_artist, music_cover, music_preview_url, profiles!posts_profile_id_fkey(*)")
        .eq("post_type", "clip")
        .order("created_at", { ascending: false })
        .range(offset, offset + limit + 25),
    ]);

    if (postsResult.error) throw postsResult.error;

    const interests = (interestsResult.data || []).map((i: any) => String(i.interest_key || "").toLowerCase());
    const blockedIds = new Set((blockedResult.data || []).map((b: any) => b.blocked_profile_id));
    const liked = new Set<string>((likesResult.data || []).map((l: any) => l.clip_id));
    const following = new Set<string>((followsResult.data || []).map((f: any) => f.following_profile_id));
    const excluded = new Set(excludeClipIds);
    const affinity = getUserAffinity(profileId);

    const filtered = (postsResult.data || [])
      .filter((row: any) => !blockedIds.has(row.profile_id))
      .filter((row: any) => row.media_url)
      .filter((row: any) => !excluded.has(row.id));

    const likedCreatorIds = new Set<string>(
      filtered.filter((r: any) => liked.has(r.id)).map((r: any) => r.profile_id)
    );

    const ctx = {
      profileId,
      userGender: profileResult.data?.gender ?? null,
      interests,
      likedCreatorIds,
      followingIds: following,
      affinity,
    };

    filtered.sort((a: any, b: any) => {
      const scoreB = scoreContentItem(
        {
          id: b.id,
          profileId: b.profile_id,
          caption: b.caption || "",
          tags: b.tags || [],
          likesCount: b.likes_count || 0,
          commentsCount: b.comments_count || 0,
          sharesCount: b.shares_count || 0,
          createdAt: b.created_at,
          authorGender: b.profiles?.gender ?? null,
          musicTitle: b.music_title ?? null,
        },
        ctx
      );
      const scoreA = scoreContentItem(
        {
          id: a.id,
          profileId: a.profile_id,
          caption: a.caption || "",
          tags: a.tags || [],
          likesCount: a.likes_count || 0,
          commentsCount: a.comments_count || 0,
          sharesCount: a.shares_count || 0,
          createdAt: a.created_at,
          authorGender: a.profiles?.gender ?? null,
          musicTitle: a.music_title ?? null,
        },
        ctx
      );
      return scoreB - scoreA;
    });

    return filtered.slice(0, limit).map((row: any) => ({
      id: row.id,
      profileId: row.profile_id,
      videoUrl: row.media_url,
      thumbnailUrl: row.thumbnail_url || "",
      caption: row.caption || "",
      hashtags: row.tags || [],
      likesCount: row.likes_count || 0,
      commentsCount: row.comments_count || 0,
      sharesCount: row.shares_count || 0,
      createdAt: row.created_at,
      author: toAuthor(row.profiles),
      isLiked: liked.has(row.id),
      isFollowing: following.has(row.profile_id),
      musicTitle: row.music_title || null,
      musicArtist: row.music_artist || null,
      musicCover: row.music_cover || null,
      musicPreviewUrl: row.music_preview_url || null,
    }));
  },

  // Equivalent to POST /clips/like
  async toggleLike(clipId: string, profileId: string, wasLiked: boolean): Promise<void> {
    if (wasLiked) {
      await sb.from("clip_likes").delete().eq("clip_id", clipId).eq("profile_id", profileId);
      const { data } = await sb.from("posts").select("likes_count").eq("id", clipId).maybeSingle();
      if (data) await sb.from("posts").update({ likes_count: Math.max((data.likes_count || 0) - 1, 0) }).eq("id", clipId);
      return;
    }
    await sb.from("clip_likes").upsert({ clip_id: clipId, profile_id: profileId });
    const { data } = await sb.from("posts").select("likes_count").eq("id", clipId).maybeSingle();
    if (data) await sb.from("posts").update({ likes_count: (data.likes_count || 0) + 1 }).eq("id", clipId);
  },

  // Equivalent to POST /clips/comment
  async addComment(clipId: string, profileId: string, content: string): Promise<ClipComment> {
    const { data, error } = await sb
      .from("clip_comments")
      .insert({ clip_id: clipId, profile_id: profileId, content: content.trim() })
      .select("id, clip_id, profile_id, content, created_at")
      .single();

    if (error) throw error;

    // Fetch author profile & bump comments_count in parallel
    const [{ data: profile }, { data: postRow }] = await Promise.all([
      sb.from("profiles").select("id, username, display_name, avatar_url").eq("id", profileId).maybeSingle(),
      sb.from("posts").select("comments_count").eq("id", clipId).maybeSingle(),
    ]);

    if (postRow) {
      sb.from("posts")
        .update({ comments_count: (postRow.comments_count || 0) + 1 })
        .eq("id", clipId)
        .then(() => {});
    }

    return {
      id: data.id,
      clipId: data.clip_id,
      profileId: data.profile_id,
      content: data.content,
      createdAt: data.created_at,
      author: toAuthor(profile),
    };
  },

  async getComments(clipId: string, limit = 50): Promise<ClipComment[]> {
    const { data, error } = await sb
      .from("clip_comments")
      .select("id, clip_id, profile_id, content, created_at")
      .eq("clip_id", clipId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    const rows = data || [];
    const profileIds = Array.from(new Set(rows.map((r: any) => r.profile_id).filter(Boolean))) as string[];
    let profileMap = new Map<string, any>();

    if (profileIds.length > 0) {
      const { data: profs } = await sb
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", profileIds);
      profileMap = new Map((profs || []).map((p: any) => [p.id, p]));
    }

    return rows.map((row: any) => ({
      id: row.id,
      clipId: row.clip_id,
      profileId: row.profile_id,
      content: row.content,
      createdAt: row.created_at,
      author: toAuthor(profileMap.get(row.profile_id)),
    }));
  },

  async shareClip(clipId: string): Promise<void> {
    const { data } = await sb.from("posts").select("shares_count").eq("id", clipId).maybeSingle();
    if (!data) return;
    const nextCount = (data.shares_count || 0) + 1;
    await sb.from("posts").update({ shares_count: nextCount }).eq("id", clipId);
  },

  async toggleFollow(currentProfileId: string, creatorProfileId: string, isFollowing: boolean): Promise<void> {
    if (isFollowing) {
      const { error } = await sb
        .from("profile_follows")
        .delete()
        .eq("follower_profile_id", currentProfileId)
        .eq("following_profile_id", creatorProfileId);
      if (error) throw error;
      return;
    }

    const { error } = await sb.from("profile_follows").insert({
      follower_profile_id: currentProfileId,
      following_profile_id: creatorProfileId,
    });
    if (error) throw error;
  },

  async reportClip(clipId: string, reporterProfileId: string, reason: string): Promise<void> {
    const { error } = await sb.from("clip_reports").upsert({
      clip_id: clipId,
      reporter_profile_id: reporterProfileId,
      reason: reason.trim() || "Inappropriate content",
    });
    if (error) throw error;
  },

  async blockCreator(blockerProfileId: string, blockedProfileId: string): Promise<void> {
    const { error } = await sb.from("profile_blocks").upsert({
      blocker_profile_id: blockerProfileId,
      blocked_profile_id: blockedProfileId,
    });
    if (error) throw error;
  },

  // Equivalent to GET /clips/:id
  async getClipById(clipId: string, profileId?: string): Promise<ClipItem | null> {
    const { data, error } = await sb
      .from("posts")
      .select("id, profile_id, media_url, thumbnail_url, caption, tags, likes_count, comments_count, shares_count, created_at, profiles!posts_profile_id_fkey(*)")
      .eq("id", clipId)
      .eq("post_type", "clip")
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    let isLiked = false;
    let isFollowing = false;

    if (profileId) {
      const [likedRes, followRes] = await Promise.all([
        sb.from("clip_likes").select("id").eq("clip_id", clipId).eq("profile_id", profileId).maybeSingle(),
        sb.from("profile_follows").select("id").eq("follower_profile_id", profileId).eq("following_profile_id", data.profile_id).maybeSingle(),
      ]);
      isLiked = Boolean(likedRes.data);
      isFollowing = Boolean(followRes.data);
    }

    return {
      id: data.id,
      profileId: data.profile_id,
      videoUrl: data.media_url,
      thumbnailUrl: data.thumbnail_url || "",
      caption: data.caption || "",
      hashtags: data.tags || [],
      likesCount: data.likes_count || 0,
      commentsCount: data.comments_count || 0,
      sharesCount: data.shares_count || 0,
      createdAt: data.created_at,
      author: toAuthor(data.profiles),
      isLiked,
      isFollowing,
    };
  },

  async getCurrentProfile(): Promise<ClipAuthor | null> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const userId = session.user.id;
    const { data } = await sb.from("profiles").select("id, username, display_name, avatar_url").or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    return data ? toAuthor(data) : null;
  },

  subscribeRealtime(onRefresh: () => void) {
    const channel = supabase
      .channel("clips-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, onRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "clip_likes" }, onRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "clip_comments" }, onRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "profile_follows" }, onRefresh)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
