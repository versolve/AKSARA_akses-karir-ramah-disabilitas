# Prosera — Profesi Setara (Portal Karier Inklusif)

**Prosera (Profesi Setara)** adalah portal karier inklusif untuk **semua talenta** yang dilengkapi fitur aksesibilitas komprehensif guna mempermudah pelamar penyandang disabilitas serta membantu perusahaan membangun proses rekrutmen yang adil, setara, dan terukur.

Dibuat untuk mata kuliah **Pemrograman Web Enterprise (PWE)** dan mendukung pencapaian **SDG 8** (*Decent Work & Economic Growth*) serta **SDG 10** (*Reduced Inequalities*).

---

## 🌟 Fitur Utama

### 1. Aksesibilitas Web & Dukungan Disabilitas (WCAG 2.1)
- **Floating & Header Accessibility Toolbar**: Kontrol aksesibilitas tersedia di header dan sudut halaman.
- **Text-to-Speech (TTS) Bahasa Indonesia**: Membacakan konten halaman dan rincian lowongan menggunakan Web Speech API.
- **Skala Ukuran Teks Dinamis**: Pengaturan ukuran teks (`80%` – `125%`) berbasis variabel CSS `--font-scale`.
- **Mode Kontras Tinggi & Mode Gelap/Terang**: Mendukung *High Contrast Mode* dan *Dark/Light Mode*.
- **Navigasi Keyboard**: Mendukung tautan *"Lewati ke konten utama"*, fokus indikator jelas (`focus-visible`), dan target klik minimal `44×44px`.

### 2. Multi-Role Portal (Pelamar, Perusahaan, Admin)
- **Pelamar**: Profil karier, profil kebutuhan akomodasi/aksesibilitas, lowongan favorit, lacak status lamaran, ekspor riwayat CSV, pesan dua arah dengan HR, serta **AI Career Assistant** (Job Matching, Skill Gap Analysis, & ATS CV Reviewer / CV Builder).
- **Perusahaan (HR)**: Pengajuan verifikasi akun & fasilitas aksesibilitas perusahaan, manajemen lowongan, seleksi & penjadwalan wawancara pelamar, Database Kandidat (*Talent Pool*), Business Intelligence, dan ekspor laporan PDF/CSV.
- **Administrator**: Moderasi & verifikasi perusahaan/lowongan, kelola pengguna, **AI API Management**, kelola banner beranda & halaman auth, kustomisasi branding & logo (`system_settings.json`), otomatisasi & desain template email, pusat pesan/pengumuman, serta laporan operasional.

---

## 💻 Tech Stack

- **Backend**: Laravel 13 (PHP ^8.3), Laravel Fortify, Laravel Wayfinder
- **Database**: MySQL (Laragon / XAMPP) atau SQLite
- **Frontend**: Inertia.js v3 + React 19 + TypeScript
- **Styling & Animasi**: Tailwind CSS v4, Lucide React, Motion, Lenis
- **Build Tool**: Vite 8 (`vite-plus`)

---

## 🚀 Panduan Instalasi & Menjalankan Aplikasi

### 1. Persyaratan Sistem
- **PHP** >= `8.3` (ekstensi standar Laravel + `gd`/`fileinfo`/`pdo_mysql`)
- **Composer** >= `2.x`
- **Node.js** >= `20.x` & **npm**
- **MySQL** (misalnya via Laragon / XAMPP di port `3306`) atau **SQLite**
- **Git**

### 2. Langkah Instalasi dari Awal

```bash
# 1. Clone repository dan masuk ke folder proyek
git clone <url-repository>
cd AKSARA

# 2. Install dependensi PHP & Node.js
composer install
npm install

# 3. Salin file environment dan buat application key
cp .env.example .env
php artisan key:generate
```

*(Jika menggunakan PowerShell di Windows, gunakan `Copy-Item .env.example .env` sebagai pengganti `cp`.)*

### 3. Konfigurasi Database (`.env`)

Pilih salah satu konfigurasi di file `.env`:

**Opsi A — Menggunakan MySQL (Laragon / XAMPP, Disarankan)**  
Buat database kosong bernama `prosera` (atau `aksara`), lalu sesuaikan `.env`:

```env
APP_NAME=Prosera
APP_LOCALE=id
APP_FAKER_LOCALE=id_ID

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=prosera
DB_USERNAME=root
DB_PASSWORD=
```

**Opsi B — Menggunakan SQLite (Cepat tanpa MySQL)**  
Biarkan konfigurasi default `.env.example` dan pastikan file database ada:

```bash
php -r "file_exists('database/database.sqlite') || touch('database/database.sqlite');"
```

*(Opsional untuk pengiriman email SMTP, Login/Daftar Google OAuth, dan kunci AI eksternal: isi `MAIL_*` serta `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` dengan callback `${APP_URL}/auth/google/callback`, dan atur API Key Gemini/OpenAI di menu Admin **AI API Management** — jika belum ada API Key eksternal, sistem otomatis menyediakan fallback **Mock AI Engine** lewat seeder.)*

### 4. Migrasi Database, Seeder, Link Media & Build Frontend

```bash
# 1. Jalankan migrasi seluruh tabel
php artisan migrate --force

# 2. Isi data demo, banner beranda, konfigurasi AI fallback, dan log aktivitas
php artisan db:seed
php artisan db:seed --class=BannerSeeder
php artisan db:seed --class=AiApiConfigSeeder
php artisan db:seed --class=ActivityLogSeeder

# 3. Hubungkan storage publik (wajib agar gambar, logo, ikon, banner, dan CV tampil)
php artisan storage:link

# 4. Bersihkan cache konfigurasi & view
php artisan optimize:clear

# 5. Build aset frontend & tipe Wayfinder
npm run build
```

> **Catatan Media (Gambar, Ikon, Logo, Banner, & Contoh CV):**  
> Seluruh aset media pada `public/images/` (logo, ikon, ilustrasi) dan `storage/app/public/` (logo branding terang/gelap, logo perusahaan demo, banner, avatar, dan contoh CV) serta konfigurasi branding [storage/app/system_settings.json](storage/app/system_settings.json) **sudah disertakan di dalam Git**. Setelah menjalankan `php artisan storage:link`, seluruh media akan langsung tampil tanpa perlu unggah ulang.

### 5. Menjalankan Server Lokal

Untuk pengembangan harian (menjalankan Laravel server, queue worker, logs, dan Vite dev server sekaligus):

```bash
composer run dev
```

Atau jalankan di dua terminal terpisah:

```bash
# Terminal 1 — Backend Laravel
php artisan serve

# Terminal 2 — Vite Dev Server (hot reload CSS/TSX)
npm run dev
```

Akses aplikasi di browser melalui **`http://localhost:8000`**.

> **Troubleshooting Tampilan/CSS:**  
> Jika perubahan CSS/React tidak langsung terlihat saat hanya menjalankan `php artisan serve`, jalankan `npm run build`. Jika sebelumnya pernah menjalankan `npm run dev` lalu menghentikannya, pastikan file `public/hot` sudah terhapus agar Laravel memuat hasil build terbaru di `public/build/`.

---

## Deploy frontend mandiri ke Vercel

Vercel menyajikan halaman awal dan aset React. Laravel tetap berjalan di hosting PHP bersama MySQL. Vercel meneruskan permintaan data, formulir, login, dan unduhan ke Laravel. Frontend dan backend perlu dideploy dari revisi yang sama.

1. Deploy Laravel ke origin backend, misalnya `https://backend.example.com`. Set document root ke `public/`, siapkan database, dan jalankan migrasi serta `php artisan storage:link`.
2. Siapkan project Vercel dan domain frontend yang stabil. Di `.env` Laravel, isi `APP_URL` dan `STANDALONE_FRONTEND_URL` dengan origin frontend tersebut, aktifkan `SESSION_SECURE_COOKIE=true`, dan biarkan `SESSION_DOMAIN` kosong agar cookie terikat ke host. Jalankan ulang `php artisan config:cache` setelah menyimpan perubahan.
3. Build dari checkout yang memiliki PHP 8.3+, Composer, dan Node 22. Vite memakai Wayfinder, jadi tahap build ini juga menjalankan Artisan. Build tidak memerlukan kredensial database produksi.

   Contoh PowerShell untuk build dan upload artifact ke domain produksi project frontend.

   ```powershell
   composer install
   npm.cmd ci
   npx.cmd vercel link
   $env:PROSERA_BACKEND_URL = 'https://backend.example.com'
   $env:STANDALONE_FRONTEND_URL = 'https://app.example.com'
   npm.cmd run build:frontend
   npx.cmd vercel deploy --prebuilt --prod
   ```

   Perintah build membuat `.vercel/output` berisi HTML, aset React, dan aturan routing Vercel. Gunakan domain frontend yang sama dengan `STANDALONE_FRONTEND_URL` saat menguji aplikasi. Untuk Google OAuth, daftarkan callback `https://app.example.com/auth/google/callback` di pengaturan Google dan sesuaikan `GOOGLE_REDIRECT_URI`.

4. Uji halaman utama, buka langsung `/app/dashboard`, lalu cek login, logout, dan unggah file di domain frontend.

Jika log audit atau throttle berbasis IP perlu alamat pengunjung, konfirmasi ke penyedia backend cara mempercayai IP pengunjung yang diteruskan oleh proxy.

## Penyimpanan gambar dan dokumen

Gambar publik seperti banner, logo, dan avatar dapat dilayani langsung dari Cloudflare R2 atau S3. CV, sertifikat, dan dokumen verifikasi memakai penyimpanan privat. Laravel mengecek sesi dan izin sebelum membuka dokumen atau memberi URL unduhan sementara.

1. Buat dua bucket berbeda. Aktifkan URL publik hanya untuk bucket gambar. R2 menyediakan URL `r2.dev` untuk demo dan custom domain untuk caching produksi. Bucket dokumen tetap privat.
2. Simpan kredensial di `.env` Laravel. Token perlu izin membaca dan menulis kedua bucket.

   ```dotenv
   AWS_ACCESS_KEY_ID=isi-di-laptop
   AWS_SECRET_ACCESS_KEY=isi-di-laptop
   AWS_DEFAULT_REGION=auto
   AWS_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com
   AWS_USE_PATH_STYLE_ENDPOINT=true
   AWS_MEDIA_BUCKET=prosera-images
   AWS_MEDIA_URL=https://domain-bucket-gambar
   AWS_BUCKET=prosera-documents
   ```

3. Jalankan `composer install`, `php artisan config:clear`, lalu `php artisan media:copy-to-object-storage`. Perintah ini menyalin gambar yang diizinkan ke bucket publik dan dokumen ke bucket privat. Salinan lokal tetap tersedia untuk berkas lama.
4. Setelah penyalinan sukses, isi `PUBLIC_MEDIA_DRIVER=s3` dan `DOCUMENT_STORAGE_DRIVER=s3` di `.env`. Jalankan `php artisan config:cache` dan restart `php artisan serve` jika memakai tunnel laptop.
5. Build dan upload ulang frontend supaya rute baru `/documents/view` diteruskan ke Laravel. Coba buka gambar dan CV, lalu cek bahwa CV hanya dapat dibuka dari sesi akun yang berizin.

Pada Nginx, blok akses statis ke `/storage/cvs/`, `/storage/certifications/`, dan `/storage/company_verifications/`. Laravel melayani berkas lama lewat rute dokumen.

## 🔑 Kredensial Akun Demo

Setelah menjalankan `php artisan db:seed`, gunakan akun berikut untuk pengujian lokal. Jika akun demo ikut diekspor ke hosting publik, ganti kata sandi defaultnya sebelum ekspor.

### 1. Akun Administrator
| Peran | Email | Kata Sandi | Keterangan |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@prosera.my.id` | `password123` | Pengelola & verifikator platform |

### 2. Akun Perusahaan & UMKM
| Nama Entitas | Jenis | Email Login | Kata Sandi | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| **PT Inklusif Teknologi Nusantara** | PT Swasta | `hr@inklusiftech.id` | `password123` | IT & Software (Demo utama) |
| **PT Karya Bersama Inklusif** | PT Swasta | `hr@karyasama.id` | `password123` | Contact Center & Admin (Demo utama) |
| **PT Nusantara Energi Hijau (Persero)** | BUMN | `rekrutmen@nusantaraenergihijau.co.id` | `password123` | Energi Terbarukan · Kuota 2% (54/2.450 pegawai) · 3 Lowongan |
| **PT Trans Mobilitas Jakarta** | BUMD | `hrd@transmobilitasjakarta.co.id` | `password123` | Transportasi Publik · Kuota 2% (19/820 pegawai) · 2 Lowongan |
| **PT Karya Digital Mandiri** | PT Swasta | `talent@karyadigitalmandiri.id` | `password123` | Konsultan IT · Kuota 1% (14/265 pegawai) · 3 Lowongan |
| **PT Sinar Pangan Nusantara** | PT Swasta | `karir@sinarpangannusantara.co.id` | `password123` | Manufaktur FMCG · Kuota 1% (12/640 pegawai) · 2 Lowongan |
| **PT Akses Finansial Inklusif (AksesPay)** | Startup | `people@aksespay.id` | `password123` | Fintech · Kuota 1% (9/118 pegawai) · 3 Lowongan |
| **Kopi Tuli & Roastery Senja** | UMKM | `halo@kopisenjainklusif.id` | `password123` | Kuliner & Kopi · Kuota 1% (9/14 pegawai) · 2 Lowongan |
| **Batik Tulis Sekar Arum Jogja** | UMKM | `sekararum.batik@gmail.com` | `password123` | Kerajinan Batik · Kuota 1% (6/26 pegawai) · 2 Lowongan |
| **Dapur Kue Sehat Ibu Ratna** | UMKM | `dapurkuesehat.ratna@gmail.com` | `password123` | Kuliner & Bakery · Kuota 1% (2/11 pegawai) · 2 Lowongan |

### 3. Akun Pelamar
| Nama | Email Login | Kata Sandi | Keterangan / Profil |
| :--- | :--- | :--- | :--- |
| **Budi Santoso** | `budi.tuli@prosera.my.id` | `password123` | Pelamar (Disabilitas Tuli / Rungu) — Frontend Developer |
| **Siti Rahmawati** | `siti.fisik@prosera.my.id` | `password123` | Pelamar (Disabilitas Fisik) — Data Entry (Kursi Roda / Ram) |
| **Andi Wijaya** | `andi.rungu@prosera.my.id` | `password123` | Pelamar (Disabilitas Rungu) — Live Chat QA (Komunikasi Tertulis) |

#### Pelamar tanpa disabilitas

Tiga akun ini tersedia setelah impor SQL di `storage/app/private/demo-pelamar-umum/import-demo-pelamar-umum.sql`. Kata sandi ada di dokumen akun demo lokal dalam folder yang sama.

| Nama | Email login | Skenario demo |
| :--- | :--- | :--- |
| **Nara Mahesa (Demo)** | `demo.pelamar.baru@prosera.my.id` | Email terverifikasi, profil masih kosong |
| **Dara Adinata (Demo)** | `demo.pelamar.siap@prosera.my.id` | Profil terisi dan CV tersedia untuk melamar |
| **Raka Pranata (Demo)** | `demo.pelamar.lamaran@prosera.my.id` | Dua lamaran dengan status ditinjau HR dan wawancara |

---

## 🧪 Pengujian & Pengecekan Kode

```bash
# Menjalankan seluruh test suite Laravel / PHPUnit
php artisan test

# Atau langsung via binary PHPUnit
./vendor/bin/phpunit tests/Feature/ tests/Unit/

# Pengecekan tipe TypeScript & format kode
npm run types:check
composer run lint:check
```
