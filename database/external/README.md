# Menyiapkan database di Supabase sendiri (deploy di luar Lovable)

Dua berkas ini menyiapkan seluruh database aplikasi di project Supabase milik sendiri:

| Berkas | Isi |
| --- | --- |
| `01-schema.sql` | 48 tabel, 13 fungsi, 88 aturan akses, hak akses, dan 4 folder penyimpanan |
| `02-seed.sql` | Isi awal: CMS GGS (jadwal, diskon, layanan), daftar email admin, konten situs, harga dasar tim |

Keduanya aman dijalankan berulang: tidak ada yang dihapus dan data yang sudah ada tidak ditimpa.

## Cara otomatis (setelah repositori tersambung ke GitHub)

1. Di Supabase: **Connect → Session pooler**, salin connection string dan isi password database.
2. Di GitHub: **Settings → Secrets and variables → Actions → New repository secret**, nama `SUPABASE_DB_URL`, isi dengan connection string tadi.
3. Buka tab **Actions → Setup database → Run workflow**. Setelah itu workflow berjalan sendiri setiap berkas di folder ini berubah.

## Cara manual

- Tempel isi `01-schema.sql` lalu `02-seed.sql` di **SQL Editor** Supabase dan jalankan berurutan, atau
- `SUPABASE_DB_URL="..." scripts/external-db/apply.sh`

## Setelan di Vercel

`SUPABASE_URL`, `VITE_SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, dan (opsional) `APP_SESSION_SECRET`, semuanya dari project Supabase yang sama. Deploy ulang setelah mengisinya.

## Yang tidak ikut

Akun pengguna, transaksi kasir, booking, dan berkas unggahan tidak ada di sini. Akun admin dibuat lewat pendaftaran;
email yang ada di daftar admin otomatis mendapat peran admin setelah emailnya dikonfirmasi.

## Memperbarui berkas

`01-schema.sql` dibuat dari struktur database yang berjalan (tanpa isi baris) dan `02-seed.sql` dari berkas seed di `database/`:

```
python3 scripts/external-db/snapshot.py /tmp/catalog.json
python3 scripts/external-db/generate.py /tmp/catalog.json
```
