GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
DO $migration$
DECLARE t text;
BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' LOOP
  EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role',t);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  IF t NOT IN ('ggs_booking_hits','ggs_sales','raksa_titik_sampah') THEN
   EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated',t);
  END IF;
 END LOOP;
 FOREACH t IN ARRAY ARRAY['banners','berita','digital_services','event_tickets','events','influencers','kamus_sunda','kuliner','page_content','partners','penginapan','perlombaan','portfolio_events','price_list','promo_banners','talents','transportasi','vouchers','wisata'] LOOP
  EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon',t);
 END LOOP;
END $migration$;
GRANT INSERT ON public.community_applications, public.partnership_proposals TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
DO $migration$
DECLARE t text; label text;
BEGIN
 FOREACH t IN ARRAY ARRAY['admin_allowlist','banners','berita','digital_services','donasi_bibit','event_tickets','events','ggs_cms','influencers','kamus_sunda','kuliner','lomba_pendaftaran','media_archive','page_content','partners','partnership_proposals','penginapan','perlombaan','portfolio_events','price_list','profiles','promo_banners','site_settings','talents','team_access_roles','team_base_prices','team_certificates','team_client_packages','team_documents','team_events','team_kpis','team_members','team_messages','team_payroll','team_people','team_private_details','team_tasks','team_worksheet_backups','team_worksheet_settings','transportasi','user_roles','vouchers','wisata','yearbook_photo_submissions'] LOOP
  label := CASE t WHEN 'admin_allowlist' THEN 'allowlist' WHEN 'donasi_bibit' THEN 'donations' WHEN 'lomba_pendaftaran' THEN 'lomba registrations' WHEN 'media_archive' THEN 'media archive' WHEN 'page_content' THEN 'page content' WHEN 'partnership_proposals' THEN 'partnership proposals' WHEN 'portfolio_events' THEN 'events' WHEN 'team_access_roles' THEN 'access roles' WHEN 'team_base_prices' THEN 'prices' WHEN 'team_members' THEN 'memberships' WHEN 'team_worksheet_settings' THEN 'worksheet settings' WHEN 'user_roles' THEN 'roles' WHEN 'yearbook_photo_submissions' THEN 'yearbook submissions' ELSE t END;
  EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))','Admins manage '||label,t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['banners','digital_services','events','influencers','kamus_sunda','kuliner','page_content','partners','penginapan','perlombaan','portfolio_events','price_list','promo_banners','transportasi','wisata'] LOOP
  label := CASE t WHEN 'page_content' THEN 'page content' WHEN 'portfolio_events' THEN 'events' ELSE t END;
  EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)','Public can read '||label,t);
 END LOOP;
END $migration$;
CREATE POLICY "Public can read berita" ON public.berita FOR SELECT TO anon USING (true);
CREATE POLICY "Public can read talents" ON public.talents FOR SELECT TO anon, authenticated USING (active IS TRUE);
CREATE POLICY "Public can read vouchers" ON public.vouchers FOR SELECT TO anon, authenticated USING (active IS TRUE);
CREATE POLICY "Public can read event_tickets" ON public.event_tickets FOR SELECT TO anon, authenticated USING (active IS TRUE AND EXISTS (SELECT 1 FROM public.events event WHERE event.id=event_tickets.event_id AND event.active IS TRUE));
CREATE POLICY "Admins delete applications" ON public.community_applications FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins read applications" ON public.community_applications FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update applications" ON public.community_applications FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Anyone can apply" ON public.community_applications FOR INSERT TO anon, authenticated WITH CHECK (
 char_length(btrim(full_name)) BETWEEN 3 AND 100 AND char_length(email)<=255 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' AND char_length(whatsapp) BETWEEN 9 AND 16 AND whatsapp ~ '^[0-9+[:space:]-]+$' AND interest=ANY(ARRAY['Designer','Web Developer','Content Creator','Videografer dan Fotographer','Marketing','Event Management']) AND origin_type IS NOT NULL AND origin_type=ANY(ARRAY['Sekolah','Kuliah','Umum']) AND char_length(coalesce(origin_name,''))<=150 AND (origin_type='Umum' OR char_length(btrim(coalesce(origin_name,'')))>0) AND char_length(coalesce(hobby,''))<=200 AND char_length(coalesce(reason,''))<=1000
);
CREATE POLICY "Anyone can propose a partnership" ON public.partnership_proposals FOR INSERT TO anon, authenticated WITH CHECK (
 char_length(btrim(brand_name)) BETWEEN 2 AND 120 AND char_length(btrim(contact_name)) BETWEEN 2 AND 100 AND char_length(email)<=255 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' AND char_length(whatsapp) BETWEEN 9 AND 16 AND whatsapp ~ '^[0-9+[:space:]-]+$' AND brand_category=ANY(ARRAY['Kuliner & F&B','Kopi & Cafe','Fashion & Apparel','Kosmetik & Perawatan','Ritel & UMKM','Teknologi & Aplikasi','Pendidikan & Sekolah','Instansi & Pemerintah','Media & Televisi','Lainnya']) AND char_length(btrim(collaboration_types)) BETWEEN 2 AND 300 AND NOT EXISTS(SELECT 1 FROM unnest(string_to_array(collaboration_types,',')) picked(item) WHERE btrim(picked.item)<>ALL(ARRAY['Sponsorship acara','Sponsorship produk','Booth & stand','Kerja sama konten','Media partner','Hadiah & doorprize','Lainnya'])) AND (budget_range IS NULL OR budget_range=ANY(ARRAY['Belum ditentukan','Barter produk / jasa','Di bawah Rp 5 juta','Rp 5 – 15 juta','Rp 15 – 30 juta','Di atas Rp 30 juta'])) AND char_length(coalesce(message,''))<=1500 AND status='diajukan'
);
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id=auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id=auth.uid()) WITH CHECK (id=auth.uid());
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Members read own membership" ON public.team_members FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY "Members read own access role" ON public.team_access_roles FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY "Active members read prices" ON public.team_base_prices FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.team_members m WHERE m.user_id=auth.uid() AND m.active));
CREATE POLICY "Active members read worksheet settings" ON public.team_worksheet_settings FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.team_members m WHERE m.user_id=auth.uid() AND m.active));
CREATE POLICY "Team access team_worksheet_backups" ON public.team_worksheet_backups FOR SELECT TO authenticated USING (public.is_team_manager());
DO $migration$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['team_certificates','team_client_packages','team_documents','team_events','team_kpis','team_messages','team_payroll','team_people','team_private_details','team_tasks'] LOOP
  EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.team_members m WHERE m.user_id=auth.uid() AND m.active)) WITH CHECK (EXISTS (SELECT 1 FROM public.team_members m WHERE m.user_id=auth.uid() AND m.active))','Team access '||t,t);
 END LOOP;
END $migration$;
CREATE POLICY "Admins manage posters and lomba files" ON storage.objects FOR ALL TO authenticated USING (bucket_id=ANY(ARRAY['event-posters','lomba-pendaftaran','yearbook-moments']) AND public.has_role(auth.uid(),'admin')) WITH CHECK (bucket_id=ANY(ARRAY['event-posters','lomba-pendaftaran','yearbook-moments']) AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "Team members manage team documents" ON storage.objects FOR ALL TO authenticated USING (bucket_id='team-documents' AND EXISTS(SELECT 1 FROM public.team_members t WHERE t.user_id=auth.uid() AND t.active)) WITH CHECK (bucket_id='team-documents' AND EXISTS(SELECT 1 FROM public.team_members t WHERE t.user_id=auth.uid() AND t.active));
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role), public.is_team_manager() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role), public.is_team_manager() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.team_worksheet_snapshot(text), public.grant_allowlisted_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.team_worksheet_snapshot(text), public.grant_allowlisted_admin() TO service_role;
DO $migration$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='on_auth_user_confirmed_grant_admin' AND tgrelid='auth.users'::regclass) THEN
  CREATE TRIGGER on_auth_user_confirmed_grant_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_allowlisted_admin();
 END IF;
END $migration$;
CREATE INDEX IF NOT EXISTS team_certificates_person_id_idx ON public.team_certificates(person_id);
CREATE INDEX IF NOT EXISTS team_events_person_id_idx ON public.team_events(person_id);
CREATE INDEX IF NOT EXISTS team_kpis_person_id_idx ON public.team_kpis(person_id);
CREATE INDEX IF NOT EXISTS team_payroll_person_id_idx ON public.team_payroll(person_id);
CREATE INDEX IF NOT EXISTS team_tasks_person_id_idx ON public.team_tasks(person_id);
NOTIFY pgrst, 'reload schema';