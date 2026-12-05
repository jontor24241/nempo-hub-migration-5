# GGS dengan GitHub dan Vercel

GGS dapat menyimpan pengaturan, booking, dan transaksi di satu penyimpanan privat Vercel.
Tidak perlu memasang database SQL atau memasukkan dua pengaturan database lama.
Data tersimpan bersama untuk semua perangkat admin, bukan hanya di browser.

## Sekali saja di Vercel

1. Buka proyek web Anda di Vercel, lalu **Storage**.
2. Buat **Blob store** dan pilih akses **Private**, bukan Public.
3. Hubungkan penyimpanan tersebut ke proyek web, termasuk lingkungan Production.
   Vercel menyediakan `BLOB_READ_WRITE_TOKEN` untuk proyek yang terhubung.
4. Setelah perubahan GitHub masuk, jalankan **Redeploy**.
5. Buka `/ggs-hair-studio/admin`, masuk dengan password GGS yang biasa dipakai,
   simpan satu perubahan, lalu muat ulang untuk memastikan perubahan tetap tersimpan.

Koneksi ini dilakukan di akun Vercel pemilik; membuat kode di Lovable tidak otomatis
membuat penyimpanan di akun Vercel. Biaya dan kuota mengikuti paket Vercel Anda.
Jangan memasukkan token penyimpanan ke GitHub atau variabel berawalan `VITE_`.

## Data lama dan backup

- Preview Lovable tetap menggunakan data Cloud yang sudah ada selama token Vercel belum dipasang.
- Penyimpanan Vercel baru dimulai kosong; jadwal, diskon, dan layanan bawaan tetap tersedia seperti sebelumnya.
- Untuk memindahkan data lama, unduh melalui **Backup data** di tempat data lama berada,
  lalu pulihkan file tersebut di admin GGS di Vercel.
- Proses pemulihan tetap mempertahankan transaksi dan booking dengan ID yang sudah ada.
- Data pribadi pelanggan tetap privat; halaman umum hanya membaca jadwal, diskon, dan layanan.
- GitHub menyimpan kode, bukan transaksi harian. Data Vercel tidak hilang ketika web di-deploy ulang.