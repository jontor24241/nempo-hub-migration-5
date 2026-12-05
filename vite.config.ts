// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
// @ts-expect-error plain JS helper without types
import { legacyCss } from "./scripts/legacy-css.mjs";
// @ts-expect-error plain JS helper without types
import { LEGACY_JS_TARGET, browserPolyfills } from "./scripts/legacy-js.mjs";

export default defineConfig({
  vite: {
    // Old tablets and phones cannot run newer JavaScript syntax.
    build: { target: LEGACY_JS_TARGET },
    plugins: [
      {
        // Older phone browsers ignore cascade layers and oklch colors, which breaks the layout.
        name: "legacy-css",
        apply: "build",
        async generateBundle(_opts, bundle) {
          if (this.environment?.name === 'client') {
            this.emitFile({ type: 'asset', fileName: 'browser-compat.js', source: await browserPolyfills() });
          }
          for (const file of Object.values(bundle)) {
            if (file.type === "asset" && file.fileName.endsWith(".css")) {
              file.source = await legacyCss(String(file.source), file.fileName);
            }
            if (file.type === "chunk" && file.isEntry && this.environment?.name === "client") {
              file.code = (await browserPolyfills()) + "\n" + file.code;
            }
          }
        },
      },
    ],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
