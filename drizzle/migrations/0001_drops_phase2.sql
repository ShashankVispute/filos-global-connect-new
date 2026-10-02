ALTER TABLE public.drops ADD COLUMN IF NOT EXISTS challenge text;
CREATE INDEX IF NOT EXISTS drops_challenge_idx ON public.drops (challenge);

CREATE TABLE public.drop_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL UNIQUE REFERENCES public.drops(id) ON DELETE CASCADE,
  summary text NOT NULL,
  best_moments jsonb NOT NULL DEFAULT '[]',
  groups jsonb NOT NULL DEFAULT '[]',
  translation jsonb,
  contribution_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.drop_highlights TO authenticated;
GRANT ALL ON public.drop_highlights TO service_role;
ALTER TABLE public.drop_highlights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view highlights" ON public.drop_highlights FOR SELECT TO authenticated USING (public.can_view_drop(drop_id, auth.uid()));

CREATE TABLE public.drop_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL,
  actor_id uuid,
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  kind text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.drop_notifications TO authenticated;
GRANT ALL ON public.drop_notifications TO service_role;
ALTER TABLE public.drop_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notifs" ON public.drop_notifications FOR SELECT TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY "mark notifs" ON public.drop_notifications FOR UPDATE TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY "delete notifs" ON public.drop_notifications FOR DELETE TO authenticated USING (recipient_id = auth.uid());
CREATE INDEX ON public.drop_notifications (recipient_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.notify_drop_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid;
BEGIN
  SELECT profile_id INTO owner FROM public.drops WHERE id = NEW.drop_id;
  IF owner IS NOT NULL AND owner <> NEW.profile_id THEN
    INSERT INTO public.drop_notifications (recipient_id, actor_id, drop_id, kind)
    VALUES (owner, NEW.profile_id, NEW.drop_id, CASE TG_TABLE_NAME WHEN 'drop_members' THEN 'join' WHEN 'drop_contributions' THEN 'contribution' ELSE 'comment' END);
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER drop_members_notify AFTER INSERT ON public.drop_members FOR EACH ROW EXECUTE FUNCTION public.notify_drop_activity();
CREATE TRIGGER drop_contrib_notify AFTER INSERT ON public.drop_contributions FOR EACH ROW EXECUTE FUNCTION public.notify_drop_activity();
CREATE TRIGGER drop_comment_notify AFTER INSERT ON public.drop_comments FOR EACH ROW EXECUTE FUNCTION public.notify_drop_activity();
CREATE TRIGGER drop_highlights_updated BEFORE UPDATE ON public.drop_highlights FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.drop_notifications;