-- Nempo.id schema baseline — restricted public access
--
-- Regenerated on 2026-12-05 from the running Lovable Database after a remix,
-- because the original baseline files did not survive the copy. The rules below
-- are the authoring form of what the running database enforces today.
--
-- Nothing here changes an administrator policy: admins keep full access.

-- Community applications: an anonymous visitor may submit one, but only a
-- complete and plausible one. The form's own choices are the allowed values.
ALTER POLICY "Anyone can apply" ON public.community_applications
WITH CHECK (
  char_length(btrim(full_name)) BETWEEN 3 AND 100
  AND char_length(email) <= 255
  AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  AND char_length(whatsapp) BETWEEN 9 AND 16
  AND whatsapp ~ '^[0-9+[:space:]-]+$'
  AND interest IN (
    'Designer',
    'Web Developer',
    'Content Creator',
    'Videografer dan Fotographer',
    'Marketing',
    'Event Management'
  )
  AND origin_type IS NOT NULL
  AND origin_type IN ('Sekolah', 'Kuliah', 'Umum')
  AND char_length(coalesce(origin_name, '')) <= 150
  AND (origin_type = 'Umum' OR char_length(btrim(coalesce(origin_name, ''))) > 0)
  AND char_length(coalesce(hobby, '')) <= 200
  AND char_length(coalesce(reason, '')) <= 1000
);

-- Site settings are no longer readable by the public. The policy is dropped and
-- the leftover table-level read right is taken back as well.
DROP POLICY "Public can read site_settings" ON public.site_settings;
REVOKE SELECT ON public.site_settings FROM anon;

-- Ticket types are only exposed while both the ticket and its event are active.
ALTER POLICY "Public can read event_tickets" ON public.event_tickets
USING (
  active IS TRUE
  AND EXISTS (
    SELECT 1 FROM public.events event
    WHERE event.id = event_tickets.event_id AND event.active IS TRUE
  )
);
