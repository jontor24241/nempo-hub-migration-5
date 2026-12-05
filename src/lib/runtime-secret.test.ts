import { describe, expect, it } from "vitest";
import { kunciRuntime } from "./runtime-secret.server";

describe("Kunci runtime", () => {
  it("memakai kunci Lovable bila ada", () => {
    expect(kunciRuntime({ LOVABLE_API_KEY: "a", APP_SESSION_SECRET: "b", SUPABASE_SERVICE_ROLE_KEY: "c" })).toBe("a");
  });
  it("tetap tersedia di host lain tanpa kunci Lovable", () => {
    expect(kunciRuntime({ APP_SESSION_SECRET: "b", SUPABASE_SERVICE_ROLE_KEY: "c" })).toBe("b");
    expect(kunciRuntime({ SUPABASE_SERVICE_ROLE_KEY: "c" })).toBe("c");
    expect(kunciRuntime({ SUPABASE_SECRET_KEY: "d" })).toBe("d");
  });
  it("kosong bila tidak ada rahasia sama sekali", () => {
    expect(kunciRuntime({})).toBe("");
  });
});
