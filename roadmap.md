# Migration roadmap — Nempo.id (remix of garut-migration-hub-5)

## Done
- [x] Code migrated: routes, components, apps, assets, styles
- [x] Lovable Cloud enabled; 24 content tables created with row-level security and access grants
- [x] Missing tables created: `database/missing-tables.sql` (team identity, team workspace,
      client packages, worksheet settings/backups, page content, portfolio events,
      lomba registrations, donations, studio CMS/sales, rate-limit hits) — 33 public tables now
- [x] Missing database functions created: `hidden_portfolio_event_keys`, `is_team_manager`,
      `mask_nama`, `cek_donasi_bibit`, `peringkat_donasi_bibit`, `ringkasan_donasi_bibit`,
      `team_worksheet_snapshot`, `create_team_worksheet_backup`, `restore_team_worksheet_backup`,
      `ggs_receive_booking`, `open_team_client_package`
- [x] Build clean: `build OK` after the schema and generated types were regenerated
- [x] Admin CMS account works — signing in at /admin provisions it and opens the dashboard
- [x] Public pages open: home, /wedding-invitation, /lomba, /garut-beans, /team (login screen)

## Open
- [x] Audit bundled visitor content and embedded GGS media; restore missing GGS schedule/promos,
      banners, partners, portfolio, events, Tour and Travel and 51 team price rows without overwriting edits.
- [x] Convert 85 GGS photos/icons to WebP (photo payload 6,694 KB -> 3,244 KB),
      preserve JPEG/PNG fallbacks and PNG device/print icons; no broken images in mobile/tablet checks.
- [x] Move the app download offer directly above shared footers; installation instructions expand inline.
- [x] Extend old-browser support with observer and secure ID polyfills and viewport/clip fallbacks;
      GGS tested with missing observers and blocked WebP. Actual antique hardware remains unverified.
- [x] GGS home service cards embed the bundled pricelists; verified 8 cards per studio,
      photos, prices and booking forms on tablet/mobile, including failed service requests.
1. [x] Load bundled content: `database/site-content-seed.sql`, `database/team-base-prices-content.sql`,
      `database/tour-travel-content.sql`, `database/restore-after-remix.sql`
2. [x] Create the storage buckets the app writes to: `yearbook-moments`, `team-documents`,
      `event-posters`, `lomba-pendaftaran`
3. [x] Team workspace sign-in at /team verified end to end — it now opens the workspace
      (Anggota, Tugas, KPI, Dokumen, Diskusi, Acara, Penggajian, Data diri, Sertifikat,
      Penyusunan Paket, Cadangan) with no console or network errors
4. [x] Restore GGS admin login information and CMS defaults; verified login, 13 staff schedules,
      18 discounts, both studio price lists, all admin menus, and the small-screen login screen.
      The public published site is not available yet, so the final deployed address remains unchecked.
5. [x] Owner confirmed empty content is intentional; do not restore seed rows merely because tables are empty.
      Old production records/accounts are optional and only imported if a backup is supplied later.
5a. [x] GGS admin login uses a browser-session cookie with no persistent expiry; password is required again
      after the browser closes. Unit test and real browser close/reopen flow passed with no runtime errors.
6. [ ] Publish all currently embedded data and system configuration to the live web (owner requested); keep intentionally empty content empty.
      Blocked: the publish request was declined, so no live deployment was performed.
7. [ ] Verify on the owner's actual old tablet after publishing (model/browser unknown; physical device unavailable here).

## Verified this session
- GGS admin CMS at `/ggs-hair-studio/admin` opens, the built-in password logs in, and the
  dashboard (Kasir, Booking, Karyawan, Transaksi, Diskon, Layanan, Backup) renders with no console errors.
  Entry points confirmed visible on tablet and phone: header icon `aria-label="Login admin"` and the footer "Admin" link.
8. [x] Admin logins (GGS CMS, Raksa Bumi) and the booking endpoint no longer require the Lovable-only key:
      `kunciRuntime()` falls back to `APP_SESSION_SECRET`, then the backend service key, so a Vercel deploy works.
      The owner's Vercel project still needs the backend URL/keys set and the new code pushed (cannot be done from here).
9. [x] External Supabase setup scripts for the WHOLE database (owner request, not only GGS): schema, functions,
      access rules, storage buckets and bundled seed content, committed to the repo so they travel with the GitHub connection.
      Done: `database/external/01-schema.sql` + `02-seed.sql`, `scripts/external-db/apply.sh`, GitHub workflow `Setup database`.
      Verified on an empty PostgreSQL 16 with Supabase stand-ins: applied twice without errors, structure identical to the running
      database (48 tables, 13 functions, 88 access rules). Not run against the owner's real Supabase (no access).
10. [x] Repaired what the remix left behind: 24 media files re-uploaded into this project's own storage
      (every address serves again), the missing schema baseline records rebuilt in `docs/schema-baseline/`
      from the running database, the admin role grant trigger restored, the "Aktifkan akun" entry put back
      on the CMS sign-in screen, and public read rights on site settings and partnership proposals taken back.
      Full suite green: 1238 passed, 1 skipped (the site password rule needs that secret present).

## Remix (new empty database)
- [x] Tables, keys, indexes (migration 0000_nempo_tables)
- [x] Confirmed 13 database functions; restored verified-email admin auto-grant trigger.
- [x] Restored 86 public-table policies, 2 storage policies, scoped table grants, and team person_id indexes.
- [x] Kept intentionally empty content empty; bundled seed files were not loaded.
- [x] Enabled email/password sign-in; shared admin and team accounts provisioned through the existing login flows.
- [x] Home, /admin, and /team opened in the browser; both sign-ins reached their workspaces without runtime errors.
- [x] Regenerated external setup SQL from the connected database catalog.
- [ ] Compare the team page with https://www.nempogarut.com/team and correct deployment-specific differences that can be reproduced.

## Simple GGS storage for GitHub + Vercel
- [x] Removed EO package-price note and verified at 390/890/1280px; existing deployed-site desktop/phone checks passed. New EO removal reaches Vercel after owner redeploys.
- [x] Updated the confirmed Piping portrait to long sleeves, compositing only the sleeves to preserve her original face and photo layout; rebuilt GGS and verified the image loads on home and /our-team at 390/1280px without runtime errors. Vercel receives it on redeploy.
- [x] Owner clarified this migration only needs the appearance and system; old-data and account recovery are out of scope, and transaction records remain empty.
- [x] Remove the technical server-configuration warning from GGS admin.
- [x] Add private Vercel storage for GGS settings, bookings, transactions, and backups without the old database credentials.
- [x] Keep existing Lovable Cloud data available; never overwrite it or silently store only on one device.
- [x] Verified GGS login, booking save/read after reload, public settings privacy, and deletion on tablet and phone against Cloud; 203 GGS tests passed, including the Blob driver, backup-date handling, and public-booking rate limit.
- [ ] Verify the owner's newly created Vercel Blob store after the owner finishes tidying the current preview data and redeploys; the preview data is the source to keep.
- [x] Audited 38 public routes on preview and www.nempogarut.com, plus loaded-state rechecks, main admin/team sign-ins, and every GGS data menu. Preview pages and workspaces open without runtime errors; password gates are intentional. The live site still runs the old deployment and shows the removed GGS warning until redeploy. Content tables remain intentionally empty, while bundled GGS services/schedules are visible.
