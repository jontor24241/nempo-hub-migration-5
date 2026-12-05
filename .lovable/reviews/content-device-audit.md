# Pemeriksaan konten dan perangkat

Aturan: isi bawaan pengunjung tetap tampil saat koneksi gagal, foto tidak hilang setelah kompresi,
dan perubahan admin tetap menjadi acuan bila berhasil dimuat.

## GGS — kode dibaca dan halaman dibuka
- Beranda dan kartu layanan: 108 layanan dari dua pricelist; 8 sorotan per studio; fallback tertanam.
- Pricelist pria/wanita: JSON tertanam; live CMS menggantikan bila valid, termasuk daftar kosong.
- Halaman kategori layanan dan booking: memakai daftar layanan yang sama; harga dan studio tidak berubah.
- Katalog produk dan keranjang: 8 produk tertanam; fallback saat koneksi gagal, daftar kosong tetap dihormati.
- Informasi studio: kontak dan identitas bawaan tertanam untuk koneksi gagal.
- Tim, model rambut, Home Service, banner: gambar lokal; 85 WebP; JPEG/PNG pengganti untuk browser tanpa WebP.
- Jadwal, diskon, voucher: fallback JSON lokal dan live CMS; 13 jadwal serta 18 promo dipulihkan,
  termasuk 10 promo Desember. Tanggal kedaluwarsa tidak diperpanjang.
- Kelas, journal, acara, karir, membership, cabang: panel bawaan dibaca;
  program yang belum ditetapkan tidak diisi dengan jadwal/harga/alamat rekaan.
- Video lama masih ada sebagai berkas lokal; kode terkini memang memakai foto statis Home Service.
- API publik site/services/products dan CMS dibaca; logika transaksi, akses admin, dan data pelanggan tidak diubah.

## Nempo
- Banner, mitra, portofolio, acara, Tour and Travel, 51 harga tim: isi bawaan dipulihkan dan dibaca kembali.
- Beranda, Tour and Travel, Event Organizer: unduhan di atas footer; petunjuk membuka di dalam halaman,
  tanpa panel mengambang atau dialog. Versi HP dan tablet diuji.
- Footer Raksa memakai unduhan inline yang sama (kode dibaca); halaman publik masuk memerlukan kata sandi,
  sehingga tampilan setelah masuk belum diverifikasi pada pemeriksaan ini.
- Penawaran klien, pengaturan tim, transaksi, akun lama, dan berkas unggahan lama bukan isi pengunjung;
  tidak dibuat-buat atau ditimpa. Pemulihan produksi memerlukan cadangan proyek lama.

## Browser lama
- CSS: lapisan dihapus, warna diturunkan, viewport/safe-area memiliki pengganti, overflow clip diganti hidden.
- JavaScript: target Chrome 64 / Safari 12 / Firefox 68 / Edge 79; observer dan fungsi modern diberi pengganti.
- GGS diuji pada 360 dan 890 piksel, juga dengan observer dihapus dan seluruh WebP diblokir;
  foto pengganti tampil dan tidak ada kesalahan halaman.
- Ini simulasi kemampuan di Chromium modern, bukan pengujian browser lama asli.
  Browser tanpa dukungan modul JavaScript, sertifikat HTTPS yang terlalu tua, dan tablet fisik belum diverifikasi.