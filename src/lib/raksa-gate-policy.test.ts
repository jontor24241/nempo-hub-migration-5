import { describe, expect, it } from "vitest";
import { tujuanRaksa } from "./raksa-gate-policy";
import { cocokkanKataSandi } from "./raksa-password.server";

describe("Raksa Bumi access", () => {
  it("keeps Raksa Bumi and donation destinations inside the gate", () => {
    expect(tujuanRaksa("/raksa-bumi/produk")).toBe("/raksa-bumi/produk");
    expect(tujuanRaksa("/donasi-bibit")).toBe("/donasi-bibit");
    expect(tujuanRaksa("//outside.test")).toBe("/raksa-bumi");
    expect(tujuanRaksa("/raksa-bumi/masuk")).toBe("/raksa-bumi");
    expect(tujuanRaksa("/program")).toBe("/raksa-bumi");
  });
  // The site password is a secret the host supplies. Without it there is nothing
  // to compare against, so this rule runs wherever the secret is configured.
  const expected = process.env["RAKSA_SITE_PASSWORD"] ?? "";
  it.skipIf(expected === "")("accepts only the configured password, keeping leading zeroes", () => {
    expect(cocokkanKataSandi(expected, expected)).toBe(true);
    expect(cocokkanKataSandi(expected.slice(1), expected)).toBe(false);
    expect(cocokkanKataSandi("wrong", expected)).toBe(false);
    expect(cocokkanKataSandi("", expected)).toBe(false);
  });
});