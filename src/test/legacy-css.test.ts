import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { legacyCss } from "../../scripts/legacy-css.mjs";

describe("legacyCss", () => {
  it("boosts layer-free component CSS so Tailwind base rules cannot override it", async () => {
    const out: string = await legacyCss(".title{font-weight:800}");
    expect(out).toContain(".title" + ":not(#\\#)".repeat(10));
  });
  it("leaves keyframes untouched", async () => {
    const out: string = await legacyCss("@keyframes k{0%{opacity:0}}");
    expect(out).not.toContain(":not(");
  });
});
