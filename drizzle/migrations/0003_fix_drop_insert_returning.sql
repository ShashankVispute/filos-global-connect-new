DROP POLICY IF EXISTS "view drops" ON public.drops;
CREATE POLICY "view drops" ON public.drops FOR SELECT TO authenticated USING (profile_id = auth.uid() OR public.can_view_drop(id, auth.uid()));