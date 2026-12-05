import { describe, expect, it } from 'vitest';

// Exercise the real Data API as a visitor, not a privileged database connection.
const url = import.meta.env['VITE_SUPABASE_URL'];
const key = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];

async function visitorGet(path: string) {
  if (!url || !key) throw new Error('Connected database configuration is required');
  return fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key } });
}

describe('remix visitor access', () => {
  it('allows visitors to read public banners', async () => {
    const response = await visitorGet('banners?select=id&limit=1');
    expect(response.status).toBe(200);
    expect(Array.isArray(await response.json())).toBe(true);
  });

  it('denies visitors access to site settings', async () => {
    const response = await visitorGet('site_settings?select=key&limit=1');
    expect([401, 403]).toContain(response.status);
    expect((await response.json()).code).toBe('42501');
  });

  it('denies visitors access to private team details', async () => {
    const response = await visitorGet('team_private_details?select=id&limit=1');
    expect([401, 403]).toContain(response.status);
    expect((await response.json()).code).toBe('42501');
  });

  it('denies visitors direct access to the worksheet snapshot function', async () => {
    if (!url || !key) throw new Error('Connected database configuration is required');
    const response = await fetch(`${url}/rest/v1/rpc/team_worksheet_snapshot`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ _reason: 'VISITOR_ACCESS_TEST' }),
    });
    expect([401, 403]).toContain(response.status);
    expect((await response.json()).code).toBe('42501');
  });
});