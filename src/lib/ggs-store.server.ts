import type { Database } from '@/integrations/supabase/types';
import type { GgsBooking } from './ggs-booking';
import { createServerOnlyFn } from '@tanstack/react-start';

type CmsRow = { key: string; data: unknown; updated_at: string };
type SaleRow = Omit<Database['public']['Tables']['ggs_sales']['Row'], 'items'> & { items: unknown };
type Tables = { ggs_cms: CmsRow; ggs_sales: SaleRow };
type Table = keyof Tables;
type Row = Record<string, unknown>;
type Stored = { row: Row; version: string };
type Driver = {
  read: (table: string, id: string) => Promise<Stored | null>;
  list: (table: Table) => Promise<Row[]>;
  write: (table: string, id: string, row: Row, previous: Stored | null) => Promise<void>;
  remove: (table: Table, id: string, previous: Stored) => Promise<void>;
};

const primary = (table: Table) => table === 'ggs_cms' ? 'key' : 'id';
const pathFor = (table: string, id: string) => `ggs/v1/${table}/${encodeURIComponent(id)}.json`;
const errorMessage = 'Data belum bisa disimpan. Coba lagi sebentar.';

/** Private, one-record-per-file persistence. No customer data or store URLs reach the browser. */
export async function blobDriver(token: string): Promise<Driver> {
  const blob = await import('@vercel/blob');
  const driver: Driver = {
    async read(table, id) {
      const result = await blob.get(pathFor(table, id), { token, access: 'private', useCache: false });
      if (!result) return null;
      if (result.statusCode !== 200) throw new Error(errorMessage);
      const row: unknown = await new Response(result.stream).json();
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(errorMessage);
      return { row: row as Row, version: result.blob.etag };
    },
    async list(table) {
      const rows: Row[] = [];
      let cursor: string | undefined;
      do {
        const result = await blob.list({ token, prefix: `ggs/v1/${table}/`, limit: 1000, ...(cursor ? { cursor } : {}) });
        // Bound simultaneous downloads; a small shop must not exhaust its hosting worker.
        for (let offset = 0; offset < result.blobs.length; offset += 8) {
          const batch = await Promise.all(result.blobs.slice(offset, offset + 8).map(async item => {
            const id = decodeURIComponent(item.pathname.split('/').at(-1)?.replace(/\.json$/, '') ?? '');
            return (await driver.read(table, id))?.row;
          }));
          for (const row of batch) if (row) rows.push(row);
        }
        cursor = result.hasMore ? result.cursor : undefined;
      } while (cursor);
      return rows;
    },
    async write(table, id, row, previous) {
      await blob.put(pathFor(table, id), JSON.stringify(row), {
        token, access: 'private', addRandomSuffix: false, contentType: 'application/json',
        cacheControlMaxAge: 60,
        ...(previous ? { ifMatch: previous.version, allowOverwrite: true } : { allowOverwrite: false }),
      });
    },
    async remove(table, id, previous) {
      await blob.del(pathFor(table, id), { token, ifMatch: previous.version });
    },
  };
  return driver;
}

/** Retry a stale version against the latest record instead of overwriting another admin's changes. */
async function mutate(driver: Driver, table: string, id: string, change: (old: Row | null) => Row | null) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const previous = await driver.read(table, id);
    const row = change(previous?.row ?? null);
    if (!row) return previous?.row ?? null;
    try {
      await driver.write(table, id, row, previous);
      return row;
    } catch (error) {
      if (!(error instanceof Error) || !['BlobPreconditionFailedError', 'BlobAlreadyExistsError'].includes(error.name) || attempt === 3) throw error;
    }
  }
  throw new Error(errorMessage);
}

type Result<T> = { data: T | null; error: Error | null };
type Filter = { column: string; op: 'eq' | 'in' | 'like' | 'gte' | 'lt'; value: unknown };

/** The tiny query subset GGS already uses, shared by Cloud and private Vercel storage. */
class GgsQuery<R extends Row> implements PromiseLike<Result<R[]>> {
  private filters: Filter[] = [];
  private orders: { column: string; ascending: boolean }[] = [];
  private start = 0;
  private end = Infinity;
  private operation: 'read' | 'insert' | 'upsert' | 'update' | 'delete' = 'read';
  private values: Partial<R>[] = [];
  private ignoreDuplicates = false;
  constructor(private driver: Driver, private table: Table) {}
  select(_columns = '*') { return this; }
  eq(column: string, value: unknown) { this.filters.push({ column, op: 'eq', value }); return this; }
  in(column: string, value: unknown[]) { this.filters.push({ column, op: 'in', value }); return this; }
  like(column: string, value: string) { this.filters.push({ column, op: 'like', value }); return this; }
  gte(column: string, value: string) { this.filters.push({ column, op: 'gte', value }); return this; }
  lt(column: string, value: string) { this.filters.push({ column, op: 'lt', value }); return this; }
  order(column: string, options?: { ascending?: boolean }) { this.orders.push({ column, ascending: options?.ascending !== false }); return this; }
  range(start: number, end: number) { this.start = start; this.end = end; return this; }
  limit(count: number) { this.end = this.start + count - 1; return this; }
  insert(values: Partial<R> | Partial<R>[]) { this.operation = 'insert'; this.values = Array.isArray(values) ? values : [values]; return this; }
  upsert(values: Partial<R> | Partial<R>[], options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.operation = 'upsert'; this.values = Array.isArray(values) ? values : [values];
    this.ignoreDuplicates = options?.ignoreDuplicates === true; return this;
  }
  update(values: Partial<R>) { this.operation = 'update'; this.values = [values]; return this; }
  delete() { this.operation = 'delete'; return this; }
  private matches(row: Row) {
    return this.filters.every(({ column, op, value }) => {
      const actual = row[column];
      if (op === 'eq') return actual === value;
      if (op === 'in') return Array.isArray(value) && value.includes(actual);
      if (op === 'like') return typeof actual === 'string' && actual.startsWith(String(value).replace(/%$/, ''));
      if (column === 'created_at' && typeof actual === 'string' && typeof value === 'string') {
        return op === 'gte' ? Date.parse(actual) >= Date.parse(value) : Date.parse(actual) < Date.parse(value);
      }
      if (op === 'gte') return String(actual) >= String(value);
      return String(actual) < String(value);
    });
  }
  private async execute(): Promise<Result<R[]>> {
    try {
      const key = primary(this.table);
      if (this.operation === 'insert' || this.operation === 'upsert') {
        const rows: Row[] = [];
        for (const value of this.values) {
          const now = new Date().toISOString();
          const id = String(value[key] ?? (this.table === 'ggs_sales' ? crypto.randomUUID() : ''));
          if (!id) throw new Error(errorMessage);
          const defaults = this.table === 'ggs_sales' ? {
            created_at: now, customer_wa: '', discount_id: null, share_type: '', share_value: 0, share_amount: 0,
          } : { updated_at: now };
          const row = await mutate(this.driver, this.table, id, old => {
            if (old && this.ignoreDuplicates) return null;
            if (old && this.operation === 'insert') throw new Error('Transaksi sudah tercatat.');
            return { ...defaults, ...old, ...value, [key]: id };
          });
          if (row) rows.push(row);
        }
        return { data: rows as R[], error: null };
      }
      const identity = this.filters.find(f => f.column === key && f.op === 'eq');
      const identities = this.filters.find(f => f.column === key && f.op === 'in');
      const saved = identity ? await this.driver.read(this.table, String(identity.value)) : null;
      let rows: Row[];
      if (identity) rows = saved ? [saved.row] : [];
      else if (identities && Array.isArray(identities.value)) {
        const selected = await Promise.all(identities.value.map(id => this.driver.read(this.table, String(id))));
        rows = selected.flatMap(record => record ? [record.row] : []);
      } else rows = await this.driver.list(this.table);
      rows = rows.filter(row => this.matches(row));
      if (this.operation === 'update') {
        const changed: Row[] = [];
        for (const row of rows) {
          const updated = await mutate(this.driver, this.table, String(row[key]), old => old && this.matches(old) ? { ...old, ...this.values[0] } : null);
          if (updated) changed.push(updated);
        }
        rows = changed;
      } else if (this.operation === 'delete') {
        for (const row of rows) {
          const previous = await this.driver.read(this.table, String(row[key]));
          if (previous && this.matches(previous.row)) await this.driver.remove(this.table, String(row[key]), previous);
        }
      }
      rows.sort((a, b) => {
        for (const { column, ascending } of this.orders) {
          const order = column === 'created_at'
            ? Date.parse(String(a[column])) - Date.parse(String(b[column]))
            : String(a[column] ?? '').localeCompare(String(b[column] ?? ''));
          if (order) return ascending ? order : -order;
        }
        return 0;
      });
      return { data: rows.slice(this.start, this.end + 1) as R[], error: null };
    } catch { return { data: null, error: new Error(errorMessage) }; }
  }
  async maybeSingle(): Promise<Result<R>> {
    const result = await this.execute();
    if (result.error) return { data: null, error: result.error };
    if ((result.data?.length ?? 0) > 1) return { data: null, error: new Error(errorMessage) };
    return { data: result.data?.[0] ?? null, error: null };
  }
  async single(): Promise<{ data: R; error: null } | { data: null; error: Error }> {
    const result = await this.maybeSingle();
    return result.data && !result.error ? { data: result.data, error: null } : { data: null, error: result.error ?? new Error(errorMessage) };
  }
  then<T1 = Result<R[]>, T2 = never>(onfulfilled?: ((value: Result<R[]>) => T1 | PromiseLike<T1>) | null, onrejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null): PromiseLike<T1 | T2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

export function createGgsStore(driver: Driver) {
  return { from<T extends Table>(table: T) { return new GgsQuery<Tables[T]>(driver, table); } };
}

/** Called only after the caller has been authorized by the GGS server handler. */
export async function ggsStore(token: string | undefined) {
  if (token) return createGgsStore(await blobDriver(token));
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const driver: Driver = {
    async read(table, id) {
      if (table !== 'ggs_cms' && table !== 'ggs_sales') throw new Error(errorMessage);
      const { data, error } = await supabaseAdmin.from(table).select('*').eq(primary(table) as never, id).maybeSingle();
      if (error) throw new Error(errorMessage);
      return data ? { row: data, version: '' } : null;
    },
    async list(table) {
      const rows: Row[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabaseAdmin.from(table).select('*').order(primary(table)).range(offset, offset + 999);
        if (error) throw new Error(errorMessage);
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) return rows;
      }
    },
    async write(table, _id, row) {
      if (table !== 'ggs_cms' && table !== 'ggs_sales') throw new Error(errorMessage);
      const { error } = await supabaseAdmin.from(table).upsert(row as never);
      if (error) throw new Error(errorMessage);
    },
    async remove(table, id) {
      const { error } = await supabaseAdmin.from(table).delete().eq(primary(table) as never, id);
      if (error) throw new Error(errorMessage);
    },
  };
  return createGgsStore(driver);
}

export const getGgsStore = createServerOnlyFn(() => ggsStore(process.env['BLOB_READ_WRITE_TOKEN']));

/** Shared, version-checked limit: a new server instance cannot reset a visitor's booking allowance. */
export async function receiveBlobBooking(token: string, booking: GgsBooking, ipHash: string, now = Date.now()) {
  const driver = await blobDriver(token);
  let allowed = false;
  await mutate(driver, 'booking_limits', ipHash, old => {
    const hits = Array.isArray(old?.['hits']) ? old['hits'].filter((time): time is number => typeof time === 'number' && time > now - 15 * 60 * 1000) : [];
    if (hits.length >= 3) { allowed = false; return null; }
    allowed = true;
    return { hits: [...hits, now] };
  });
  if (!allowed) return false;
  const store = createGgsStore(driver);
  const { error } = await store.from('ggs_cms').upsert({ key: `booking:${booking.id}`, data: booking, updated_at: new Date(now).toISOString() });
  if (error) throw error;
  return true;
}