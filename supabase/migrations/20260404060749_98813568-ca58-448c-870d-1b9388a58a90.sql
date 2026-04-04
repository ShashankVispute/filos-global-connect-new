
-- Add new profile fields
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS age integer,
ADD COLUMN IF NOT EXISTS birthday text,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS relationship_status text DEFAULT 'single',
ADD COLUMN IF NOT EXISTS joined_at timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS currently_watching text,
ADD COLUMN IF NOT EXISTS currently_watching_cover text,
ADD COLUMN IF NOT EXISTS currently_listening_title text,
ADD COLUMN IF NOT EXISTS currently_listening_artist text,
ADD COLUMN IF NOT EXISTS currently_listening_cover text;

-- Create posts table
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_type text NOT NULL DEFAULT 'thought' CHECK (post_type IN ('thought', 'photo', 'clip')),
  caption text DEFAULT '',
  media_url text,
  thumbnail_url text,
  tags text[] DEFAULT '{}',
  likes_count integer DEFAULT 0,
  comments_count integer DEFAULT 0,
  shares_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to posts"
ON public.posts FOR ALL
USING (true)
WITH CHECK (true);

-- Enable realtime for posts
ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;

-- Create storage bucket for media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  52428800,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
);

-- Storage policies for media bucket
CREATE POLICY "Anyone can view media"
ON storage.objects FOR SELECT
USING (bucket_id = 'media');

CREATE POLICY "Anyone can upload media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'media');

CREATE POLICY "Anyone can delete own media"
ON storage.objects FOR DELETE
USING (bucket_id = 'media');
