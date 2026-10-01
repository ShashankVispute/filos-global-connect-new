CREATE TABLE public.drops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL,
  title text NOT NULL,
  caption text,
  drop_type text NOT NULL DEFAULT 'friend',
  category text NOT NULL DEFAULT 'events',
  visibility text NOT NULL DEFAULT 'public',
  contribute text NOT NULL DEFAULT 'anyone',
  cover_url text,
  location_name text,
  lat double precision,
  lng double precision,
  music_title text,
  music_artist text,
  stickers jsonb NOT NULL DEFAULT '[]',
  poll jsonb,
  event_info jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours'
);
CREATE TABLE public.drop_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drop_id, profile_id)
);
CREATE TABLE public.drop_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  kind text NOT NULL,
  media_url text,
  text_content text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.drop_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  contribution_id uuid REFERENCES public.drop_contributions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.drop_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.drop_poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  option_index integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drop_id, profile_id)
);
CREATE TABLE public.drop_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drop_id, profile_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.drops, public.drop_members, public.drop_contributions, public.drop_reactions, public.drop_comments, public.drop_poll_votes, public.drop_memories TO authenticated;
GRANT ALL ON public.drops, public.drop_members, public.drop_contributions, public.drop_reactions, public.drop_comments, public.drop_poll_votes, public.drop_memories TO service_role;

ALTER TABLE public.drops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drop_memories ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_view_drop(_drop_id uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.drops d WHERE d.id = _drop_id AND (
      d.profile_id = _uid
      OR EXISTS (SELECT 1 FROM public.drop_memories m WHERE m.drop_id = d.id AND m.profile_id = _uid)
      OR (d.expires_at > now() AND (
        d.visibility IN ('public','nearby')
        OR EXISTS (SELECT 1 FROM public.drop_members dm WHERE dm.drop_id = d.id AND dm.profile_id = _uid)
        OR (d.visibility = 'friends' AND EXISTS (
          SELECT 1 FROM public.profile_follows f
          WHERE (f.follower_profile_id = _uid AND f.following_profile_id = d.profile_id)
             OR (f.follower_profile_id = d.profile_id AND f.following_profile_id = _uid)))
      ))
    )
  )
$$;

CREATE OR REPLACE FUNCTION public.can_contribute_drop(_drop_id uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.drops d WHERE d.id = _drop_id AND d.expires_at > now() AND (
      d.profile_id = _uid
      OR (d.contribute = 'anyone' AND public.can_view_drop(d.id, _uid))
      OR (d.contribute IN ('invited','friends') AND EXISTS (SELECT 1 FROM public.drop_members dm WHERE dm.drop_id = d.id AND dm.profile_id = _uid))
    )
  )
$$;

CREATE POLICY "view drops" ON public.drops FOR SELECT TO authenticated USING (public.can_view_drop(id, auth.uid()));
CREATE POLICY "create drops" ON public.drops FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid());
CREATE POLICY "update own drops" ON public.drops FOR UPDATE TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "delete own drops" ON public.drops FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "view members" ON public.drop_members FOR SELECT TO authenticated USING (public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "join" ON public.drop_members FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "leave" ON public.drop_members FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "view contribs" ON public.drop_contributions FOR SELECT TO authenticated USING (public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "add contrib" ON public.drop_contributions FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND public.can_contribute_drop(drop_id, auth.uid()));
CREATE POLICY "delete own contrib" ON public.drop_contributions FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "view reactions" ON public.drop_reactions FOR SELECT TO authenticated USING (public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "add reaction" ON public.drop_reactions FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "delete own reaction" ON public.drop_reactions FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "view comments" ON public.drop_comments FOR SELECT TO authenticated USING (public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "add comment" ON public.drop_comments FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "delete own comment" ON public.drop_comments FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "view votes" ON public.drop_poll_votes FOR SELECT TO authenticated USING (public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "vote" ON public.drop_poll_votes FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "change vote" ON public.drop_poll_votes FOR UPDATE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "own memories" ON public.drop_memories FOR SELECT TO authenticated USING (profile_id = auth.uid());
CREATE POLICY "save memory" ON public.drop_memories FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid() AND public.can_view_drop(drop_id, auth.uid()));
CREATE POLICY "remove memory" ON public.drop_memories FOR DELETE TO authenticated USING (profile_id = auth.uid());

CREATE INDEX ON public.drops (expires_at);
CREATE INDEX ON public.drop_contributions (drop_id, created_at);
CREATE INDEX ON public.drop_comments (drop_id, created_at);

ALTER PUBLICATION supabase_realtime ADD TABLE public.drop_contributions, public.drop_reactions, public.drop_comments, public.drop_poll_votes, public.drop_members;