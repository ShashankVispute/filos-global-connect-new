
-- clip_likes table
CREATE TABLE public.clip_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clip_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(clip_id, profile_id)
);
ALTER TABLE public.clip_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to clip_likes" ON public.clip_likes FOR ALL TO public USING (true) WITH CHECK (true);

-- clip_comments table
CREATE TABLE public.clip_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clip_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.clip_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to clip_comments" ON public.clip_comments FOR ALL TO public USING (true) WITH CHECK (true);

-- profile_follows table
CREATE TABLE public.profile_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_profile_id uuid NOT NULL,
  following_profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_profile_id, following_profile_id)
);
ALTER TABLE public.profile_follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to profile_follows" ON public.profile_follows FOR ALL TO public USING (true) WITH CHECK (true);

-- profile_blocks table
CREATE TABLE public.profile_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_profile_id uuid NOT NULL,
  blocked_profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(blocker_profile_id, blocked_profile_id)
);
ALTER TABLE public.profile_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to profile_blocks" ON public.profile_blocks FOR ALL TO public USING (true) WITH CHECK (true);

-- clip_reports table
CREATE TABLE public.clip_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clip_id uuid NOT NULL,
  reporter_profile_id uuid NOT NULL,
  reason text NOT NULL DEFAULT 'Inappropriate content',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(clip_id, reporter_profile_id)
);
ALTER TABLE public.clip_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to clip_reports" ON public.clip_reports FOR ALL TO public USING (true) WITH CHECK (true);

-- post_saves (bookmarks) table
CREATE TABLE public.post_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(post_id, profile_id)
);
ALTER TABLE public.post_saves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to post_saves" ON public.post_saves FOR ALL TO public USING (true) WITH CHECK (true);

-- post_likes table
CREATE TABLE public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(post_id, profile_id)
);
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to post_likes" ON public.post_likes FOR ALL TO public USING (true) WITH CHECK (true);

-- Enable realtime for interaction tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.clip_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.clip_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profile_follows;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_saves;
