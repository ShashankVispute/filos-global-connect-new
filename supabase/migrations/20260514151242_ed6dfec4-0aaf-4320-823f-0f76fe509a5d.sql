
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS views_count integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  parent_comment_id uuid,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON public.post_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_parent ON public.post_comments(parent_comment_id);

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments are public read" ON public.post_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users insert own comments" ON public.post_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Owners update own comments" ON public.post_comments FOR UPDATE TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Owners delete own comments" ON public.post_comments FOR DELETE TO authenticated USING (auth.uid() = profile_id);

CREATE TABLE IF NOT EXISTS public.post_boosts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  budget numeric NOT NULL DEFAULT 0,
  duration_days integer NOT NULL DEFAULT 1,
  target_audience text,
  status text NOT NULL DEFAULT 'active',
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  estimated_reach integer NOT NULL DEFAULT 0,
  impressions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'paid_mock',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_post_boosts_post ON public.post_boosts(post_id);
CREATE INDEX IF NOT EXISTS idx_post_boosts_profile ON public.post_boosts(profile_id);

ALTER TABLE public.post_boosts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Boosts public read" ON public.post_boosts FOR SELECT USING (true);
CREATE POLICY "Owner inserts own boost" ON public.post_boosts FOR INSERT TO authenticated WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Owner updates own boost" ON public.post_boosts FOR UPDATE TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Owner deletes own boost" ON public.post_boosts FOR DELETE TO authenticated USING (auth.uid() = profile_id);

CREATE TRIGGER trg_post_comments_updated BEFORE UPDATE ON public.post_comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_post_boosts_updated BEFORE UPDATE ON public.post_boosts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
