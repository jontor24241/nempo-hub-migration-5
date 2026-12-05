import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ unlocked: false, getStore: vi.fn(), update: vi.fn(), clear: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    const builder = { inputValidator: () => builder, handler: (handler: unknown) => handler };
    return builder;
  },
  createServerOnlyFn: (fn: unknown) => fn,
}));
vi.mock('@tanstack/react-start/server', () => ({
  setResponseHeader: vi.fn(),
  useSession: () => ({ data: { ggsAdmin: mocks.unlocked }, update: mocks.update, clear: mocks.clear }),
}));
vi.mock('./ggs-store.server', () => ({ getGgsStore: mocks.getStore }));
import { muatCmsGgs, simpanCmsGgs, muatBookingGgs, unduhBackupGgs } from './ggs-admin.functions';

beforeEach(() => { vi.clearAllMocks(); mocks.unlocked = false; });

describe('GGS private storage authorization', () => {
  it('denies signed-out reads of CMS settings, bookings, and backups before opening storage', async () => {
    for (const fn of [muatCmsGgs, muatBookingGgs, unduhBackupGgs]) {
      const invoke = fn as unknown as () => Promise<unknown>;
      await expect(invoke()).rejects.toThrow();
    }
    expect(mocks.getStore).not.toHaveBeenCalled();
  });

  it('denies signed-out writes before opening storage', async () => {
    const invoke = simpanCmsGgs as unknown as (input: { data: unknown }) => Promise<unknown>;
    await expect(invoke({ data: { key: 'diskon', data: [] } })).rejects.toThrow();
    expect(mocks.getStore).not.toHaveBeenCalled();
  });
});