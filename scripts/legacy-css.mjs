// Rewrites modern CSS (cascade layers, oklch, color-mix, nesting) so older phone browsers render the layout.
import postcss from "postcss";
import cascadeLayers from "@csstools/postcss-cascade-layers";
import { transform } from "lightningcss";

const targets = { chrome: 64 << 16, safari: 12 << 16, firefox: 68 << 16, samsung: 8 << 16 };

export async function legacyCss(css, filename = "style.css") {
  const unlayered = (await postcss([cascadeLayers()]).process(css, { from: undefined })).css;
  const compatible = postcss.parse(unlayered);
  compatible.walkDecls((decl) => {
    const fallback = decl.value.replace(/\b(\d*\.?\d+)(?:dvh|svh|lvh)\b/g, '$1vh')
      .replace(/\b(\d*\.?\d+)(?:dvw|svw|lvw)\b/g, '$1vw')
      .replace(/env\([^)]*\)/g, '0px');
    if (fallback !== decl.value) decl.cloneBefore({ value: fallback });
    if (/^overflow(?:-[xy])?$/.test(decl.prop) && decl.value === 'clip') decl.value = 'hidden';
  });
  return transform({ filename, code: Buffer.from(compatible.toString()), minify: true, targets }).code.toString();
}

// CLI: node scripts/legacy-css.mjs file.css [...]
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFile, writeFile } = await import("node:fs/promises");
  for (const f of process.argv.slice(2)) {
    await writeFile(f, await legacyCss(await readFile(f, "utf8"), f));
    console.log("legacy css:", f);
  }
}
