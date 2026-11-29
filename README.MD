# BarkosKu Admin Dashboard

*Dashboard* admin berbasis web untuk BarkosKu, aplikasi jual beli barang bekas kos berbasis Android yang dikembangkan sebagai Tugas Akhir di Sekolah Vokasi Universitas Gadjah Mada.

## Fitur

- Statistik jumlah pengguna, penjual, iklan aktif, iklan terjual, dan iklan aktif per kategori
- Daftar dan pencarian pengguna, serta blokir dan buka blokir akun
- Daftar iklan dengan filter status, serta menonaktifkan dan mengaktifkan kembali iklan
- Pengelolaan kategori dan subkategori
- Halaman khusus pengujian relevansi rekomendasi: progres Sesi 1 dan penilaian rekomendasi Sesi 2

## Teknologi

React, [Refine](https://refine.dev), Ant Design, dan Supabase (proyek yang sama dengan aplikasi Android).

## Menjalankan

1. Buat file `.env`:

   ```
   VITE_SUPABASE_URL=<URL proyek Supabase>
   VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
   ```

2. Jalankan:

   ```bash
   npm install
   npm run dev
   ```

Hanya akun yang terdaftar pada tabel `admins` yang dapat masuk. Hak akses admin diperiksa oleh fungsi `is_admin()` pada kebijakan *Row Level Security* di basis data, bukan hanya di tampilan *dashboard*.
