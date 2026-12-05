// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import schedule from '../../scripts/ggs-hair-studio/jadwal.json';
import discounts from '../../scripts/ggs-hair-studio/diskon.json';
import pria from '../../scripts/ggs-hair-studio/pricelist-pria.json';
import wanita from '../../scripts/ggs-hair-studio/pricelist-wanita.json';

const seed = readFileSync(new URL('../../database/restore-after-remix.sql', import.meta.url), 'utf8');
const bundledValue = (key: string) => {
  const match = seed.match(new RegExp(`\\('${key}', '([^']+)'::jsonb\\)`));
  if (!match?.[1]) throw new Error(`Missing bundled ${key}`);
  return JSON.parse(match[1]);
};

describe('GGS remix content completeness', () => {
  it('restores every bundled employee schedule, including Eca', () => {
    expect(bundledValue('jadwal')).toEqual(schedule);
    expect(bundledValue('jadwal').staff).toHaveLength(13);
  });
  it('restores every bundled discount without dropping December offers', () => {
    expect(bundledValue('diskon')).toEqual(discounts);
    expect(bundledValue('diskon')).toHaveLength(18);
  });
  it('restores both complete studio price lists for the admin service editor', () => {
    expect(bundledValue('layanan')).toEqual({ pria, wanita });
    expect(bundledValue('layanan').pria.length).toBeGreaterThan(0);
    expect(bundledValue('layanan').wanita.length).toBeGreaterThan(0);
  });
});