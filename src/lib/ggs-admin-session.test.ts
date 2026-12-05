import { describe, expect, it } from "vitest";
import { konfigurasiSesiAdminGgs, kunciSesiAdminGgs, pengaturanServerKurangGgs } from "./ggs-admin.server";

describe("Sesi admin GGS", () => {
  it("tidak menyimpan login melewati sesi browser", () => {
    const config = konfigurasiSesiAdminGgs("kunci-pengujian-sesi-admin-ggs");

    expect(config).not.toHaveProperty("maxAge");
    expect(config.cookie).not.toHaveProperty("maxAge");
    expect(config.cookie).not.toHaveProperty("expires");
    expect(config.cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  });

  it("tetap bisa dibuka di hosting tanpa kunci server", () => {
    const cadangan = kunciSesiAdminGgs("");
    expect(cadangan.length).toBeGreaterThanOrEqual(32);
    expect(cadangan).not.toBe(kunciSesiAdminGgs("kunci-server"));
  });

  it("menyebut pengaturan database yang belum diisi", () => {
    expect(pengaturanServerKurangGgs({})).toEqual(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);
    expect(pengaturanServerKurangGgs({ SUPABASE_URL: "u", SUPABASE_SERVICE_ROLE_KEY: "k" })).toEqual([]);
  });
});
