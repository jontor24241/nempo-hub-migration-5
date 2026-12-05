import { createFileRoute } from "@tanstack/react-router";

// Public read of only the GGS schedule and discounts shown on the public GGS site; the table itself is not publicly readable.
const PUBLIC_KEYS = ["jadwal", "diskon", "layanan"];

export const Route = createFileRoute("/api/ggs/cms")({
  server: {
    handlers: {
      GET: async () => {
        const body: Record<string, unknown> = {};
        let data: { key: string; data: unknown }[] | null = null;
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          ({ data } = await supabaseAdmin.from("ggs_cms").select("key, data").in("key", PUBLIC_KEYS));
        } catch {
          // Unavailable database: the public site keeps its bundled schedule and discounts.
          return Response.json({ error: "Data belum tersedia." }, { status: 503, headers: { "cache-control": "no-store" } });
        }
        for (const row of data ?? []) body[row.key] = row.data;
        return new Response(JSON.stringify(body), {
          headers: { "content-type": "application/json", "cache-control": "public, max-age=30" },
        });
      },
    },
  },
});
