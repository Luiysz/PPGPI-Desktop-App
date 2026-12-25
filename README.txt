DATABASE PPGPI IMANUEL DANAWERIA
Aplikasi web React + Vite (dibuka lewat browser, tanpa installer)

STRUKTUR PROYEK
- src/            kode React (view, komponen, penyimpanan)
- src/lib/        data awal dan penyimpanan data (Supabase)
- supabase/       skema SQL untuk SQL Editor Supabase
- .env            URL + anon key Supabase (jangan dibagikan)
- .env.example    contoh isi .env
- index.html      halaman utama Vite
- vite.config.mjs pengaturan Vite (host jaringan + info IP di terminal)
- assets/         ikon aplikasi
- package.json    daftar perintah dan dependensi

PERSIAPAN SUPABASE (sekali saja)
1. Buat akun dan project baru di https://supabase.com (paket Free cukup).
2. Buka project -> SQL Editor -> New query.
3. Salin seluruh isi supabase/schema.sql, tempel, lalu klik Run.
   Script ini membuat tabel public.app_state, bucket Storage "foto",
   dan policy aksesnya. Aman dijalankan ulang.
4. Buka Project Settings -> API, salin Project URL dan anon/publishable key.
5. Isi file .env:
   VITE_SUPABASE_URL=https://PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=anon-key-dari-dashboard
   VITE_SUPABASE_BUCKET=foto
6. Jangan pakai service_role key di .env. File .env tidak ikut git
   (sudah ada di .gitignore).

MENJALANKAN DI LAPTOP
1. Install Node.js LTS dari https://nodejs.org (sekali saja).
2. Buka folder proyek ini, lalu buka Terminal.
3. Pertama kali saja:
   npm install
4. Setiap kali mau memakai aplikasi:
   npm run dev
5. Buka http://localhost:5173 di browser.
6. Jika tampil "Supabase belum dikonfigurasi", periksa lagi isi .env lalu
   jalankan ulang npm run dev.

MENGUJI / MEMAKAI DI HP
1. Pastikan laptop dan HP terhubung ke Wi-Fi yang sama.
2. Jalankan:
   npm run dev
3. Terminal akan menampilkan alamat seperti ini:
   Database PPGPI Imanuel Danaweria - mode web (dev)
   Laptop ini   : http://localhost:5173/
   HP / Wi-Fi   : http://192.168.1.10:5173/
4. Di browser HP, buka alamat "HP / Wi-Fi" tersebut.
5. Jika Windows menanyakan izin firewall saat pertama kali, pilih Allow access.
6. Selama terminal masih terbuka, perubahan file langsung tampil di browser
   (tidak perlu build ulang). Tekan Ctrl+C di terminal untuk menghentikan.

LOKASI DATA
- Data (database, foto dokumentasi, logo) disimpan di Supabase, bukan lagi di
  browser. Laptop dan HP yang membuka alamat yang sama akan melihat data yang
  sama, selama keduanya terhubung internet.
- Database: tabel public.app_state, satu baris id = "main" berisi seluruh data
  dalam bentuk JSON.
- Foto dan logo: Supabase Storage, bucket "foto" (folder dokumentasi/ dan
  logo/). Yang disimpan di data hanya URL publik gambarnya.
- Batas upload: 8 MB per gambar, format JPG/PNG/WebP/GIF (diatur di schema.sql).
- Data lama yang tersimpan di browser (IndexedDB) tidak ikut pindah otomatis.
  Jika masih perlu, Export JSON dari versi lama lalu Import JSON di versi ini.
- Lakukan Export JSON secara berkala sebagai cadangan di luar Supabase.

MENU BACKUP
- Export JSON: menyimpan seluruh data ke satu file untuk cadangan. Isinya
  hanya data dan link gambar, bukan file gambarnya.
- Import JSON: memuat kembali data dari file cadangan. Data yang tidak lengkap
  dirapikan otomatis agar halaman tidak error.
- Backup ZIP Lengkap: menyimpan data.json beserta file gambar yang dapat
  diunduh ke satu file ZIP. Link gambar luar yang menolak unduhan dilewati.
- Buka Folder Data: tidak tersedia di mode web karena data ada di Supabase.
- Reset Database: mengembalikan data ke contoh awal (data lama hilang) dan ikut
  menghapus gambar di bucket "foto" (folder dokumentasi/ dan logo/).
- Riwayat Perubahan: menampilkan 20 perubahan terakhir (waktu, akun, ringkasan).
  Setiap simpanan editor juga menyimpan salinan data di tabel app_history.
- Saat foto dokumentasi atau logo dihapus/diganti, file lama di Storage ikut
  dihapus agar bucket tidak penuh.

PERUBAHAN TERBARU
- Jalankan ulang supabase/schema.sql agar tabel app_history, policy-nya, dan
  publikasi realtime untuk app_state dibuat.
- Data dimuat ulang otomatis saat editor lain menyimpan (Supabase Realtime).
  Jika dua editor menyimpan bersamaan, simpanan yang memakai data lama ditolak
  dengan pesan agar halaman dimuat ulang.
- Foto dokumentasi dan logo dapat diunggah dari perangkat (maksimal 8 MB,
  format JPG/PNG/WebP/GIF). Ukuran dan format dicek sebelum upload.
- Aplikasi dapat dipasang ke layar utama HP (PWA) setelah di-deploy lewat HTTPS.
- Jalankan "npm run lint" untuk memeriksa kode.

CATATAN
- Aplikasi ini hanya berjalan sebagai web. Tidak ada installer atau aplikasi
  desktop (.exe). Untuk produksi, jalankan npm run build (lihat DEPLOY KE VERCEL).
- Pengunjung dapat membaca data dan mengunduh cadangan. Hanya akun editor
  yang terdaftar boleh mengubah data setelah SQL terbaru dijalankan.
- Data dan foto tetap bisa dibaca publik oleh siapa pun yang memiliki akses.
- Untuk mengakses dari HP, laptop harus tetap menyala dan `npm run dev`
  tetap berjalan.
- Agar alamat HP tidak berubah, sebaiknya laptop memakai IP jaringan yang
  tetap (tidak berganti setiap konek).
- Service worker (mode offline untuk file tampilan) hanya aktif di hasil build
  produksi, bukan saat npm run dev.
- Jika export JSON memakai data lama, impor ulang file tersebut lewat menu
  Backup setelah login sebagai editor.

AKUN LOGIN PENGELOLA
1. Jalankan seluruh isi supabase/schema.sql terbaru di Supabase SQL Editor.
   Ini mengganti policy lama yang mengizinkan pengunjung mengubah data.
2. Di Supabase Dashboard > Authentication > Users, tambahkan pengguna dengan
   email dan kata sandi. Konfirmasi email saat membuat akun jika tersedia.
3. Di SQL Editor jalankan perintah berikut setelah mengganti alamat email:

   insert into public.editor_accounts (user_id)
   select id from auth.users where email = 'pengelola@example.com'
   on conflict (user_id) do nothing;

   Pastikan email sesuai akun yang sudah dibuat; jika tidak, tidak ada baris
   yang ditambahkan. Kata sandi dikelola di Authentication, bukan di SQL ini.
4. Login melalui tombol Login di aplikasi. Cabut izin dengan perintah:

   delete from public.editor_accounts where user_id =
     (select id from auth.users where email = 'pengelola@example.com');

Jika ada policy tambahan yang dibuat sendiri di Supabase, periksa dan hapus
policy yang masih memberikan akses tulis publik.

DEPLOY KE VERCEL
1. Login ke Vercel dan buat project dari folder atau repository ini.
2. Di pengaturan Environment Variables Vercel, isi nilai dari .env untuk:
   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, dan VITE_SUPABASE_BUCKET.
   Gunakan anon/publishable key, jangan gunakan service_role key.
3. Build Command: npm run build; Output Directory: renderer (vercel.json).
4. Jalankan deploy dari Vercel Dashboard atau dengan Vercel CLI.
   Login: npx vercel login; deploy preview: npx vercel; produksi: npx vercel --prod.
5. Jalankan SQL Supabase dan buat akun editor sebelum dipakai. Data yang
   dapat dibaca publik akan tersedia bagi pengunjung alamat Vercel.
