// Rewrites modern CSS (cascade layers, oklch, color-mix, nesting) so older phone browsers render the layout.
import postcss from "postcss";
import cascadeLayers from "@csstools/postcss-cascade-layers";
import { transform } from "lightningcss";

const UNLAYERED_BOOST = 10; // matches the boost the layer polyfill gives unlayered rules in the main Tailwind sheet
const targets = { chrome: 64 << 16, safari: 12 << 16, firefox: 68 << 16, samsung: 8 << 16 };

export async function legacyCss(css, filename = "style.css") {
  const unlayered = (await postcss([cascadeLayers()]).process(css, { from: undefined })).css;
  const compatible = postcss.parse(unlayered);
  // Separate CSS chunks (component stylesheets) have no layers, so the polyfill leaves their
  // specificity untouched while Tailwind's layered base rules get boosted; give them the same
  // boost as unlayered rules in the main sheet so they still win, as in real browsers.
  if (!/@layer\b/.test(css)) {
    const boost = ':not(#\\#)'.repeat(UNLAYERED_BOOST);
    compatible.walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
      rule.selectors = rule.selectors.map((sel) => {
        const m = sel.match(/^(.*?)(::?(?:before|after|placeholder|marker|selection|backdrop|-webkit-[a-z-]+))?$/);
        return m ? `${m[1]}${boost}${m[2] ?? ''}` : sel;
      });
    });
  }
  compatible.walkDecls((decl) => {
    // The home-page team design is authoritative even when Vercel combines CSS chunks
    // in a different order. Lock only this component's own declarations, not global CSS.
    // The track's inline animation transform is intentionally not declared here.
    if (decl.parent?.type === 'rule' && decl.parent.selector.includes('.nempo-creator-team')) {
      decl.important = true;
    }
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
