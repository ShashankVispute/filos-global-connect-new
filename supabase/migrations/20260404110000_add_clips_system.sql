-- Clips system schema for realtime interactions, follows, moderation, and feed performance.

-- Dedicated storage bucket for short videos and covers.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'clips',
  'clips',
  true,
  104857600,
  ARRAY['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Allow public read for clips media.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Anyone can view clips media'
  ) THEN
    CREATE POLICY "Anyone can view clips media"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'clips');
  END IF;
END
$$;

-- Allow upload for clips media.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Anyone can upload clips media'
  ) THEN
    CREATE POLICY "Anyone can upload clips media"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'clips');
  END IF;
END
$$;

-- Track user likes per clip to support optimistic UI + dedupe.
CREATE TABLE IF NOT EXISTS public.clip_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clip_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (clip_id, profile_id)
);

-- Comments for clips.
CREATE TABLE IF NOT EXISTS public.clip_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clip_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(trim(content)) > 0),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Creator follow relationships.
CREATE TABLE IF NOT EXISTS public.profile_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (follower_profile_id, following_profile_id),
  CHECK (follower_profile_id <> following_profile_id)
);

-- Clip moderation reports.
CREATE TABLE IF NOT EXISTS public.clip_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clip_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reporter_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (clip_id, reporter_profile_id)
);

-- Blocked creators list used to filter feed.
CREATE TABLE IF NOT EXISTS public.profile_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (blocker_profile_id, blocked_profile_id),
  CHECK (blocker_profile_id <> blocked_profile_id)
);

ALTER TABLE public.clip_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clip_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clip_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_blocks ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clip_likes' AND policyname = 'Allow all access clip_likes'
  ) THEN
    CREATE POLICY "Allow all access clip_likes" ON public.clip_likes FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clip_comments' AND policyname = 'Allow all access clip_comments'
  ) THEN
    CREATE POLICY "Allow all access clip_comments" ON public.clip_comments FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profile_follows' AND policyname = 'Allow all access profile_follows'
  ) THEN
    CREATE POLICY "Allow all access profile_follows" ON public.profile_follows FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clip_reports' AND policyname = 'Allow all access clip_reports'
  ) THEN
    CREATE POLICY "Allow all access clip_reports" ON public.clip_reports FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profile_blocks' AND policyname = 'Allow all access profile_blocks'
  ) THEN
    CREATE POLICY "Allow all access profile_blocks" ON public.profile_blocks FOR ALL USING (true) WITH CHECK (true);
  END IF;
END
$$;

-- Fast pagination and interaction lookups.
CREATE INDEX IF NOT EXISTS idx_posts_clip_created_at ON public.posts(post_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_clip_profile ON public.posts(post_type, profile_id);
CREATE INDEX IF NOT EXISTS idx_clip_likes_clip ON public.clip_likes(clip_id);
CREATE INDEX IF NOT EXISTS idx_clip_comments_clip ON public.clip_comments(clip_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_follows_following ON public.profile_follows(following_profile_id);
CREATE INDEX IF NOT EXISTS idx_profile_blocks_blocker ON public.profile_blocks(blocker_profile_id);

-- Enable realtime for interaction tables.
ALTER PUBLICATION supabase_realtime ADD TABLE public.clip_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.clip_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profile_follows;

-- Keep post counters in sync with interaction tables.
CREATE OR REPLACE FUNCTION public.sync_clip_like_count()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET likes_count = COALESCE(likes_count, 0) + 1 WHERE id = NEW.clip_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET likes_count = GREATEST(COALESCE(likes_count, 0) - 1, 0) WHERE id = OLD.clip_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_clip_like_count ON public.clip_likes;
CREATE TRIGGER trg_sync_clip_like_count
AFTER INSERT OR DELETE ON public.clip_likes
FOR EACH ROW EXECUTE FUNCTION public.sync_clip_like_count();

CREATE OR REPLACE FUNCTION public.sync_clip_comment_count()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comments_count = COALESCE(comments_count, 0) + 1 WHERE id = NEW.clip_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET comments_count = GREATEST(COALESCE(comments_count, 0) - 1, 0) WHERE id = OLD.clip_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_clip_comment_count ON public.clip_comments;
CREATE TRIGGER trg_sync_clip_comment_count
AFTER INSERT OR DELETE ON public.clip_comments
FOR EACH ROW EXECUTE FUNCTION public.sync_clip_comment_count();
