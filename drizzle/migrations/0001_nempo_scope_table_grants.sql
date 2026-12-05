REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
DO $migration$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['banners','berita','digital_services','event_tickets','events','influencers','kamus_sunda','kuliner','page_content','partners','penginapan','perlombaan','portfolio_events','price_list','promo_banners','talents','transportasi','vouchers','wisata'] LOOP
  EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon',t);
 END LOOP;
END $migration$;
GRANT INSERT ON public.community_applications, public.partnership_proposals TO anon;
REVOKE ALL ON public.ggs_booking_hits, public.ggs_sales, public.raksa_titik_sampah FROM authenticated;
NOTIFY pgrst, 'reload schema';