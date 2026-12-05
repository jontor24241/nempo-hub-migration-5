import { createHash, timingSafeEqual } from "node:crypto";
import { cocokkanKodeProgram, kodeProgramServer } from "./program-access.server";

/** Reuse the existing server-only proposal code so remixes keep the same gate. */
export function cocokkanKataSandiRaksa(input: string): boolean {
  return cocokkanKodeProgram("pasar-seni-garut", input);
}

export function cocokkanKataSandi(input: string, expected: string): boolean {
  return timingSafeEqual(
    createHash("sha256").update(input, "utf8").digest(),
    createHash("sha256").update(expected, "utf8").digest(),
  );
}

// The session library rejects signing keys shorter than 32 characters, so the
// stored secret is always expanded into a fixed 64-character hex key.
export function kunciSesi(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

/**
 * Domain-separated key from the runtime-managed key. Hosts with no server secret fall back to
 * a key derived from the built-in access code, so the Raksa pages still open there; whoever
 * knows that code can already unlock them anyway.
 */
export function kunciSesiRaksa(managedKey: string): string {
  if (managedKey) return kunciSesi(`nempo:raksa-session:v1:${managedKey}`);
  return kunciSesi(`nempo:raksa-session:fallback-v1:${kodeProgramServer("pasar-seni-garut")}`);
}