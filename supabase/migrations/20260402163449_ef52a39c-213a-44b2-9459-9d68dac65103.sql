
-- Drop the duplicate policy on profiles
DROP POLICY IF EXISTS "Allow all access to conversations" ON public.profiles;

-- Create the correct policy on conversations
CREATE POLICY "Allow all access to conversations" ON public.conversations FOR ALL USING (true) WITH CHECK (true);
