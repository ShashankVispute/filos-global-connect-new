-- Generate a safe unique username during signup
CREATE OR REPLACE FUNCTION public.generate_unique_username(base_value text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_base text;
  candidate text;
BEGIN
  normalized_base := lower(regexp_replace(coalesce(base_value, ''), '[^a-zA-Z0-9_]+', '_', 'g'));
  normalized_base := regexp_replace(normalized_base, '^_+|_+$', '', 'g');

  IF normalized_base = '' THEN
    normalized_base := 'user';
  END IF;

  candidate := left(normalized_base, 24);

  WHILE EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE username = candidate
  ) LOOP
    candidate := left(normalized_base, 18) || '_' || substring(md5(random()::text || clock_timestamp()::text) FROM 1 FOR 6);
  END LOOP;

  RETURN candidate;
END;
$$;

-- Recreate signup trigger function without unsupported functions
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  desired_username text;
  desired_display_name text;
BEGIN
  desired_display_name := coalesce(
    nullif(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    split_part(NEW.email, '@', 1)
  );

  desired_username := public.generate_unique_username(
    coalesce(
      nullif(trim(NEW.raw_user_meta_data->>'username'), ''),
      desired_display_name,
      split_part(NEW.email, '@', 1)
    )
  );

  INSERT INTO public.profiles (
    id,
    user_id,
    username,
    display_name,
    avatar_url,
    bio
  ) VALUES (
    NEW.id,
    NEW.id,
    desired_username,
    desired_display_name,
    coalesce(nullif(trim(NEW.raw_user_meta_data->>'avatar_url'), ''), 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || substring(md5(NEW.id::text) FROM 1 FOR 12)),
    ''
  )
  ON CONFLICT (id) DO UPDATE
  SET
    user_id = EXCLUDED.user_id,
    username = EXCLUDED.username,
    display_name = EXCLUDED.display_name,
    avatar_url = EXCLUDED.avatar_url;

  RETURN NEW;
END;
$$;

-- Ensure the signup trigger exists exactly once
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Replace permissive profile policies with owner-safe rules
DROP POLICY IF EXISTS "Allow all access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can create their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;

CREATE POLICY "Profiles are viewable by everyone"
ON public.profiles
FOR SELECT
USING (true);

CREATE POLICY "Users can create their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own profile"
ON public.profiles
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);