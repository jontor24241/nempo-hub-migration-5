/**
 * Server secret that session keys and rate-limit hashes are derived from.
 * Lovable supplies LOVABLE_API_KEY; other hosts (e.g. Vercel) have none, so they
 * may set APP_SESSION_SECRET, or the backend service key they already configure is used.
 */
export function kunciRuntime(env: Record<string, string | undefined> = process.env): string {
  return env["LOVABLE_API_KEY"] || env["APP_SESSION_SECRET"] || env["SUPABASE_SERVICE_ROLE_KEY"] || env["SUPABASE_SECRET_KEY"] || env["SUPABASE_JWT_SECRET"] || "";
}
