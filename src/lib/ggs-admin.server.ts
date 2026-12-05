import { createHash, timingSafeEqual } from "node:crypto";

// Owner request: the GGS admin CMS opens with one built-in password, no accounts.
const GGS_ADMIN_PASSWORD = "10203040";

export function cocokkanSandiAdminGgs(input: string): boolean {
  return timingSafeEqual(
    createHash("sha256").update(input, "utf8").digest(),
    createHash("sha256").update(GGS_ADMIN_PASSWORD, "utf8").digest(),
  );
}

/**
 * Domain-separated session key derived from the runtime-managed key. Hosts with no server
 * secret at all (a bare Vercel deploy) fall back to a key derived from the built-in password,
 * so the login page still opens; whoever knows that password can already sign in anyway.
 */
export function kunciSesiAdminGgs(managedKey: string): string {
  const sumber = managedKey ? `v1:${managedKey}` : `fallback-v1:${GGS_ADMIN_PASSWORD}`;
  return createHash("sha256").update(`nempo:ggs-admin-session:${sumber}`, "utf8").digest("hex");
}

/** Names (never values) of server settings the admin CMS needs to read and save data. */
export function pengaturanServerKurangGgs(env: Record<string, string | undefined> = process.env): string[] {
  return ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"].filter((nama) => !env[nama]);
}

/** No maxAge or cookie expiry: the browser discards this login when it closes. */
export function konfigurasiSesiAdminGgs(managedKey: string) {
  return {
    name: "ggs-admin-session",
    password: kunciSesiAdminGgs(managedKey),
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  };
}
