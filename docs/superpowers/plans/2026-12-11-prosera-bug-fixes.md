# Rencana Implementasi Perbaikan Bug Prosera

> Gunakan `superpowers:executing-plans` untuk mengerjakan checklist secara berurutan. Jalankan pemeriksaan setiap tugas sebelum berpindah ke tugas berikutnya.

## Tujuan dan cakupan

Perbaiki enam temuan review ulang dan empat temuan review awal pada `main` di `694cf5c`. Kerjakan paket A untuk demo, paket B sebelum menerima CV dan lamaran sungguhan, lalu paket C untuk interaksi pengguna. Tugas dalam tiap paket punya hasil dan pemeriksaan sendiri. Paket B mendahului rilis yang memakai data sungguhan, terlepas dari jadwal demo.

Gunakan controller Laravel, model Eloquent, serta halaman Inertia + React/TypeScript yang melayani alur saat ini. Rujukan perilakunya adalah [alur rekrutmen](2026-10-14-aksara-phase2-recruitment-flow.md), [panel admin](2026-10-17-aksara-phase4-admin-panel.md), dan [aturan berkas pengguna](../../../GEMINI.md). Baseline lokal adalah **213 dari 239 tes PHPUnit lulus**. Enam kegagalan memakai `JSON_UNQUOTE`, tiga memakai `MONTH()`, dan 17 sisanya perlu ditelusuri setelah perbaikan terkait.

## Batasan dan asumsi

- Dukung PHP 8.3, Laravel 13, SQLite dan MySQL, serta toolchain frontend dari `package.json`. Gunakan dependensi yang sudah terpasang.
- Tafsirkan jadwal lama tanpa offset sebagai `Asia/Jakarta`. Browser mengirim waktu absolut untuk jadwal baru. Tanggal tenggat berlaku sampai akhir hari kalender `Asia/Jakarta`.
- Perlakukan kuota sebagai batas jumlah kandidat yang dapat diterima. Lamaran yang sudah diterima sebelum perbaikan tetap tercatat.
- Perlakukan lampiran lamaran sebagai salinan CV saat melamar. Perusahaan mengakses salinan itu berdasarkan kepemilikan lowongan. Pemilik akun mengakses CV profilnya sendiri. Tampilkan nama berkas ramah pengguna sesuai `GEMINI.md`.
- Untuk data yang sudah ada, sediakan pemeriksaan sebelum migrasi, cara menjalankan ulang, dan verifikasi hasil. Jalankan uji integrasi dengan data contoh di database terpisah.

## Fokus review

| Kasus yang perlu dijaga | Pemeriksaan |
| --- | --- |
| Lowongan memiliki waktu pembuatan sama atau flag unggulan kosong | A1 menguji urutan yang stabil di SQLite dan MySQL |
| Jadwal dibuat pada hari tenggat dan verifikasi perusahaan berubah sebelum tayang | A3 membekukan jam dan menguji status sebelum serta sesudah jatuh tempo |
| CV lama direferensikan beberapa baris atau pemindahan terputus | B1 menguji salinan tervalidasi, eksekusi ulang, dan akses di tiap peran |
| Dua perekrut menerima kandidat untuk slot terakhir | B2 menguji dua sesi database dan pengiriman notifikasi |
| Respons halaman lama selesai setelah filter baru dan permintaan baru dimulai | C1 mengendalikan urutan respons dan memeriksa isi, URL, serta indikator loading |

## Paket A — Demo dan publikasi

### A1 — Kueri lowongan dan dasbor lintas database

**Berkas** `app/Http/Controllers/JobListingController.php`, `app/Http/Controllers/Admin/DashboardController.php`, `app/Http/Controllers/Company/DashboardController.php`. Gunakan `tests/Feature/Jobs/JobListingTest.php`, `tests/Feature/Seeker/FavoriteVacancyTest.php`, `tests/Feature/Admin/AdminDashboardTest.php`, `tests/Feature/Dashboard/RoleDashboardTest.php`, dan `tests/Feature/Middleware/RoleTest.php`.

- [ ] Tambahkan `test_featured_jobs_sort_first_with_stable_pagination` ke `JobListingTest`. Buat lowongan unggulan, reguler dengan flag `false`, reguler tanpa flag, dan dua lowongan bertimestamp sama. Pastikan respons HTML dan `load_more=1` mengembalikan unggulan dulu, lalu `created_at` dan `id` menurun. Tambahkan satu asersi bahwa hitungan Januari masuk ke bucket `1` pada tes dasbor.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'JobListingTest|FavoriteVacancyTest|AdminDashboardTest|RoleDashboardTest|RoleTest'`. Catat kegagalan `JSON_UNQUOTE` dan `MONTH()`.
- [ ] Di `JobListingController::index`, pilih ekspresi boolean JSON sesuai driver sebelum `paginate(12)`. Di SQLite, `json_type(...)= 'true'` atau `json_extract(...)= 'true'` mengakomodasi boolean dan nilai lama berupa string `true`. Pertahankan ekspresi yang ada untuk MySQL. Di kedua dasbor, gunakan `CAST(strftime('%m', kolom) AS INTEGER)` untuk SQLite dan `MONTH(kolom)` untuk MySQL. Pakai ekspresi bulan yang sama untuk setiap agregat pada controller terkait.
- [ ] Jalankan ulang filter tes di atas. Uji ekspresi dan rute yang sama di database MySQL pengujian dengan memeriksa nama database serta driver efektif sebelum menjalankan migrasi atau `RefreshDatabase`. Harapkan respons 200, urutan sama, dan hitungan bulanan tepat.

### A2 — Angka laporan perusahaan dihitung dari data

**Berkas** `app/Http/Controllers/Admin/ReportController.php`, `resources/js/pages/admin/reports/components/TabPerusahaan.tsx` untuk konsumsi payload, dan `tests/Feature/Admin/AdminReportTest.php`.

- [ ] Tambahkan `test_company_report_uses_employee_counts_and_previous_period`. Untuk perusahaan berisi `8`, `40`, `120`, `220`, dan satu tanpa jumlah karyawan, asert jumlah tiap kategori adalah `1`, termasuk kategori **Data belum tersedia**. Untuk bulan dengan 2 perusahaan baru dan bulan sebelumnya dengan 1, harapkan pertumbuhan `100%`. Untuk kenaikan dari 0, harapkan nilai `null`. Uji juga laporan kosong.
- [ ] Jalankan `php vendor/bin/phpunit --filter test_company_report_uses_employee_counts_and_previous_period`. Pastikan tes menangkap distribusi buatan dan pertumbuhan tetap `28%`.
- [ ] Di `ReportController::companyReport`, hitung kategori `1–10`, `11–50`, `51–200`, `>200`, dan data kosong dari `total_employees` memakai query periode yang sudah difilter. Hitung persentase dari total periode. Gunakan `calcGrowth()` untuk total, terverifikasi, aktif, dan perusahaan baru saat basis pembanding positif. Saat basis nol, kembalikan `null` untuk kenaikan dari nol dan `0` jika keduanya nol. `TabPerusahaan` meneruskan `undefined` ke `BiMetricCard` untuk persentase `null`. Pertahankan bentuk `company_sizes` yang dikonsumsi chart.
- [ ] Jalankan ulang tes baru. Cek tab Perusahaan dengan periode terpilih dan dataset kosong serta pastikan angka di UI sama dengan payload. Telaah kegagalan kontrak laporan lain pada pemeriksaan akhir.

### A3 — Jam publikasi, tenggat, dan verifikasi perusahaan

**Berkas** `app/Models/Vacancy.php`, `app/Http/Controllers/Company/VacancyController.php`, `app/Http/Controllers/JobListingController.php`, `app/Http/Controllers/Admin/VacancyModerationController.php`, `app/Console/Commands/SendVacancyDeadlineReminders.php`, `resources/js/pages/company/vacancies/create.tsx`, `resources/js/pages/company/vacancies/edit.tsx`, dan `tests/Feature/Company/VacancyCrudTest.php`.

- [ ] Tambahkan `test_scheduled_vacancy_uses_local_time_and_the_full_deadline_day` dan `test_scheduled_publication_requires_verified_company`. Bekukan waktu di `2026-12-12T02:01:00Z` untuk jadwal `09.00 WIB` dengan tenggat `2026-12-12`. Harapkan `active` untuk perusahaan terverifikasi, `draft` untuk perusahaan belum terverifikasi atau yang verifikasinya dicabut sebelum tayang, dan `closed` mulai `2026-12-12T17:00:00Z`. Uji nilai legacy `2026-12-12T09:00`, input jadwal buruk yang harus memberi error validasi, dan draf biasa yang tetap draf setelah waktu yang dipilih lewat.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'test_scheduled_vacancy|test_scheduled_publication'`. Catat pelanggaran tenggat dan verifikasi yang berhasil ditangkap.
- [ ] Form create/edit mengirim ISO 8601 dengan offset atau `Z` untuk tindakan **Jadwalkan Publikasi**. Konversi waktu tersimpan ke jam lokal saat mengisi kembali `datetime-local`. Saat simpan draf biasa atau perusahaan belum terverifikasi, simpan sebagai draf yang tidak meminta aktivasi terjadwal. Pada input jadwal yang diminta, validasi tanggal sebelum penyimpanan dan normalkan ke UTC.
- [ ] Gunakan `Vacancy::syncPublicationStatuses(): void` untuk semua aktivasi. `CompanyProfile::isVerified()` harus lulus saat aktivasi, termasuk untuk jadwal lama. Hapus aktivasi duplikat di daftar/detail lowongan. Gunakan satu tanggal bisnis untuk `scopeActive`, `isDeadlineExpired`, sinkronisasi, validasi tanggal perusahaan/admin, dan jendela pengingat. Pertahankan tafsir nilai lama tanpa offset sampai data itu diperbarui. Tinjau daftar jadwal lama sebelum rilis dan verifikasi waktu yang memang diniatkan operator.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'VacancyCrudTest|JobDetailTest|AdminVacancyModerationTest|JobApplicationTest'`. Di UI, buat dan buka ulang jadwal `09.00 WIB` dan periksa jam yang tampil serta status saat sinkronisasi.

## Paket B — Dokumen dan keputusan rekrutmen

### B1 — Akses CV privat dan pemindahan berkas lama

**Berkas** `routes/web.php`, controller `Seeker/ProfileCvController.php`, `Seeker/ProfileController.php`, `Seeker/ApplicationController.php`, `Seeker/AiCareerAssistantController.php`, `JobListingController.php`, `Company/ApplicationReviewController.php`, dan `Company/CandidateController.php` di `app/Http/Controllers/`. Tambahkan `app/Console/Commands/MoveCvsToPrivateStorage.php` dan `tests/Feature/Profile/CvAccessTest.php`. Perbarui `database/seeders/DemoDataSeeder.php`, lokasi fixture `sample-cv.pdf`, keterangan media `README.md`, dan tes profil, lamaran, detail lowongan, serta AI yang memakai disk lama.

- [ ] Di `CvAccessTest`, uji akses CV profil oleh pemilik dan CV lamaran oleh pelamar serta perusahaan pemilik lowongan. Uji tanggapan penolakan untuk pengguna tanpa izin, dan 404 untuk file yang hilang. Uji bahwa props Inertia dan nama file yang terlihat mengikuti `GEMINI.md`, bahwa lampiran lama tetap sama setelah CV profil diganti, dan bahwa kegagalan menyimpan CV baru menyisakan CV lama yang berfungsi.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'CvAccessTest|ProfileCvUploadTest|JobApplicationTest|JobDetailTest|AiCareerAssistantTest'`. Pastikan kasus baru gagal pada akses dan penyimpanan yang sedang diperbaiki.
- [ ] Tambahkan `app.profile.cv.show` pada `GET /app/profile/cv` dan `applications.cv.show` pada `GET /applications/{application}/cv`. Buat `ProfileCvController::show(Request $request): StreamedResponse` dan `ApplicationController::showCv(Request $request, Application $application): StreamedResponse`. Ambil path dari record sesuai izin. Gunakan disk `local`, nama tampilan yang aman, dan `Cache-Control: private, no-store`. Kembalikan URL rute lewat props yang sudah dipakai UI. Jalur perusahaan selalu memakai snapshot lamaran. Ubah unggah, salin, hapus, dan pembacaan untuk AI ke disk yang sama. Pisahkan fixture demo dari direktori publik. [Panduan otorisasi berkas OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#enforce-authorization-checks-on-static-resources)
- [ ] Buat `cvs:move-private {--remove-public}` untuk membaca daftar path unik dari `job_seeker_profiles` dan `applications`. Jalankan tahap salin dengan path relatif yang sama, validasi isi salinan, dan laporkan file hilang atau berbeda. Uji dua record dengan path yang sama, eksekusi ulang, dan kegagalan salin. Tahap penghapusan berjalan setelah semua salinan yang tersedia tervalidasi. Sertakan inventaris direktori CV publik supaya salinan yatim juga tertangani secara terverifikasi. [Panduan penyimpanan unggahan OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html#file-storage-location)
- [ ] Latih pemindahan di staging. Saat peluncuran, cadangkan berkas secara privat, hentikan penulisan CV selama cutover, salin dan validasi, aktifkan pembaca privat, lalu tutup akses publik lama dan bersihkan cache aset yang relevan sebelum membuka fitur kembali. Jika validasi gagal, pertahankan pembatasan akses dan pulihkan berkas dari cadangan privat. Jalankan ulang tes dan periksa akses pemilik, HR terkait, AI, serta URL lama dengan fixture sintetis.

### B2 — Penerimaan kandidat mematuhi kuota

**Berkas** `app/Models/Application.php`, `app/Http/Controllers/Company/ApplicationReviewController.php`, `app/Http/Controllers/Company/CandidateController.php`, `tests/Feature/Company/CandidateReviewTest.php`, dan `tests/Feature/Company/VacancyCrudTest.php`.

- [ ] Tambahkan `test_two_company_status_routes_cannot_exceed_one_hire`. Terima satu dari dua kandidat untuk kuota `1` lewat jalur lamaran, lalu tolak penerimaan kedua lewat jalur kandidat. Asert jumlah `hired` tetap `1`, status kedua belum berubah, lowongan tertutup, dan hanya penerimaan yang tersimpan yang memicu notifikasi. Uji pengulangan tindakan terhadap kandidat yang sama secara idempoten serta lamaran pada lowongan tanpa batas kuota.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'CandidateReviewTest|VacancyCrudTest'` dan pastikan kasus dua penerimaan gagal pada kode saat ini.
- [ ] Tambahkan `Application::updateRecruitmentStatus(string $status, array $attributes = []): array` dengan hasil `array{auto_closed: bool, changed: bool}`. Di dalam `DB::transaction(..., attempts: 3)`, ambil kunci sebelum membaca ulang lamaran atau menghitung kuota. Gunakan `lockForUpdate()` pada lowongan di MySQL dan `UPDATE vacancies SET id = id WHERE id = ?` melalui query builder untuk memperoleh kunci tulis di SQLite. Cek kuota sebelum mengubah ke `hired`, lalu simpan keputusan dan auto-close sebelum commit. Kembalikan error validasi `status` bila slot habis. Kedua controller mengirim notifikasi setelah commit untuk perubahan status, catatan, atau tahap. Pengulangan keputusan yang identik menjaga jumlah penerimaan dan notifikasi tetap satu.
- [ ] Jalankan ulang tes. Pada MySQL uji dan SQLite berbasis file, jalankan dua sesi bersamaan terhadap slot terakhir dan verifikasi satu keputusan berhasil. Catat lowongan lama yang sudah melebihi kuota untuk peninjauan HR.

### B3 — Tahap lamaran tersimpan terpisah dari catatan

**Berkas** `database/migrations/2026_12_11_000001_add_stage_key_to_applications_table.php`, `app/Models/Application.php`, `app/Http/Controllers/Company/ApplicationReviewController.php`, `app/Http/Controllers/Company/CandidateController.php`, `app/Http/Controllers/Seeker/ApplicationController.php`, `database/factories/ApplicationFactory.php`, `database/seeders/DemoDataSeeder.php`, `resources/js/pages/company/applications/index.tsx`, dan `tests/Feature/Company/CandidateReviewTest.php`. Jalankan setelah B2 karena keduanya mengubah penulisan status.

- [ ] Tambahkan `test_screening_stage_stays_screening_when_notes_mention_tes`. Kirim `status=reviewed`, `stage_key=screening`, dan catatan `Berkas lengkap. Tes belum dijadwalkan.`. Asert filter administrasi memuat kandidat, filter asesmen mengeluarkannya, dan payload mengembalikan `stage_key=screening`. Uji `assessment`, `offering`, dan pengubahan tahap lewat jalur kandidat yang hanya mengirim `status`.
- [ ] Jalankan `php vendor/bin/phpunit --filter test_screening_stage_stays_screening_when_notes_mention_tes` dan pastikan tes menangkap klasifikasi berdasarkan catatan.
- [ ] Tambahkan kolom `stage_key` nullable dan isi data lama secara bertahap dengan inferensi lama satu kali. Lamaran baru dimulai dengan `stage_key=submitted`. Buat factory dan seeder mengisi tahap yang sesuai status awal. Validasi pasangan `reviewed` dengan `screening` atau `assessment`, serta `interview` dengan `interview` atau `offering`. Tahap lain mengikuti status. Bila klien hanya mengirim status dan nilainya berubah, gunakan tahap default untuk status tersebut. Bila status sama dan tahap absen, pertahankan tahap tersimpan. Tombol alur mengirim `stage_key` eksplisit. Filter dan timeline memakai tahap tersimpan.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'CandidateReviewTest|ApplicationTrackingTest|ApplicationNotificationTest'`. Verifikasi migrasi pada salinan data lama dan pastikan edit catatan tidak menggeser tahap.

### B4 — Konfirmasi email sesuai kanal yang digunakan

**Berkas** `app/Http/Controllers/Company/ApplicationReviewController.php`, `app/Notifications/ApplicationStatusChanged.php`, `app/Notifications/InterviewInvitationNotification.php`, dan `tests/Feature/Company/CandidateReviewTest.php`. Gunakan alur setelah keputusan tersimpan dari B2.

- [ ] Tambahkan `test_application_confirmation_matches_email_channel`. Untuk otomatisasi aktif, cek kanal `database` dan `mail`. Untuk otomatisasi mati, pilihan **tanpa email**, atau transport gagal, cek status lamaran tetap tersimpan, serta pesan konfirmasi yang sesuai. Uji cabang status biasa dan wawancara dengan fake transport.
- [ ] Jalankan `php vendor/bin/phpunit --filter test_application_confirmation_matches_email_channel` dan catat kasus UI mengklaim email dikirim ketika kanal `mail` absen.
- [ ] Pilih notifikasi sesuai status dan gunakan daftar kanal dari `via($applicantUser)` untuk pengiriman. Bedakan kalimat **Tahap lamaran diperbarui**, **Notifikasi email diproses**, dan **Pengiriman email gagal**. Gabungkan hasil email dengan pesan penutupan karena kuota jika keduanya berlaku.
- [ ] Jalankan `php vendor/bin/phpunit --filter 'CandidateReviewTest|ApplicationNotificationTest'` dan periksa bahwa setiap cabang memberi pesan yang cocok dengan kanal.

## Paket C — Pencarian dan navigasi

### C1 — Abaikan respons paginasi yang sudah kedaluwarsa

**Berkas** `resources/js/pages/jobs/index.tsx`. Jalankan setelah A1 agar permintaan halaman lanjutan bisa diverifikasi di SQLite.

- [ ] Ulangi reproduksi dengan 13 atau lebih lowongan untuk filter A. Tahan respons halaman 2 lewat simulasi `fetch` atau throttling browser, terapkan filter B, lalu biarkan respons A selesai setelah respons B. Catat daftar dan URL halaman berikutnya.
- [ ] Di `loadMoreJobs`, simpan `AbortController` untuk permintaan aktif. Batalkan saat navigasi filter dimulai, props lowongan berganti, atau halaman ditutup. Gunakan identitas permintaan untuk menjaga `setJobItems`, `setNextPageUrl`, dan perubahan indikator loading setelah `await` maupun di `finally`. Tombol dan observer menggunakan guard permintaan yang sama.
- [ ] Ulangi reproduksi dengan permintaan B yang juga masih berjalan. Asert daftar hanya memuat B, URL berikutnya tetap memakai B, dan penyelesaian A tidak mematikan loading B. Cek pemuatan normal dan deduplikasi hasil dengan filter tetap.

### C2 — Scrollbar sidebar tetap dapat digunakan

**Berkas** `resources/js/components/admin/admin-sidebar.tsx`, `resources/js/components/company/company-sidebar.tsx`, dan aturan `.custom-scrollbar` yang sudah tersedia di `resources/css/app.css`.

- [ ] Cek kedua sidebar dengan tinggi viewport 600 px pada browser tanpa dukungan `animation-timeline`. Catat scrollbar dan petunjuk gulir yang hilang ketika item bawah meluap.
- [ ] Pada dua elemen `<nav>`, gunakan `.custom-scrollbar` dan pertahankan `overflow-y-auto` serta indikator fokus. Cek kontras scrollbar terhadap latar sidebar.
- [ ] Uji pada desktop, mode ringkas, dan panel mobile. Tab sampai item terakhir, gulir dengan tetikus, dan coba sentuh pada panel mobile. Cek juga satu browser dengan dukungan scroll animation untuk memastikan navigasi konsisten.

## Verifikasi lintas paket

- [ ] Jalankan `php vendor/bin/phpunit --do-not-cache-result` dan bandingkan hasil dengan baseline 26 gagal. Untuk setiap kegagalan tersisa, catat test, penyebab, dan apakah ini regresi atau ekspektasi lama. Contoh kontrak untuk dikonfirmasi adalah registrasi sebelum verifikasi email dan payload laporan perusahaan `count` versus `value`. Sesuaikan ekspektasi tes hanya bila kontrak produk sudah terkonfirmasi.
- [ ] Jalankan `npm run types:check`, `npm run check`, dan `npm run build`. Perbaiki masalah yang diperkenalkan oleh tugas ini. Catat kegagalan awal format dan TypeScript yang masih terpisah dari perbaikan tersebut.
- [ ] Ulangi smoke test dengan akun pelamar, perusahaan, dan admin. Gunakan SQLite untuk demo dan MySQL pengujian untuk jalur database serta kontensi. Gunakan CV contoh dan fake transport email. Simpan hasil pemeriksaan per paket dan pisahkan perubahan setiap tugas dalam commit saat pelaksanaan.
