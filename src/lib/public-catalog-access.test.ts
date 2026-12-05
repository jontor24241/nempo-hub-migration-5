import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Execute the installed database predicate, not a duplicate JavaScript rule.
describe("public catalog database access", () => {
  for (const table of ["vouchers", "talents"]) {
    it(`${table}: public readers see active rows, not hidden or unset rows`, () => {
      // One connection carries both installed rules: the public read predicate
      // and the administrator policy that has to sit beside it.
      const installed = execFileSync("psql", ["-X", "-At", "-F", "\t", "-v", "ON_ERROR_STOP=1", "-c",
        `SELECT qual FROM pg_policies WHERE schemaname='public' AND tablename='${table}' AND policyname='Public can read ${table}' AND cmd='SELECT' AND roles @> ARRAY['anon','authenticated']::name[];
         SELECT cmd, roles::text, qual, with_check FROM pg_policies WHERE schemaname='public' AND tablename='${table}' AND policyname='Admins manage ${table}';`,
      ], { encoding: "utf8" }).trim().split("\n");
      const predicate = installed[0] ?? "";
      expect(predicate).toBe("(active IS TRUE)");
      const [adminCmd, adminRoles, adminQual, adminCheck] = (installed[1] ?? "").split("\t");
      // PostgreSQL stores auth.uid() wrapped as "( SELECT auth.uid() AS uid )",
      // so compare the installed predicate's meaning rather than its spelling.
      const predicateMeaning = (text: string) =>
        text.replace(/\(\s*SELECT\s+auth\.uid\(\)\s+AS\s+uid\s*\)/g, "auth.uid()").replace(/\s+/g, " ").trim();
      expect(adminCmd).toBe("ALL");
      expect(adminRoles).toBe("{authenticated}");
      expect(predicateMeaning(adminQual)).toBe("has_role(auth.uid(), 'admin'::app_role)");
      expect(adminCheck).toBe(adminQual);
      const visible = execFileSync("psql", ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-c",
        `SELECT label FROM (VALUES ('active', true), ('hidden', false), ('unset', NULL::boolean)) AS fixtures(label, active) WHERE ${predicate};`,
      ], { encoding: "utf8" }).trim();
      expect(visible).toBe("active");
    }, 20000);
  }
});
