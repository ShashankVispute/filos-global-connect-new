ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_mode text NOT NULL DEFAULT 'expressive',
  ADD COLUMN IF NOT EXISTS ui_theme text NOT NULL DEFAULT 'light',
  ADD COLUMN IF NOT EXISTS website text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_profile_mode_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_profile_mode_check CHECK (profile_mode IN ('expressive','classic'));

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_ui_theme_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_ui_theme_check CHECK (ui_theme IN ('light','dark','system'));