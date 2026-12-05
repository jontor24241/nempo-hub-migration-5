SET check_function_bodies = off;
CREATE OR REPLACE FUNCTION public.cek_donasi_bibit(_kode text)
 RETURNS SETOF donasi_bibit
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT * FROM public.donasi_bibit WHERE kode = _kode LIMIT 1;
$function$;
REVOKE ALL ON FUNCTION public."cek_donasi_bibit"(_kode text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."cek_donasi_bibit"(_kode text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $function$;
REVOKE ALL ON FUNCTION public."has_role"(_user_id uuid, _role app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."has_role"(_user_id uuid, _role app_role) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.is_team_manager()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (
  SELECT 1 FROM public.team_access_roles r
  JOIN public.team_members m USING (user_id)
  WHERE r.user_id = auth.uid() AND r.role = 'manager' AND m.active
) $function$;
REVOKE ALL ON FUNCTION public."is_team_manager"() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."is_team_manager"() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.team_worksheet_snapshot(_reason text)
 RETURNS uuid
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH ts AS (SELECT to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"') AS iso),
  prices AS (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'sort_order', p.sort_order, 'category', p.category, 'item', p.item,
      'details', p.details, 'price', p.price, 'unit', p.unit, 'notes', p.notes,
      'created_at', to_char(p.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'updated_at', to_char(p.updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ) ORDER BY p.sort_order, p.created_at), '[]'::jsonb) AS arr
    FROM public.team_base_prices p
  ),
  packages AS (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', k.id, 'name', k.name, 'client', k.client, 'pax', k.pax, 'total', k.total,
      'facilities', k.facilities, 'access_hash', k.access_hash, 'active', k.active,
      'created_at', to_char(k.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'options', k.options
    ) ORDER BY k.created_at), '[]'::jsonb) AS arr
    FROM public.team_client_packages k
  ),
  settings AS (
    SELECT coalesce((SELECT s.data FROM public.team_worksheet_settings s ORDER BY s.updated_at DESC LIMIT 1), '{}'::jsonb) AS data
  )
  INSERT INTO public.team_worksheet_backups (reason, payload)
  SELECT _reason, jsonb_build_object(
    'format','nempo-team-worksheet','version',1,'createdAt',ts.iso,
    'prices', prices.arr, 'packages', packages.arr, 'settings', settings.data)
  FROM ts, prices, packages, settings
  RETURNING id;
$function$;
REVOKE ALL ON FUNCTION public."team_worksheet_snapshot"(_reason text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."team_worksheet_snapshot"(_reason text) TO service_role;
CREATE OR REPLACE FUNCTION public.create_team_worksheet_backup()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE new_id uuid;
BEGIN
  IF NOT (public.is_team_manager() OR public.has_role(auth.uid(), 'admin'::public.app_role)) THEN
    RAISE EXCEPTION 'Cadangan hanya dapat dibuat pengelola tim';
  END IF;
  new_id := public.team_worksheet_snapshot('MANUAL');
  RETURN new_id::text;
END;
$function$;
REVOKE ALL ON FUNCTION public."create_team_worksheet_backup"() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."create_team_worksheet_backup"() TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.ggs_receive_booking(payload jsonb, ip_hash text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE hits integer;
DECLARE who text;
DECLARE bkey text;
BEGIN
  IF payload IS NULL OR jsonb_typeof(payload) <> 'object' OR NOT (payload ? 'id') THEN
    RAISE EXCEPTION 'Isian booking tidak valid';
  END IF;
  who := coalesce(ip_hash, 'unknown');
  SELECT count(*) INTO hits FROM public.ggs_booking_hits
   WHERE ggs_booking_hits.ip_hash = who AND ggs_booking_hits.created_at > now() - interval '15 minutes';
  IF hits >= 3 THEN RETURN NULL; END IF;
  INSERT INTO public.ggs_booking_hits (ip_hash, created_at) VALUES (who, now());
  bkey := 'booking:' || (payload->>'id');
  INSERT INTO public.ggs_cms (key, data, updated_at)
  VALUES (bkey, payload, now())
  ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now();
  RETURN bkey;
END;
$function$;
REVOKE ALL ON FUNCTION public."ggs_receive_booking"(payload jsonb, ip_hash text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."ggs_receive_booking"(payload jsonb, ip_hash text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.grant_allowlisted_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND NEW.email IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.admin_allowlist WHERE email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public."grant_allowlisted_admin"() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."grant_allowlisted_admin"() TO service_role;
CREATE TRIGGER on_auth_user_confirmed_grant_admin
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_allowlisted_admin();
CREATE OR REPLACE FUNCTION public.hidden_portfolio_event_keys()
 RETURNS SETOF text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT slug FROM public.portfolio_events WHERE NOT active
  UNION
  SELECT builtin_poster FROM public.portfolio_events WHERE NOT active AND builtin_poster IS NOT NULL
$function$;
REVOKE ALL ON FUNCTION public."hidden_portfolio_event_keys"() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."hidden_portfolio_event_keys"() TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.mask_nama(nama text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN b.bersih = '' THEN ''
         ELSE split_part(b.bersih,' ',1) || coalesce(' ' || (SELECT string_agg(upper(left(w,1)),' ' ORDER BY ord) FROM unnest(string_to_array(b.bersih,' ')) WITH ORDINALITY AS t(w,ord) WHERE ord > 1),'')
  END
  FROM (SELECT trim(regexp_replace(coalesce(nama,''), '[[:space:]]+', ' ', 'g')) AS bersih) b;
$function$;
REVOKE ALL ON FUNCTION public."mask_nama"(nama text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."mask_nama"(nama text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.open_team_client_package(code text)
 RETURNS TABLE(id uuid, name text, client text, pax integer, total numeric, facilities text[], options jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT k.id, k.name, k.client, k.pax, k.total, k.facilities, k.options
  FROM public.team_client_packages k
  WHERE k.active = true
    AND k.access_hash = encode(sha256(convert_to(coalesce(code,''), 'UTF8')), 'hex')
  LIMIT 1;
$function$;
REVOKE ALL ON FUNCTION public."open_team_client_package"(code text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."open_team_client_package"(code text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.peringkat_donasi_bibit(_batas integer DEFAULT 10)
 RETURNS TABLE(peringkat bigint, nama text, jumlah bigint, donasi bigint, terakhir text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH per_donor AS (
    SELECT d.nama,
           sum(d.jumlah) AS jumlah,
           count(*) AS donasi,
           max(d.dibuat) AS terakhir
    FROM public.donasi_bibit d
    GROUP BY d.nama
  )
  SELECT row_number() OVER (ORDER BY pd.jumlah DESC, pd.terakhir ASC)::bigint,
         public.mask_nama(pd.nama),
         pd.jumlah::bigint,
         pd.donasi::bigint,
         to_char(pd.terakhir, 'YYYY-MM-DD')
  FROM per_donor pd
  ORDER BY pd.jumlah DESC, pd.terakhir ASC
  LIMIT GREATEST(1, COALESCE(_batas, 10));
$function$;
REVOKE ALL ON FUNCTION public."peringkat_donasi_bibit"(_batas integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."peringkat_donasi_bibit"(_batas integer) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.restore_team_worksheet_backup(document jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE row record;
BEGIN
  IF NOT (public.is_team_manager() OR public.has_role(auth.uid(), 'admin'::public.app_role)) THEN
    RAISE EXCEPTION 'Pemulihan memerlukan hak pengelola tim';
  END IF;
  IF document IS NULL OR coalesce(document->>'format','') <> 'nempo-team-worksheet'
     OR jsonb_typeof(document->'prices') <> 'array'
     OR jsonb_typeof(document->'packages') <> 'array' THEN
    RAISE EXCEPTION 'Berkas bukan cadangan lembar kerja Nempo Team yang valid';
  END IF;
  PERFORM public.team_worksheet_snapshot('BEFORE_RESTORE');
  FOR row IN SELECT * FROM jsonb_to_recordset(document->'prices') AS x(
      id uuid, sort_order int, category text, item text, details text, price numeric,
      unit text, notes text, created_at timestamptz, updated_at timestamptz)
  LOOP
    INSERT INTO public.team_base_prices (id, sort_order, category, item, details, price, unit, notes, created_at, updated_at)
    VALUES (row.id, row.sort_order, row.category, row.item, row.details, row.price, row.unit, row.notes, row.created_at, row.updated_at)
    ON CONFLICT (id) DO UPDATE SET
      sort_order = EXCLUDED.sort_order, category = EXCLUDED.category, item = EXCLUDED.item,
      details = EXCLUDED.details, price = EXCLUDED.price, unit = EXCLUDED.unit,
      notes = EXCLUDED.notes, updated_at = EXCLUDED.updated_at;
  END LOOP;
  FOR row IN SELECT * FROM jsonb_to_recordset(document->'packages') AS x(
      id uuid, name text, client text, pax int, total numeric, facilities text[],
      access_hash text, active boolean, created_at timestamptz, options jsonb)
  LOOP
    INSERT INTO public.team_client_packages (id, name, client, pax, total, facilities, options, access_hash, active, created_at)
    VALUES (row.id, row.name, row.client, row.pax, row.total, row.facilities, coalesce(row.options,'[]'::jsonb), row.access_hash, row.active, row.created_at)
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name, client = EXCLUDED.client, pax = EXCLUDED.pax, total = EXCLUDED.total,
      facilities = EXCLUDED.facilities, options = EXCLUDED.options,
      access_hash = EXCLUDED.access_hash, active = EXCLUDED.active;
  END LOOP;
  INSERT INTO public.team_worksheet_settings (id, data, updated_at)
  VALUES ('aa3cb908-cc34-43f8-8466-54993d20b805', coalesce(document->'settings','{}'::jsonb), now())
  ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now();
END;
$function$;
REVOKE ALL ON FUNCTION public."restore_team_worksheet_backup"(document jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."restore_team_worksheet_backup"(document jsonb) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.ringkasan_donasi_bibit()
 RETURNS TABLE(total_bibit bigint, total_donasi bigint, total_donor bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT coalesce(sum(d.jumlah),0)::bigint,
         count(*)::bigint,
         count(DISTINCT d.nama)::bigint
  FROM public.donasi_bibit d;
$function$;
REVOKE ALL ON FUNCTION public."ringkasan_donasi_bibit"() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public."ringkasan_donasi_bibit"() TO anon, authenticated, service_role;