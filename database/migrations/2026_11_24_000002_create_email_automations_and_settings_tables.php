<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Table for email automation triggers
        Schema::create('email_automations', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('name');
            $table->string('category'); // pelamar, perusahaan, keamanan, sistem
            $table->string('recipient_type'); // Pelamar, Perusahaan, Semua Pengguna, dll.
            $table->text('trigger_event');
            $table->string('subject');
            $table->boolean('is_active')->default(true);
            $table->json('variables')->nullable();
            $table->string('view_path');
            $table->timestamps();
        });

        // 2. Table for global email template branding (header & footer)
        Schema::create('email_template_settings', function (Blueprint $table) {
            $table->id();
            $table->string('header_logo_type')->default('text'); // text, image, both
            $table->string('header_logo_text')->default('Profabel');
            $table->string('header_logo_subtitle')->default('Platform Karier Ramah Disabilitas');
            $table->string('header_logo_url')->nullable();
            $table->string('header_bg_type')->default('gradient'); // gradient, solid
            $table->string('header_bg_color')->default('#102B4B');
            $table->string('header_bg_gradient_end')->default('#1769E0');
            $table->string('header_text_color')->default('#FFFFFF');
            $table->string('header_subtitle_color')->default('#93C5FD');
            $table->string('header_padding')->default('normal'); // compact, normal, spacious

            $table->text('footer_disclaimer')->nullable();
            $table->text('footer_help_text')->nullable();
            $table->string('footer_support_email')->nullable();
            $table->string('footer_support_phone')->nullable();
            $table->string('footer_address')->nullable();
            $table->string('footer_copyright')->default('© {{year}} Profabel. Seluruh hak cipta dilindungi.');
            $table->json('footer_social_links')->nullable();
            $table->string('footer_bg_color')->default('#FAFAFA');
            $table->string('footer_text_color')->default('#94A3B8');
            $table->timestamps();
        });

        // 3. Table for email sending logs
        Schema::create('email_logs', function (Blueprint $table) {
            $table->id();
            $table->string('automation_key')->nullable()->index();
            $table->string('recipient_email');
            $table->string('recipient_name')->nullable();
            $table->string('subject');
            $table->string('status')->default('sent'); // sent, failed
            $table->text('error_message')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
        });

        // Seed initial default header & footer branding
        DB::table('email_template_settings')->insert([
            'header_logo_type' => 'text',
            'header_logo_text' => 'Profabel',
            'header_logo_subtitle' => 'Platform Karier Ramah Disabilitas',
            'header_logo_url' => '/images/logos/logo_biru.svg',
            'header_bg_type' => 'gradient',
            'header_bg_color' => '#102B4B',
            'header_bg_gradient_end' => '#1769E0',
            'header_text_color' => '#FFFFFF',
            'header_subtitle_color' => '#93C5FD',
            'header_padding' => 'normal',
            'footer_disclaimer' => 'Email ini dikirim secara otomatis oleh sistem Profabel.',
            'footer_help_text' => 'Jika Anda tidak merasa melakukan tindakan ini atau butuh bantuan lebih lanjut, silakan hubungi tim dukungan kami.',
            'footer_support_email' => 'support@profabel.org',
            'footer_support_phone' => '+62 21 1234 5678',
            'footer_address' => 'Bandung, Jawa Barat, Indonesia',
            'footer_copyright' => '© {{year}} Profabel. Seluruh hak cipta dilindungi.',
            'footer_social_links' => json_encode([
                ['platform' => 'website', 'url' => 'https://profabel.org'],
                ['platform' => 'instagram', 'url' => 'https://instagram.com/profabel.id'],
                ['platform' => 'linkedin', 'url' => 'https://linkedin.com/company/profabel'],
            ]),
            'footer_bg_color' => '#FAFAFA',
            'footer_text_color' => '#94A3B8',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Seed all 11 email automations
        $automations = [
            [
                'key' => 'verify_email',
                'name' => 'Verifikasi Email Pendaftaran (OTP)',
                'category' => 'keamanan',
                'recipient_type' => 'Semua Pengguna',
                'trigger_event' => 'Terpicu otomatis saat pengguna mendaftar akun baru dan memerlukan konfirmasi 6-digit kode OTP.',
                'subject' => 'Kode Verifikasi Akun Profabel: {{code}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'code', 'label' => '6 Digit Kode OTP Verifikasi'],
                    ['key' => 'user_name', 'label' => 'Nama Lengkap Pengguna'],
                    ['key' => 'app_name', 'label' => 'Nama Platform (Profabel)'],
                ]),
                'view_path' => 'emails.verify-code',
            ],
            [
                'key' => 'two_factor',
                'name' => 'Kode Autentikasi Dua Faktor (2FA)',
                'category' => 'keamanan',
                'recipient_type' => 'Semua Pengguna',
                'trigger_event' => 'Terpicu otomatis saat login jika pengguna mengaktifkan verifikasi keamanan dua faktor (2FA) via email.',
                'subject' => 'Kode Autentikasi Dua Faktor (2FA) Profabel: {{code}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'code', 'label' => '6 Digit Kode OTP 2FA'],
                    ['key' => 'user_name', 'label' => 'Nama Lengkap Pengguna'],
                    ['key' => 'app_name', 'label' => 'Nama Platform (Profabel)'],
                ]),
                'view_path' => 'emails.two-factor-code',
            ],
            [
                'key' => 'company_verification',
                'name' => 'Pembaruan Status Verifikasi Perusahaan',
                'category' => 'perusahaan',
                'recipient_type' => 'Perusahaan',
                'trigger_event' => 'Terpicu saat admin menyetujui, menolak, atau menangguhkan verifikasi legalitas dan berkas PIC perusahaan.',
                'subject' => '[Profabel] Pemberitahuan Status Verifikasi Perusahaan: {{company_name}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan'],
                    ['key' => 'user_name', 'label' => 'Nama PIC Perusahaan'],
                    ['key' => 'status_label', 'label' => 'Status Verifikasi (Terverifikasi / Ditolak)'],
                    ['key' => 'action_url', 'label' => 'Tautan Tindakan Lanjutan'],
                ]),
                'view_path' => 'emails.company-verification',
            ],
            [
                'key' => 'application_submitted',
                'name' => 'Konfirmasi Pengiriman Lamaran Kerja',
                'category' => 'pelamar',
                'recipient_type' => 'Pelamar',
                'trigger_event' => 'Terpicu otomatis ke akun pelamar segera setelah berhasil melamar lowongan pekerjaan.',
                'subject' => '[Profabel] Konfirmasi: Lamaran Anda untuk {{job_title}} Telah Berhasil Terkirim',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Pelamar'],
                    ['key' => 'job_title', 'label' => 'Posisi / Judul Lowongan'],
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan Tujuan'],
                    ['key' => 'action_url', 'label' => 'Tautan Pantau Status Lamaran'],
                ]),
                'view_path' => 'emails.application-submitted',
            ],
            [
                'key' => 'new_application',
                'name' => 'Notifikasi Lamaran Masuk Baru',
                'category' => 'perusahaan',
                'recipient_type' => 'Perusahaan',
                'trigger_event' => 'Terpicu otomatis ke HR/perusahaan saat ada kandidat baru yang mengirim berkas lamaran.',
                'subject' => '[Profabel] Kandidat Baru: {{applicant_name}} Melamar Posisi {{job_title}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan'],
                    ['key' => 'applicant_name', 'label' => 'Nama Kandidat Pelamar'],
                    ['key' => 'job_title', 'label' => 'Posisi yang Dilamar'],
                    ['key' => 'action_url', 'label' => 'Tautan Tinjau Berkas Kandidat'],
                ]),
                'view_path' => 'emails.new-application',
            ],
            [
                'key' => 'application_status',
                'name' => 'Pembaruan Status Tahap Seleksi Lamaran',
                'category' => 'pelamar',
                'recipient_type' => 'Pelamar',
                'trigger_event' => 'Terpicu otomatis ke pelamar ketika status lamarannya diperbarui oleh HR (Ditinjau, Wawancara, Diterima, dll).',
                'subject' => 'Pembaruan Status Lamaran: {{job_title}} di {{company_name}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Pelamar'],
                    ['key' => 'job_title', 'label' => 'Posisi / Judul Lowongan'],
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan'],
                    ['key' => 'status_text', 'label' => 'Status Tahap Seleksi Terbaru'],
                    ['key' => 'action_url', 'label' => 'Tautan Halaman Lamaran Saya'],
                ]),
                'view_path' => 'emails.application-status',
            ],
            [
                'key' => 'interview_invitation',
                'name' => 'Undangan Wawancara Kerja',
                'category' => 'pelamar',
                'recipient_type' => 'Pelamar',
                'trigger_event' => 'Terpicu saat perusahaan mengundang kandidat untuk sesi wawancara kerja daring atau tatap muka.',
                'subject' => 'Undangan Wawancara Kerja: {{job_title}} di {{company_name}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Pelamar'],
                    ['key' => 'job_title', 'label' => 'Posisi Pekerjaan'],
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan'],
                    ['key' => 'interview_date', 'label' => 'Jadwal / Waktu Wawancara'],
                    ['key' => 'interview_location', 'label' => 'Lokasi / Tautan Google Meet / Zoom'],
                    ['key' => 'action_url', 'label' => 'Tautan Konfirmasi Kehadiran'],
                ]),
                'view_path' => 'emails.interview-invitation',
            ],
            [
                'key' => 'new_message',
                'name' => 'Notifikasi Pesan Obrolan Baru',
                'category' => 'sistem',
                'recipient_type' => 'Semua Pengguna',
                'trigger_event' => 'Terpicu saat pengguna menerima pesan obrolan atau balasan baru pada percakapan aktif.',
                'subject' => '[Profabel] Pesan Baru dari {{sender_name}} terkait {{context_title}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Penerima Pesan'],
                    ['key' => 'sender_name', 'label' => 'Nama Pengirim Pesan'],
                    ['key' => 'context_title', 'label' => 'Topik / Posisi Terkait'],
                    ['key' => 'action_url', 'label' => 'Tautan Balas Pesan'],
                ]),
                'view_path' => 'emails.new-message',
            ],
            [
                'key' => 'security_alert',
                'name' => 'Peringatan Keamanan Akun',
                'category' => 'keamanan',
                'recipient_type' => 'Semua Pengguna',
                'trigger_event' => 'Terpicu otomatis saat ada aktivitas keamanan krusial seperti perubahan kata sandi atau aktivasi 2FA.',
                'subject' => '[Profabel] Peringatan Keamanan: Aktivitas Akun Baru Terdeteksi',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Pemilik Akun'],
                    ['key' => 'event_type', 'label' => 'Jenis Aktivitas Keamanan'],
                    ['key' => 'ip_address', 'label' => 'Alamat IP Pengakses'],
                    ['key' => 'device_info', 'label' => 'Informasi Perangkat / Browser'],
                    ['key' => 'action_url', 'label' => 'Tautan Amankan Akun'],
                ]),
                'view_path' => 'emails.security-alert',
            ],
            [
                'key' => 'new_vacancy_alert',
                'name' => 'Rekomendasi Lowongan Baru yang Cocok',
                'category' => 'pelamar',
                'recipient_type' => 'Pelamar',
                'trigger_event' => 'Terpicu saat ada lowongan pekerjaan baru yang relevan dengan profil disabilitas & keahlian pelamar.',
                'subject' => '[Profabel] Lowongan Baru yang Cocok untuk Anda: {{job_title}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Pelamar'],
                    ['key' => 'job_title', 'label' => 'Nama Lowongan Pekerjaan'],
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan'],
                    ['key' => 'location', 'label' => 'Lokasi Penempatan Kerja'],
                    ['key' => 'action_url', 'label' => 'Tautan Lihat Lowongan'],
                ]),
                'view_path' => 'emails.new-vacancy-alert',
            ],
            [
                'key' => 'vacancy_deadline_reminder',
                'name' => 'Pengingat Batas Waktu Lamaran',
                'category' => 'pelamar',
                'recipient_type' => 'Pelamar',
                'trigger_event' => 'Terpicu otomatis beberapa hari sebelum lowongan yang disimpan pelamar di favorit ditutup.',
                'subject' => '[Profabel] Segera Ditutup: Lowongan {{job_title}} di {{company_name}}',
                'is_active' => true,
                'variables' => json_encode([
                    ['key' => 'user_name', 'label' => 'Nama Pelamar'],
                    ['key' => 'job_title', 'label' => 'Nama Lowongan'],
                    ['key' => 'company_name', 'label' => 'Nama Perusahaan'],
                    ['key' => 'deadline_date', 'label' => 'Tanggal Batas Akhir'],
                    ['key' => 'action_url', 'label' => 'Tautan Lamar Sekarang'],
                ]),
                'view_path' => 'emails.vacancy-deadline-reminder',
            ],
        ];

        foreach ($automations as $item) {
            $item['created_at'] = now();
            $item['updated_at'] = now();
            DB::table('email_automations')->insert($item);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_logs');
        Schema::dropIfExists('email_template_settings');
        Schema::dropIfExists('email_automations');
    }
};
