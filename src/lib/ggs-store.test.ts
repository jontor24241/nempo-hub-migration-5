import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GgsBooking } from './ggs-booking';

const state = vi.hoisted(() => ({
  files: new Map<string, { body: string; version: string }>(),
  revision: 0,
  conflictOnce: false,
  writes: [] as { access: string; pathname: string }[],
}));

vi.mock('@vercel/blob', () => ({
  get: async (pathname: string, options: { access: string; useCache: boolean }) => {
    if (options.access !== 'private' || options.useCache !== false) throw new Error('Unsafe read');
    const file = state.files.get(pathname);
    return file ? { statusCode: 200, stream: new Response(file.body).body, blob: { etag: file.version } } : null;
  },
  list: async ({ prefix }: { prefix: string }) => ({
    blobs: [...state.files.keys()].filter(pathname => pathname.startsWith(prefix)).map(pathname => ({ pathname })),
    hasMore: false,
  }),
  put: async (pathname: string, body: string, options: { access: string; ifMatch?: string; allowOverwrite: boolean }) => {
    const previous = state.files.get(pathname);
    if (state.conflictOnce || (previous && (!options.allowOverwrite || options.ifMatch !== previous.version))) {
      state.conflictOnce = false;
      const error = new Error('Version changed'); error.name = 'BlobPreconditionFailedError'; throw error;
    }
    state.files.set(pathname, { body, version: String(++state.revision) });
    state.writes.push({ access: options.access, pathname });
  },
  del: async (pathname: string, options: { ifMatch: string }) => {
    if (state.files.get(pathname)?.version !== options.ifMatch) throw new Error('Version changed');
    state.files.delete(pathname);
  },
}));

import { ggsStore, receiveBlobBooking } from './ggs-store.server';
const testCredential = 'test-only-storage-credential';
const booking: GgsBooking = {
  id: '75f8fb0b-578b-4e50-a689-d112b4f803df', studio: 'wanita', jenis: 'studio', sumber: 'web',
  nama: 'Uji penyimpanan', wa: '081234567890', tanggal: '2026-12-06', jam: '11:00',
  layanan: 'Haircut', staffId: '', alamat: '', catatan: '', status: 'baru',
};

beforeEach(() => { state.files.clear(); state.writes.length = 0; state.revision = 0; state.conflictOnce = false; });

describe('GGS private Vercel persistence', () => {
  it('reads saved settings through a fresh store, not browser or process memory', async () => {
    const first = await ggsStore(testCredential);
    expect((await first.from('ggs_cms').upsert({ key: 'diskon', data: [], updated_at: '2026-12-06T00:00:00Z' })).error).toBeNull();
    const fresh = await ggsStore(testCredential);
    expect((await fresh.from('ggs_cms').select().eq('key', 'diskon').single()).data?.data).toEqual([]);
  });

  it('keeps customer bookings in private storage', async () => {
    expect(await receiveBlobBooking(testCredential, booking, 'test-visitor')).toBe(true);
    expect(state.writes.length).toBe(2);
    expect(state.writes.every(write => write.access === 'private')).toBe(true);
    const fresh = await ggsStore(testCredential);
    expect((await fresh.from('ggs_cms').eq('key', `booking:${booking.id}`).single()).data?.data).toEqual(booking);
  });

  it('does not mix private booking rows into public CMS settings', async () => {
    const store = await ggsStore(testCredential);
    await store.from('ggs_cms').upsert([{ key: 'diskon', data: [] }, { key: `booking:${booking.id}`, data: booking }]);
    const result = await store.from('ggs_cms').in('key', ['jadwal', 'diskon', 'layanan']);
    expect(result.data?.map(row => row.key)).toEqual(['diskon']);
  });

  it('keeps existing booking data when restoring duplicate IDs', async () => {
    const store = await ggsStore(testCredential);
    await store.from('ggs_cms').upsert({ key: `booking:${booking.id}`, data: booking });
    await store.from('ggs_cms').upsert({ key: `booking:${booking.id}`, data: { ...booking, nama: 'Changed' } }, { ignoreDuplicates: true });
    expect((await store.from('ggs_cms').eq('key', `booking:${booking.id}`).single()).data?.data).toEqual(booking);
  });

  it('retries a version conflict without clearing other settings', async () => {
    const store = await ggsStore(testCredential);
    await store.from('ggs_cms').upsert({ key: 'jadwal', data: { staff: [] } });
    state.conflictOnce = true;
    expect((await store.from('ggs_cms').upsert({ key: 'diskon', data: [] })).error).toBeNull();
    expect((await store.from('ggs_cms').eq('key', 'jadwal').single()).data?.data).toEqual({ staff: [] });
  });

  it('persists sales and deletions through a new store instance', async () => {
    const store = await ggsStore(testCredential);
    const saved = await store.from('ggs_sales').insert({ studio: 'pria', customer: 'Uji transaksi', staff_id: '', items: [], total: 0, paid: 0, payment: 'tunai', note: '' }).single();
    expect(saved.error).toBeNull();
    const id = saved.data?.id;
    expect(typeof id).toBe('string');
    const fresh = await ggsStore(testCredential);
    expect((await fresh.from('ggs_sales').eq('id', id).single()).data?.customer).toBe('Uji transaksi');
    expect((await fresh.from('ggs_sales').delete().eq('id', id)).error).toBeNull();
    expect((await (await ggsStore(testCredential)).from('ggs_sales').eq('id', id).maybeSingle()).data).toBeNull();
  });

  it('allows only three public bookings per visitor in fifteen minutes', async () => {
    const now = Date.parse('2026-12-06T00:00:00Z');
    for (let index = 0; index < 3; index += 1) expect(await receiveBlobBooking(testCredential, { ...booking, id: crypto.randomUUID() }, 'test-visitor', now)).toBe(true);
    expect(await receiveBlobBooking(testCredential, booking, 'test-visitor', now)).toBe(false);
    expect(await receiveBlobBooking(testCredential, booking, 'test-visitor', now + 15 * 60 * 1000)).toBe(true);
  });

  it('keeps Jakarta-day reports correct for restored timestamps with timezone offsets', async () => {
    const store = await ggsStore(testCredential);
    await store.from('ggs_sales').insert({ created_at: '2026-12-06T23:00:00+07:00', studio: 'pria', customer: 'Uji tanggal', staff_id: '', items: [], total: 0, paid: 0, payment: 'tunai', note: '' });
    const result = await store.from('ggs_sales').gte('created_at', '2026-12-05T17:00:00Z').lt('created_at', '2026-12-06T17:00:00Z');
    expect(result.error).toBeNull();
    expect(result.data?.map(row => row.customer)).toEqual(['Uji tanggal']);
  });
});