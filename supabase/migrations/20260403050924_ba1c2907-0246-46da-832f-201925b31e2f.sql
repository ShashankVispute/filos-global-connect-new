
-- Profile themes table
CREATE TABLE public.profile_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme_key text NOT NULL DEFAULT 'sunset',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id)
);

-- Profile interests table
CREATE TABLE public.profile_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  interest_key text NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id, interest_key)
);

-- Top friends table
CREATE TABLE public.top_friends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id, friend_profile_id)
);

-- Profile status table (mood/currently doing)
CREATE TABLE public.profile_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status_emoji text DEFAULT '😊',
  status_text text DEFAULT '',
  currently_doing text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id)
);

-- Profile widgets toggle table
CREATE TABLE public.profile_widgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  widget_key text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id, widget_key)
);

-- Enable RLS on all tables
ALTER TABLE public.profile_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.top_friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_widgets ENABLE ROW LEVEL SECURITY;

-- Open access policies (no auth yet)
CREATE POLICY "Allow all access to profile_themes" ON public.profile_themes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to profile_interests" ON public.profile_interests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to top_friends" ON public.top_friends FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to profile_status" ON public.profile_status FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to profile_widgets" ON public.profile_widgets FOR ALL USING (true) WITH CHECK (true);

-- Enable realtime for status updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.profile_status;

-- Add update triggers
CREATE TRIGGER update_profile_themes_updated_at BEFORE UPDATE ON public.profile_themes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_profile_status_updated_at BEFORE UPDATE ON public.profile_status FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
