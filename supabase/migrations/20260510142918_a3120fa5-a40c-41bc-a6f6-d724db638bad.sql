-- Account type on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'user';
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_account_type_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_account_type_check
    CHECK (account_type IN ('user','msme','creator'));

-- Business profiles
CREATE TABLE IF NOT EXISTS public.business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE,
  business_name text NOT NULL,
  category text,
  website text,
  description text,
  logo_url text,
  contact_email text,
  contact_phone text,
  location text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Business profiles are public" ON public.business_profiles;
CREATE POLICY "Business profiles are public"
  ON public.business_profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Owner inserts business profile" ON public.business_profiles;
CREATE POLICY "Owner inserts business profile"
  ON public.business_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = profile_id);
DROP POLICY IF EXISTS "Owner updates business profile" ON public.business_profiles;
CREATE POLICY "Owner updates business profile"
  ON public.business_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);
DROP POLICY IF EXISTS "Owner deletes business profile" ON public.business_profiles;
CREATE POLICY "Owner deletes business profile"
  ON public.business_profiles FOR DELETE TO authenticated
  USING (auth.uid() = profile_id);

-- Creator profiles
CREATE TABLE IF NOT EXISTS public.creator_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE,
  niche text,
  categories text[] NOT NULL DEFAULT '{}',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  media_kit_url text,
  audience_demographics jsonb NOT NULL DEFAULT '{}'::jsonb,
  rate_card jsonb NOT NULL DEFAULT '{}'::jsonb,
  follower_count integer NOT NULL DEFAULT 0,
  engagement_rate numeric NOT NULL DEFAULT 0,
  location text,
  platforms text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Creator profiles are public" ON public.creator_profiles;
CREATE POLICY "Creator profiles are public"
  ON public.creator_profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Owner inserts creator profile" ON public.creator_profiles;
CREATE POLICY "Owner inserts creator profile"
  ON public.creator_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = profile_id);
DROP POLICY IF EXISTS "Owner updates creator profile" ON public.creator_profiles;
CREATE POLICY "Owner updates creator profile"
  ON public.creator_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);
DROP POLICY IF EXISTS "Owner deletes creator profile" ON public.creator_profiles;
CREATE POLICY "Owner deletes creator profile"
  ON public.creator_profiles FOR DELETE TO authenticated
  USING (auth.uid() = profile_id);

-- Campaigns (brand-posted deals)
CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_profile_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  brief_url text,
  collaboration_type text NOT NULL DEFAULT 'sponsored_post'
    CHECK (collaboration_type IN ('sponsored_post','affiliate','product_review','long_term','exclusive')),
  budget_min numeric,
  budget_max numeric,
  target_niches text[] NOT NULL DEFAULT '{}',
  target_locations text[] NOT NULL DEFAULT '{}',
  follower_min integer NOT NULL DEFAULT 0,
  follower_max integer,
  platforms text[] NOT NULL DEFAULT '{}',
  is_exclusive boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('draft','open','closed','completed')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS campaigns_status_idx ON public.campaigns(status, created_at DESC);
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Open campaigns are public" ON public.campaigns;
CREATE POLICY "Open campaigns are public"
  ON public.campaigns FOR SELECT
  USING (
    status IN ('open','closed','completed')
    OR business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
  );
DROP POLICY IF EXISTS "Brand owner manages campaigns" ON public.campaigns;
CREATE POLICY "Brand owner manages campaigns"
  ON public.campaigns FOR ALL TO authenticated
  USING (business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid()))
  WITH CHECK (business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid()));

-- Collab requests
CREATE TABLE IF NOT EXISTS public.collab_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  business_profile_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  creator_profile_id uuid NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  initiated_by text NOT NULL CHECK (initiated_by IN ('brand','creator')),
  message text,
  offer_amount numeric,
  deliverables jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','rejected','negotiating','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS collab_requests_brand_idx ON public.collab_requests(business_profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS collab_requests_creator_idx ON public.collab_requests(creator_profile_id, created_at DESC);
ALTER TABLE public.collab_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Participants read collab requests" ON public.collab_requests;
CREATE POLICY "Participants read collab requests"
  ON public.collab_requests FOR SELECT TO authenticated
  USING (
    business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
    OR creator_profile_id IN (SELECT id FROM public.creator_profiles WHERE profile_id = auth.uid())
  );
DROP POLICY IF EXISTS "Participants insert collab requests" ON public.collab_requests;
CREATE POLICY "Participants insert collab requests"
  ON public.collab_requests FOR INSERT TO authenticated
  WITH CHECK (
    business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
    OR creator_profile_id IN (SELECT id FROM public.creator_profiles WHERE profile_id = auth.uid())
  );
DROP POLICY IF EXISTS "Participants update collab requests" ON public.collab_requests;
CREATE POLICY "Participants update collab requests"
  ON public.collab_requests FOR UPDATE TO authenticated
  USING (
    business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
    OR creator_profile_id IN (SELECT id FROM public.creator_profiles WHERE profile_id = auth.uid())
  )
  WITH CHECK (
    business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
    OR creator_profile_id IN (SELECT id FROM public.creator_profiles WHERE profile_id = auth.uid())
  );

-- Collab messages
CREATE TABLE IF NOT EXISTS public.collab_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.collab_requests(id) ON DELETE CASCADE,
  sender_profile_id uuid NOT NULL,
  content text NOT NULL DEFAULT '',
  attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS collab_messages_req_idx ON public.collab_messages(request_id, created_at);
ALTER TABLE public.collab_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Participants read collab messages" ON public.collab_messages;
CREATE POLICY "Participants read collab messages"
  ON public.collab_messages FOR SELECT TO authenticated
  USING (
    request_id IN (
      SELECT cr.id FROM public.collab_requests cr
      WHERE cr.business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
         OR cr.creator_profile_id IN (SELECT id FROM public.creator_profiles WHERE profile_id = auth.uid())
    )
  );
DROP POLICY IF EXISTS "Sender writes collab message" ON public.collab_messages;
CREATE POLICY "Sender writes collab message"
  ON public.collab_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_profile_id = auth.uid() AND
    request_id IN (
      SELECT cr.id FROM public.collab_requests cr
      WHERE cr.business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
         OR cr.creator_profile_id IN (SELECT id FROM public.creator_profiles WHERE profile_id = auth.uid())
    )
  );

-- Creator shortlist
CREATE TABLE IF NOT EXISTS public.creator_shortlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_profile_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  creator_profile_id uuid NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(business_profile_id, creator_profile_id)
);
ALTER TABLE public.creator_shortlist ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Brand owner manages shortlist" ON public.creator_shortlist;
CREATE POLICY "Brand owner manages shortlist"
  ON public.creator_shortlist FOR ALL TO authenticated
  USING (business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid()))
  WITH CHECK (business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid()));

-- Ad campaigns
CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_profile_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  caption text,
  creative_url text,
  click_url text,
  target jsonb NOT NULL DEFAULT '{}'::jsonb,
  budget numeric,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','live','paused','completed')),
  starts_at timestamptz,
  ends_at timestamptz,
  impressions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Live ads are public" ON public.ad_campaigns;
CREATE POLICY "Live ads are public"
  ON public.ad_campaigns FOR SELECT
  USING (
    status = 'live'
    OR business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid())
  );
DROP POLICY IF EXISTS "Brand owner manages ads" ON public.ad_campaigns;
CREATE POLICY "Brand owner manages ads"
  ON public.ad_campaigns FOR ALL TO authenticated
  USING (business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid()))
  WITH CHECK (business_profile_id IN (SELECT id FROM public.business_profiles WHERE profile_id = auth.uid()));

-- updated_at triggers
DROP TRIGGER IF EXISTS bp_set_updated_at ON public.business_profiles;
CREATE TRIGGER bp_set_updated_at BEFORE UPDATE ON public.business_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS cp_set_updated_at ON public.creator_profiles;
CREATE TRIGGER cp_set_updated_at BEFORE UPDATE ON public.creator_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS camp_set_updated_at ON public.campaigns;
CREATE TRIGGER camp_set_updated_at BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS cr_set_updated_at ON public.collab_requests;
CREATE TRIGGER cr_set_updated_at BEFORE UPDATE ON public.collab_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS ad_set_updated_at ON public.ad_campaigns;
CREATE TRIGGER ad_set_updated_at BEFORE UPDATE ON public.ad_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();