-- Automatically delete Drops once their 24-hour expires_at timestamp passes
CREATE OR REPLACE FUNCTION public.delete_expired_drops()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.drops
  WHERE expires_at <= now();
END;
$$;

-- Schedule hourly cleanup with pg_cron when available
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'delete-expired-drops-hourly',
      '0 * * * *',
      'SELECT public.delete_expired_drops();'
    );
  END IF;
END;
$$;
