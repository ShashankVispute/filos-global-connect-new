CREATE TABLE public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  media_url text NOT NULL,
  media_type text NOT NULL DEFAULT 'image',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours'
);
CREATE TABLE public.story_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, viewer_id)
);
CREATE TABLE public.live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'live',
  peak_viewers integer NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
CREATE TABLE public.live_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  content text NOT NULL,
  kind text NOT NULL DEFAULT 'comment',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.stories, public.story_views, public.live_sessions, public.live_comments TO authenticated;
GRANT ALL ON public.stories, public.story_views, public.live_sessions, public.live_comments TO service_role;

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view stories" ON public.stories FOR SELECT TO authenticated USING (expires_at > now() OR profile_id = auth.uid());
CREATE POLICY "add story" ON public.stories FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid());
CREATE POLICY "delete story" ON public.stories FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "see views" ON public.story_views FOR SELECT TO authenticated USING (viewer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.profile_id = auth.uid()));
CREATE POLICY "record view" ON public.story_views FOR INSERT TO authenticated WITH CHECK (viewer_id = auth.uid());

CREATE POLICY "view lives" ON public.live_sessions FOR SELECT TO authenticated USING (true);
CREATE POLICY "start live" ON public.live_sessions FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());
CREATE POLICY "update live" ON public.live_sessions FOR UPDATE TO authenticated USING (host_id = auth.uid());

CREATE POLICY "view live comments" ON public.live_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "add live comment" ON public.live_comments FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND EXISTS (SELECT 1 FROM public.live_sessions l WHERE l.id = session_id AND l.status = 'live'));

CREATE INDEX ON public.stories (expires_at);
CREATE INDEX ON public.live_comments (session_id, created_at);

ALTER PUBLICATION supabase_realtime ADD TABLE public.stories, public.live_sessions, public.live_comments;