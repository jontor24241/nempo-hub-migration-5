import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const baca = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const schema = baca("database/external/01-schema.sql");
const seed = baca("database/external/02-seed.sql");

describe("Skrip database untuk Supabase eksternal", () => {
  it("menyiapkan tabel, fungsi booking dan kunci akses CMS GGS", () => {
    for (const tabel of ["ggs_cms", "ggs_sales", "ggs_booking_hits"]) {
      expect(schema).toContain(`CREATE TABLE IF NOT EXISTS public."${tabel}"`);
      expect(schema).toContain(`ALTER TABLE public."${tabel}" ENABLE ROW LEVEL SECURITY;`);
      expect(schema).toContain(`GRANT ALL ON TABLE public."${tabel}" TO service_role;`);
    }
    expect(schema).toContain("FUNCTION public.ggs_receive_booking(payload jsonb, ip_hash text)");
  });

  it("tidak membuka data kasir dan booking GGS untuk pengunjung", () => {
    expect(schema).not.toMatch(/GRANT [A-Z, ]+ ON TABLE public\."ggs_(cms|sales|booking_hits)" TO anon;/);
    expect(schema).not.toMatch(/GRANT [A-Z, ]+ ON TABLE public\."ggs_(sales|booking_hits)" TO authenticated;/);
  });

  it("tidak pernah menghapus tabel atau baris", () => {
    for (const sql of [schema, seed]) expect(sql).not.toMatch(/\b(DROP TABLE|TRUNCATE|DELETE FROM)\b/i);
  });

  it("memuat isi awal CMS GGS tanpa menimpa suntingan admin", () => {
    for (const key of ["jadwal", "layanan", "diskon"]) expect(seed).toContain(`('${key}', '`);
    expect(seed).toMatch(/INSERT INTO public\.ggs_cms[\s\S]+?ON CONFLICT \(key\) DO NOTHING;/);
  });

  it("selaras dengan berkas seed di folder database", () => {
    for (const nama of ["restore-after-remix", "site-content-seed", "tour-travel-content", "restore-team-worksheet", "team-base-prices-content"])
      expect(seed).toContain(baca(`database/${nama}.sql`).trimEnd());
  });
});
