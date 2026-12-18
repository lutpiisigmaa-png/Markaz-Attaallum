# Audit Markaz At-Ta'allum

## Ruang lingkup

Markaz mendukung bimbingan tatap muka di Hayy Sabik, Kairo. Situs publik memperkenalkan program dan mengarahkan pengunjung ke pendaftaran. Portal menghubungkan murid, guru, admin dan eksekutif. Titik awal pekerjaan adalah salinan MARKAZ-FIX. Cabang ini memuat aplikasi web dan alat persiapan Cloudflare. Arsip operasional, skrip SQL lama dan sumber fungsi backend tetap di folder asal.

## Peta aplikasi

- Halaman HTML menentukan konteks melalui data-page. app.js mengatur tampilan, menu, formulir dan aksi pengguna. styles.css memuat gaya dasar dan portal.css menyesuaikan tampilan lintas ukuran.
- supabase-client.js menghubungkan aplikasi ke Supabase. config.js memetakan tabel ke data aplikasi dan memuat data berdasarkan peran. Sesi, kebijakan akses per baris, fungsi database dan penyimpanan masih bergantung pada proyek tersebut.
- Pengunjung melihat katalog, mendaftar, lalu memilih program dan paket. Penerbitan NIA bergantung pada proses pendaftaran. Pengelola menangani akun dan administrasi. Guru menangani kegiatan kelas. Murid melihat jadwal, absensi, materi dan progres. Kuis serta Taalo menggunakan modul terpisah.
- pwa.js, sw.js dan manifest.json mengatur pemasangan dan cache. Data terbaru dan autentikasi tetap membutuhkan koneksi.

## Temuan dan tindak lanjut

| Temuan | Perubahan atau pemeriksaan lanjutan |
| --- | --- |
| Aksi utama bersaing dengan video dan navigasi di layar kecil | Pisahkan tombol daftar, cari program dan masuk. Sediakan poster lokal, kontrol video, menu ponsel dan kontrol gerak. |
| Mencari program membutuhkan banyak guliran | Tambahkan pencarian, filter pendaftaran terbuka dan tombol reset. Pertahankan konten statis saat koneksi gagal. |
| Pengunjung ikut memuat data yang baru dibutuhkan setelah masuk | Beranda membaca empat kelompok data publik, yaitu program, pengumuman, media dan pengaturan. |
| Formulir panjang dan kesalahan sulit dilacak | Rapikan kolom sesuai lebar layar, tambahkan tampilan kata sandi dan umpan balik saat mengirim. |
| Menu dan tabel dasbor padat | Perjelas status aktif, fokus keyboard, label dan area sentuh. Uji ulang tabel panjang memakai akun uji berisi data. |
| Berkas pengembangan bercampur dengan sumber situs | Build hanya menyalin aset publik yang ditentukan. Jangan gunakan folder akar sebagai direktori aset Cloudflare. |

## Pengujian

- Jalankan `npm run build` dengan Node 24. Periksa simulasi dengan `npx --yes cf@1.2.0 deploy dist --dry-run`. Nama Worker mengikuti nama paket. Simulasi berhasil tanpa mengubah trafik.
- Chrome desktop dengan lebar 320, 390, 820 dan 1440 piksel menampilkan beranda, masuk, pendaftaran dan empat dasbor tanpa halaman melebar. Empat dasbor memakai profil simulasi dengan data kosong. Pemeriksaan otomatis axe untuk WCAG 2 A dan AA pada 320 piksel tidak menemukan pelanggaran di tampilan yang diuji.
- Uji interaksi mencakup Escape di menu, pencarian tanpa hasil, reset ke tujuh program serta tampil dan sembunyikan kata sandi. Lanjutkan pengujian di perangkat Android fisik, termasuk rotasi, keyboard, pemasangan PWA, koneksi lambat dan pembaruan cache.
- Sebelum rilis, uji tautan verifikasi email dan izin asal Cloudflare, pergantian peran, alur NIA, akses guru, absensi, unggahan materi, kuis, Taalo serta transaksi uji. Pengujian tidak mengirim formulir ke produksi.

## Urutan migrasi

1. Pertahankan Vercel dan Supabase selama uji. Setelah akun Cloudflare terhubung, periksa Worker tujuan, publikasikan versi uji terpisah dan periksa tautan HTML serta callback autentikasi.
2. Ambil inventaris langsung skema, aturan akses, trigger, akun, bucket, fungsi aktif dan volume data memakai akun yang mendapat izin. Sediakan cadangan yang bisa dipulihkan.
3. Jalankan `node stage-catalog.mjs` untuk menyiapkan hanya katalog publik. Uji lokal SQLite memeriksa nilai per kolom dan relasi empat tabel. Hasil uji awal mencakup 7 program, 20 mata pelajaran, 12 paket dan 48 relasi. File .migration-local/catalog.sql hanya untuk D1 uji kosong. Belum ada koneksi D1 pada aplikasi.
4. Siapkan layanan Workers untuk memvalidasi identitas, peran dan akses setiap permintaan sebelum mengalihkan data. Rancang pengganti Auth, aturan akses per baris, penerbitan NIA, notifikasi waktu nyata serta akses berkas privat. Uji salinan berkas R2 dengan pembandingan isi.
5. Lima folder fungsi lokal menangani pembuatan akun, Xendit, webhook KRIS, sinkronisasi absensi Sheets dan Taalo. Verifikasi fungsi yang benar-benar aktif, pengaturan penyedia dan percobaan ulang tanpa transaksi ganda.
6. Bandingkan data dan hasil tindakan seluruh peran antara kedua lingkungan. Saat mengalihkan trafik, hentikan penulisan sebentar, salin perubahan terakhir dan rekonsiliasi. Bila perlu kembali ke versi sebelumnya, rekonsiliasi juga perubahan setelah pengalihan agar tidak ada transaksi yang hilang.

Sumber teknis meliputi [routing Workers](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) dan [SQL D1](https://developers.cloudflare.com/d1/sql-api/sql-statements/).
