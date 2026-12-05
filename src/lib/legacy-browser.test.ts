// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
// @ts-expect-error build-time JavaScript helper
import { legacyCss } from '../../scripts/legacy-css.mjs';
// @ts-expect-error build-time JavaScript helper
import { browserPolyfills } from '../../scripts/legacy-js.mjs';

describe('older browser compatibility', () => {
  it('provides an older viewport fallback without removing the modern size', async () => {
    const css = await legacyCss('.screen{min-height:100dvh;overflow-x:clip;bottom:env(safe-area-inset-bottom)}');
    expect(css).toContain('min-height:100vh');
    expect(css).toContain('min-height:100dvh');
    expect(css).toContain('overflow-x:hidden');
    expect(css).toContain('bottom:0');
  });
  it('installs both missing observers before the page uses them', async () => {
    const { JSDOM } = createRequire(import.meta.url)('jsdom');
    const dom = new JSDOM('', { runScripts: 'outside-only', url: 'http://localhost' });
    try {
      dom.window.eval(await browserPolyfills());
      expect(typeof dom.window.ResizeObserver).toBe('function');
      expect(typeof dom.window.IntersectionObserver).toBe('function');
      const first = dom.window.crypto.randomUUID();
      expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(dom.window.crypto.randomUUID()).not.toBe(first);
    } finally {
      dom.window.close();
    }
  });
});