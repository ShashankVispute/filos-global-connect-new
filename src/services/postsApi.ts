import { supabase } from "@/integrations/supabase/client";
import { getUserAffinity, recordLikeAffinity, scoreContentItem } from "@/services/recommendationEngine";

export interface PostItem {
  id: string;
  profileId: string;
  postType: string;
  caption: string;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  isLiked: boolean;
  isSaved: boolean;
}

const sb = supabase as any;

const toAuthor = (p: any) => ({
  id: p?.id ?? "",
  username: p?.username ?? "user",
  displayName: p?.display_name ?? "User",
  avatarUrl: p?.avatar_url || "/placeholder.svg",
});

export const postsApi = {
  async getFeed(profileId: string, limit = 20, offset = 0): Promise<PostItem[]> {
    const [postsRes, likesRes, savesRes, interestsRes, profileRes, followsRes] = await Promise.all([
      sb
        .from("posts")
        .select("id, profile_id, post_type, caption, media_url, thumbnail_url, tags, likes_count, comments_count, shares_count, created_at, music_title, profiles!posts_profile_id_fkey(*)")
        .order("created_at", { ascending: false })
        .range(offset, offset + limit + 25),
      sb.from("post_likes").select("post_id").eq("profile_id", profileId),
      sb.from("post_saves").select("post_id").eq("profile_id", profileId),
      sb.from("profile_interests").select("interest_key").eq("profile_id", profileId),
      sb.from("profiles").select("gender").eq("id", profileId).maybeSingle(),
      sb.from("profile_follows").select("following_profile_id").eq("follower_profile_id", profileId),
    ]);

    if (postsRes.error) throw postsRes.error;

    const likedIds = new Set<string>((likesRes.data || []).map((l: any) => l.post_id));
    const savedIds = new Set<string>((savesRes.data || []).map((s: any) => s.post_id));
    const interests = (interestsRes.data || []).map((i: any) => String(i.interest_key || "").toLowerCase());
    const followingIds = new Set<string>((followsRes.data || []).map((f: any) => f.following_profile_id));
    const affinity = getUserAffinity(profileId);
    const rows: any[] = postsRes.data || [];

    const likedCreatorIds = new Set<string>(
      rows.filter((r) => likedIds.has(r.id)).map((r) => r.profile_id)
    );

    const ctx = {
      profileId,
      userGender: profileRes.data?.gender ?? null,
      interests,
      likedCreatorIds,
      followingIds,
      affinity,
    };

    const ranked = [...rows].sort((a, b) => {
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
      return scoreB - scoreA;
    });

    return ranked.slice(0, limit).map((row: any) => ({
      id: row.id,
      profileId: row.profile_id,
      postType: row.post_type,
      caption: row.caption || "",
      mediaUrl: row.media_url,
      thumbnailUrl: row.thumbnail_url,
      tags: row.tags || [],
      likesCount: row.likes_count || 0,
      commentsCount: row.comments_count || 0,
      sharesCount: row.shares_count || 0,
      createdAt: row.created_at,
      author: toAuthor(row.profiles),
      isLiked: likedIds.has(row.id),
      isSaved: savedIds.has(row.id),
    }));
  },

  async toggleLike(postId: string, profileId: string, isLiked: boolean): Promise<void> {
    if (isLiked) {
      await sb.from("post_likes").delete().eq("post_id", postId).eq("profile_id", profileId);
      await sb.from("posts").update({ likes_count: Math.max(0, (await sb.from("posts").select("likes_count").eq("id", postId).single()).data?.likes_count - 1 || 0) }).eq("id", postId);
    } else {
      await sb.from("post_likes").insert({ post_id: postId, profile_id: profileId });
      const { data } = await sb.from("posts").select("likes_count, tags, caption, music_title").eq("id", postId).single();
      await sb.from("posts").update({ likes_count: (data?.likes_count || 0) + 1 }).eq("id", postId);
      if (data) {
        recordLikeAffinity(profileId, data.tags || [], data.caption || "", data.music_title || null);
      }
    }
  },

  async toggleSave(postId: string, profileId: string, isSaved: boolean): Promise<void> {
    if (isSaved) {
      await sb.from("post_saves").delete().eq("post_id", postId).eq("profile_id", profileId);
    } else {
      await sb.from("post_saves").insert({ post_id: postId, profile_id: profileId });
    }
  },

  async getSavedPosts(profileId: string): Promise<PostItem[]> {
    const { data: saves } = await sb.from("post_saves").select("post_id").eq("profile_id", profileId);
    if (!saves || saves.length === 0) return [];

    const postIds = saves.map((s: any) => s.post_id);
    const { data: posts } = await sb
      .from("posts")
      .select("id, profile_id, post_type, caption, media_url, thumbnail_url, tags, likes_count, comments_count, shares_count, created_at, profiles!posts_profile_id_fkey(*)")
      .in("id", postIds);

    const { data: likes } = await sb.from("post_likes").select("post_id").eq("profile_id", profileId);
    const likedIds = new Set((likes || []).map((l: any) => l.post_id));
    const savedIds = new Set(postIds);

    return (posts || []).map((row: any) => ({
      id: row.id,
      profileId: row.profile_id,
      postType: row.post_type,
      caption: row.caption || "",
      mediaUrl: row.media_url,
      thumbnailUrl: row.thumbnail_url,
      tags: row.tags || [],
      likesCount: row.likes_count || 0,
      commentsCount: row.comments_count || 0,
      sharesCount: row.shares_count || 0,
      createdAt: row.created_at,
      author: toAuthor(row.profiles),
      isLiked: likedIds.has(row.id),
      isSaved: savedIds.has(row.id),
    }));
  },

  async getCurrentProfileId(): Promise<string | null> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const userId = session.user.id;
    const { data } = await sb.from("profiles").select("id").or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    return data?.id || null;
  },
};
