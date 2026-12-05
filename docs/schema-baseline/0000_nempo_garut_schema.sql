-- Nempo.id schema baseline — admin provisioning rules
--
-- Regenerated on 2026-12-05 from the running Lovable Database after a remix,
-- because the original baseline files did not survive the copy. This file is
-- the recovery record for how an administrator account is created: the
-- allowlist check and the trigger that runs it when an email is confirmed.
--
-- The full table layout for a database outside Lovable lives in
-- database/external/01-schema.sql; the starting content lives in
-- database/external/02-seed.sql.
--
-- Roles are stored in public.user_roles only, never on a profile row.

-- Allowlisted emails become administrators the moment their email is confirmed.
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

-- The trigger is what makes the check run on its own; without it an allowlisted
-- signup stays a normal account until someone grants the role by hand.
CREATE TRIGGER on_auth_user_confirmed_grant_admin
AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_allowlisted_admin();
