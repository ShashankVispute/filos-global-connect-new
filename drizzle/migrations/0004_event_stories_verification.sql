CREATE OR REPLACE FUNCTION public.distance_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
RETURNS double precision LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT 6371000 * 2 * asin(sqrt(power(sin(radians(lat2 - lat1) / 2), 2) + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

ALTER TABLE public.stories
  ADD COLUMN IF NOT EXISTS event_drop_id uuid REFERENCES public.drops(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'everyone',
  ADD COLUMN IF NOT EXISTS lat double precision,
  ADD COLUMN IF NOT EXISTS lng double precision,
  ADD COLUMN IF NOT EXISTS captured_in_app boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS media_hash text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verification_reasons jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.stories ADD CONSTRAINT stories_visibility_chk CHECK (visibility IN ('everyone','public','private'));
CREATE INDEX IF NOT EXISTS stories_event_idx ON public.stories(event_drop_id);
CREATE INDEX IF NOT EXISTS stories_hash_idx ON public.stories(media_hash);

ALTER TABLE public.live_sessions
  ADD COLUMN IF NOT EXISTS event_drop_id uuid REFERENCES public.drops(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS lat double precision,
  ADD COLUMN IF NOT EXISTS lng double precision,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verification_reasons jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.drops
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verification_reasons jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE public.event_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  distance_m double precision,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (drop_id, profile_id)
);
GRANT SELECT, INSERT, UPDATE ON public.event_checkins TO authenticated;
GRANT ALL ON public.event_checkins TO service_role;
ALTER TABLE public.event_checkins ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.story_audience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, profile_id)
);
GRANT SELECT, INSERT, DELETE ON public.story_audience TO authenticated;
GRANT ALL ON public.story_audience TO service_role;
ALTER TABLE public.story_audience ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_event_attendee(_drop_id uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.event_checkins c WHERE c.drop_id = _drop_id AND c.profile_id = _uid AND c.verified)
      OR EXISTS (SELECT 1 FROM public.drops d WHERE d.id = _drop_id AND d.profile_id = _uid)
$$;

CREATE OR REPLACE FUNCTION public.can_view_story(_story_id uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.stories s WHERE s.id = _story_id AND (
    s.profile_id = _uid OR (s.expires_at > now() AND (
      s.visibility IN ('everyone','public')
      OR (s.event_drop_id IS NOT NULL AND public.is_event_attendee(s.event_drop_id, _uid))
      OR EXISTS (SELECT 1 FROM public.story_audience a WHERE a.story_id = s.id AND a.profile_id = _uid)
    ))))
$$;

CREATE OR REPLACE FUNCTION public.checkin_compute()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d record;
BEGIN
  SELECT * INTO d FROM public.drops WHERE id = NEW.drop_id;
  IF d.lat IS NULL OR d.lng IS NULL THEN
    NEW.distance_m := NULL; NEW.verified := false;
  ELSE
    NEW.distance_m := public.distance_m(NEW.lat, NEW.lng, d.lat, d.lng);
    NEW.verified := NEW.distance_m <= 1000 AND d.expires_at > now();
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER event_checkins_compute BEFORE INSERT OR UPDATE ON public.event_checkins FOR EACH ROW EXECUTE FUNCTION public.checkin_compute();

CREATE OR REPLACE FUNCTION public.story_verify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d record; reasons jsonb := '[]'::jsonb; ok boolean := true; dist double precision;
BEGIN
  IF NOT NEW.captured_in_app THEN ok := false; reasons := reasons || '"Not captured with the in-app camera"'::jsonb; END IF;
  IF NEW.media_hash IS NOT NULL AND EXISTS (SELECT 1 FROM public.stories s WHERE s.media_hash = NEW.media_hash AND s.profile_id <> NEW.profile_id) THEN
    ok := false; reasons := reasons || '"Same media was already posted by someone else"'::jsonb;
  END IF;
  IF NEW.event_drop_id IS NOT NULL THEN
    SELECT * INTO d FROM public.drops WHERE id = NEW.event_drop_id;
    IF d.id IS NULL OR d.expires_at <= now() THEN ok := false; reasons := reasons || '"Event is not live"'::jsonb;
    ELSIF NEW.lat IS NULL OR d.lat IS NULL THEN ok := false; reasons := reasons || '"No location to confirm presence"'::jsonb;
    ELSE
      dist := public.distance_m(NEW.lat, NEW.lng, d.lat, d.lng);
      IF dist > 1000 THEN ok := false; reasons := reasons || '"Posted away from the event location"'::jsonb;
      ELSE
        INSERT INTO public.event_checkins (drop_id, profile_id, lat, lng) VALUES (d.id, NEW.profile_id, NEW.lat, NEW.lng)
        ON CONFLICT (drop_id, profile_id) DO UPDATE SET lat = EXCLUDED.lat, lng = EXCLUDED.lng;
      END IF;
    END IF;
  ELSIF NEW.lat IS NULL THEN ok := false; reasons := reasons || '"No location"'::jsonb;
  END IF;
  NEW.verification_status := CASE WHEN ok THEN 'verified' ELSE 'unverified' END;
  NEW.verification_reasons := reasons;
  RETURN NEW;
END $$;
CREATE TRIGGER stories_verify BEFORE INSERT ON public.stories FOR EACH ROW EXECUTE FUNCTION public.story_verify();

CREATE OR REPLACE FUNCTION public.live_verify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d record; reasons jsonb := '[]'::jsonb; ok boolean := true;
BEGIN
  IF NEW.lat IS NULL THEN ok := false; reasons := reasons || '"No location shared"'::jsonb; END IF;
  IF NEW.event_drop_id IS NOT NULL THEN
    SELECT * INTO d FROM public.drops WHERE id = NEW.event_drop_id;
    IF d.id IS NULL OR d.lat IS NULL OR NEW.lat IS NULL OR public.distance_m(NEW.lat, NEW.lng, d.lat, d.lng) > 1000 THEN
      ok := false; reasons := reasons || '"Not at the event location"'::jsonb;
    END IF;
  END IF;
  NEW.verification_status := CASE WHEN ok THEN 'verified' ELSE 'unverified' END;
  NEW.verification_reasons := reasons;
  RETURN NEW;
END $$;
CREATE TRIGGER live_verify_trg BEFORE INSERT OR UPDATE OF lat, lng, event_drop_id ON public.live_sessions FOR EACH ROW EXECUTE FUNCTION public.live_verify();

CREATE OR REPLACE FUNCTION public.drop_verify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE reasons jsonb := '[]'::jsonb;
BEGIN
  IF NEW.lat IS NULL THEN reasons := reasons || '"Organizer location not confirmed"'::jsonb; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = NEW.profile_id AND u.email_confirmed_at IS NOT NULL) THEN
    reasons := reasons || '"Organizer account not confirmed"'::jsonb;
  END IF;
  NEW.verification_status := CASE WHEN jsonb_array_length(reasons) = 0 THEN 'verified' ELSE 'unverified' END;
  NEW.verification_reasons := reasons;
  RETURN NEW;
END $$;
CREATE TRIGGER drops_verify BEFORE INSERT OR UPDATE OF lat, lng ON public.drops FOR EACH ROW EXECUTE FUNCTION public.drop_verify();

CREATE POLICY "own checkins or organizer" ON public.event_checkins FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR EXISTS (SELECT 1 FROM public.drops d WHERE d.id = drop_id AND d.profile_id = auth.uid()));
CREATE POLICY "check in self" ON public.event_checkins FOR INSERT TO authenticated WITH CHECK (profile_id = auth.uid());
CREATE POLICY "update own checkin" ON public.event_checkins FOR UPDATE TO authenticated USING (profile_id = auth.uid());

CREATE POLICY "see audience" ON public.story_audience FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.profile_id = auth.uid()));
CREATE POLICY "owner adds audience" ON public.story_audience FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.profile_id = auth.uid()));
CREATE POLICY "owner removes audience" ON public.story_audience FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.profile_id = auth.uid()));

DROP POLICY IF EXISTS "view stories" ON public.stories;
CREATE POLICY "view stories" ON public.stories FOR SELECT TO authenticated USING (public.can_view_story(id, auth.uid()));