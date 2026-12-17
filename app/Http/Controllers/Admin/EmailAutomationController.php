<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailAutomation;
use App\Models\EmailLog;
use App\Models\EmailTemplateSetting;
use App\Models\User;
use App\Services\Audit\ActivityLogger;
use App\Services\PublicMedia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\View;
use Inertia\Inertia;
use Inertia\Response;
use League\Flysystem\FilesystemException;
use League\Flysystem\UnableToWriteFile;
use RuntimeException;
use Throwable;

class EmailAutomationController extends Controller
{
    /**
     * Display email automations, layout settings, and sending logs.
     */
    public function index(Request $request): Response
    {
        $automations = EmailAutomation::orderBy('category')->orderBy('id')->get();
        $settings = EmailTemplateSetting::current();
        $recentLogs = EmailLog::latest('sent_at')->limit(30)->get();

        $stats = [
            'total_automations' => $automations->count(),
            'active_automations' => $automations->where('is_active', true)->count(),
            'inactive_automations' => $automations->where('is_active', false)->count(),
            'total_logs' => EmailLog::count(),
            'total_sent' => EmailLog::where('status', 'sent')->count(),
            'total_failed' => EmailLog::where('status', 'failed')->count(),
        ];

        return Inertia::render('admin/email-automations/index', [
            'automations' => $automations,
            'settings' => [
                ...$settings->toArray(),
                'header_logo_url' => PublicMedia::renderedUrl($settings->header_logo_url),
            ],
            'recentLogs' => $recentLogs,
            'stats' => $stats,
        ]);
    }

    /**
     * Toggle the active status of an email automation.
     */
    public function toggle(EmailAutomation $automation): RedirectResponse
    {
        $automation->is_active = ! $automation->is_active;
        $automation->save();

        ActivityLogger::log(
            'toggle',
            'email_automations',
            "Mengubah status pemicu email '{$automation->name}' menjadi " . ($automation->is_active ? 'Aktif' : 'Nonaktif'),
            $automation,
            extra: ['key' => $automation->key, 'is_active' => $automation->is_active]
        );

        $statusText = $automation->is_active ? 'diaktifkan' : 'dinonaktifkan';
        return back()->with('status', "Otomatisasi email '{$automation->name}' berhasil {$statusText}.");
    }

    /**
     * Update an email automation's subject and trigger description.
     */
    public function update(Request $request, EmailAutomation $automation): RedirectResponse
    {
        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'trigger_event' => ['required', 'string', 'max:1000'],
        ]);

        $automation->update($validated);

        ActivityLogger::log(
            'update',
            'email_automations',
            "Memperbarui subjek/konfigurasi pemicu email '{$automation->name}'",
            $automation,
            extra: ['key' => $automation->key]
        );

        return back()->with('status', "Pengaturan otomatisasi email '{$automation->name}' berhasil diperbarui.");
    }

    /**
     * Update global email branding (header and footer settings).
     */
    public function updateHeaderFooter(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'header_logo_type' => ['required', 'in:text,image,both'],
            'header_logo_text' => ['required', 'string', 'max:100'],
            'header_logo_subtitle' => ['nullable', 'string', 'max:255'],
            'header_logo_file' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
            'remove_header_logo' => ['nullable', 'boolean'],
            'header_bg_type' => ['required', 'in:gradient,solid'],
            'header_bg_color' => ['required', 'string', 'max:30'],
            'header_bg_gradient_end' => ['required', 'string', 'max:30'],
            'header_text_color' => ['required', 'string', 'max:30'],
            'header_subtitle_color' => ['required', 'string', 'max:30'],
            'header_padding' => ['required', 'in:compact,normal,spacious'],
            'footer_disclaimer' => ['nullable', 'string', 'max:500'],
            'footer_help_text' => ['nullable', 'string', 'max:500'],
            'footer_support_email' => ['nullable', 'email', 'max:255'],
            'footer_support_phone' => ['nullable', 'string', 'max:50'],
            'footer_address' => ['nullable', 'string', 'max:255'],
            'footer_copyright' => ['required', 'string', 'max:255'],
            'footer_social_links' => ['nullable', 'array'],
            'footer_social_links.*.platform' => ['required', 'string'],
            'footer_social_links.*.url' => ['required', 'string'],
            'footer_bg_color' => ['required', 'string', 'max:30'],
            'footer_text_color' => ['required', 'string', 'max:30'],
        ]);

        $data = collect($validated)->except(['header_logo_file', 'remove_header_logo'])->all();
        $storedPath = null;

        if ($request->hasFile('header_logo_file')) {
            try {
                $storedPath = $request->file('header_logo_file')->store('email-branding', 'public');
                if ($storedPath === false) {
                    throw UnableToWriteFile::atLocation('email-branding');
                }
            } catch (FilesystemException $exception) {
                report($exception);

                return back()->withErrors(['header_logo_file' => 'Gambar logo gagal disimpan. Coba lagi.']);
            }

            $data['header_logo_url'] = '/storage/'.ltrim($storedPath, '/');
        } elseif ($request->boolean('remove_header_logo')) {
            $data['header_logo_url'] = null;
        }

        try {
            [$settings, $oldLogoUrl] = DB::transaction(function () use ($data) {
                $settings = EmailTemplateSetting::query()->oldest('id')->lockForUpdate()
                    ->firstOrCreate([], EmailTemplateSetting::defaultValues());
                $oldLogoUrl = (string) $settings->header_logo_url;

                if (! $settings->update($data)) {
                    throw new RuntimeException('Email branding update was not saved.');
                }

                return [$settings, $oldLogoUrl];
            });
        } catch (Throwable $exception) {
            report($exception);
            if ($storedPath !== null) {
                $this->deleteUploadedLogo($storedPath);
            }

            return back()->withErrors(['branding' => 'Pengaturan desain email gagal disimpan. Coba lagi.']);
        }

        if ($oldLogoUrl !== $settings->header_logo_url && str_starts_with($oldLogoUrl, '/storage/email-branding/')) {
            $this->deleteUploadedLogo(PublicMedia::storagePath($oldLogoUrl));
        }

        ActivityLogger::log(
            'update_branding',
            'email_automations',
            'Memperbarui desain branding global header dan footer template email',
            $settings
        );

        return back()->with('success', 'Pengaturan desain header dan footer email berhasil disimpan.');
    }

    private function deleteUploadedLogo(string $path): void
    {
        try {
            Storage::disk('public')->delete($path);
        } catch (FilesystemException $exception) {
            report($exception);
        }
    }

    /**
     * Reset branding header & footer to factory defaults.
     */
    public function resetHeaderFooter(): RedirectResponse
    {
        EmailTemplateSetting::resetToDefaults();

        ActivityLogger::log(
            'reset_branding',
            'email_automations',
            'Mengembalikan desain branding header & footer email ke setelan bawaan'
        );

        return back()->with('status', 'Desain header dan footer email berhasil dikembalikan ke setelan default.');
    }

    /**
     * Generate rendered HTML preview for a specific automation template.
     */
    public function preview(Request $request, EmailAutomation $automation): JsonResponse
    {
        try {
            $sampleData = $this->buildSampleData($automation);
            $viewData = $sampleData['view_data'];
            $renderedSubject = $automation->renderSubject($sampleData['variables']);

            $html = View::make($automation->view_path, $viewData)->render();

            return response()->json([
                'success' => true,
                'automation' => $automation,
                'rendered_subject' => $renderedSubject,
                'html' => $html,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal merender pratinjau template: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Send a test email to a specified address.
     */
    public function sendTest(Request $request, EmailAutomation $automation): RedirectResponse
    {
        $validated = $request->validate([
            'test_email' => ['required', 'email'],
        ]);

        $recipientEmail = $validated['test_email'];

        try {
            $sampleData = $this->buildSampleData($automation);
            $viewData = $sampleData['view_data'];
            $renderedSubject = '[TEST] ' . $automation->renderSubject($sampleData['variables']);

            Mail::send($automation->view_path, $viewData, function ($message) use ($recipientEmail, $renderedSubject) {
                $message->to($recipientEmail)
                    ->subject($renderedSubject);
            });

            EmailLog::log(
                $recipientEmail,
                $renderedSubject,
                $automation->key,
                'Tester Admin',
                'sent',
                null
            );

            ActivityLogger::log(
                'send_test',
                'email_automations',
                "Mengirim email uji coba template '{$automation->name}' ke {$recipientEmail}",
                $automation,
                extra: ['recipient' => $recipientEmail]
            );

            return back()->with('status', "Email uji coba '{$automation->name}' berhasil dikirimkan ke {$recipientEmail}.");
        } catch (Throwable $e) {
            EmailLog::log(
                $recipientEmail,
                '[TEST] ' . $automation->subject,
                $automation->key,
                'Tester Admin',
                'failed',
                $e->getMessage()
            );

            return back()->with('error', "Gagal mengirim email uji coba: {$e->getMessage()}. Silakan periksa konfigurasi MAIL_HOST/SMTP di file .env.");
        }
    }

    /**
     * Build realistic sample data for rendering email previews & tests.
     */
    protected function buildSampleData(EmailAutomation $automation): array
    {
        $user = new User([
            'id' => 1,
            'name' => 'Budi Santoso',
            'email' => 'budi.santoso@example.com',
        ]);

        $company = (object) [
            'id' => 1,
            'company_name' => 'PT Inklusif Teknologi Nusantara',
            'industry' => 'Teknologi Informasi & Rekrutmen',
        ];

        $app = (object) [
            'id' => 101,
            'vacancy' => (object) [
                'title' => 'Frontend Engineer (Ramah Disabilitas)',
                'companyProfile' => $company,
            ],
        ];

        $variables = [
            'user_name' => $user->name,
            'code' => '748291',
            'company_name' => $company->company_name,
            'applicant_name' => 'Budi Santoso',
            'job_title' => 'Frontend Engineer (Ramah Disabilitas)',
            'status_label' => 'Terverifikasi Resmi',
            'status_text' => 'Tahap Wawancara',
            'sender_name' => 'HRD PT Inklusif Teknologi',
            'context_title' => 'Frontend Engineer (Ramah Disabilitas)',
            'interview_date' => now()->addDays(3)->translatedFormat('l, d F Y') . ' pukul 10:00 WIB',
            'interview_location' => 'Google Meet (https://meet.google.com/abc-defg-hij)',
            'deadline_date' => now()->addDays(5)->translatedFormat('d F Y'),
            'location' => 'Bandung, Jawa Barat (Remote / WFH)',
            'action_url' => url('/'),
            'app_name' => config('app.name', 'Prosera'),
        ];

        $viewData = match ($automation->key) {
            'verify_email' => [
                'user' => $user,
                'code' => '748291',
            ],
            'two_factor' => [
                'user' => $user,
                'code' => '592014',
            ],
            'company_verification' => [
                'user' => $user,
                'company' => $company,
                'isApproved' => true,
                'actionUrl' => url('/company/vacancies/create'),
            ],
            'application_submitted' => [
                'user' => $user,
                'application' => $app,
                'vacancyTitle' => 'Frontend Engineer (Ramah Disabilitas)',
                'companyName' => $company->company_name,
                'appliedAt' => now(),
                'actionUrl' => url('/app/applications'),
            ],
            'new_application' => [
                'user' => $user,
                'applicantName' => 'Budi Santoso',
                'vacancyTitle' => 'Frontend Engineer (Ramah Disabilitas)',
                'actionUrl' => url('/company/candidates'),
            ],
            'application_status' => [
                'user' => $user,
                'application' => $app,
                'vacancyTitle' => 'Frontend Engineer (Ramah Disabilitas)',
                'companyName' => $company->company_name,
                'statusText' => 'Tahap Wawancara',
                'statusKey' => 'interview',
                'notes' => 'Selamat, kualifikasi dan portofolio Anda sangat sesuai dengan standar tim kami.',
                'emailNote' => 'Harap pastikan koneksi internet dan audio perangkat Anda berjalan baik sebelum sesi dimulai.',
                'actionUrl' => url('/app/applications'),
            ],
            'interview_invitation' => [
                'user' => $user,
                'vacancyTitle' => 'Frontend Engineer (Ramah Disabilitas)',
                'companyName' => $company->company_name,
                'interviewDate' => now()->addDays(3)->translatedFormat('l, d F Y') . ' pukul 10:00 WIB',
                'interviewType' => 'Online (Google Meet)',
                'interviewLocation' => 'https://meet.google.com/abc-defg-hij',
                'interviewNotes' => "Jadwal: " . now()->addDays(3)->translatedFormat('l, d F Y') . " pukul 10:00 WIB\nMetode: Online (Google Meet)\nTautan Pertemuan: https://meet.google.com/abc-defg-hij\nCatatan: Harap siapkan ringkasan proyek atau portofolio desain/kode terbaru Anda.",
                'notes' => 'Harap siapkan ringkasan proyek atau portofolio desain/kode terbaru Anda.',
                'emailNote' => 'Jika Anda membutuhkan juru bahasa isyarat atau penyesuaian akomodasi khusus, silakan informasikan kepada tim HR kami.',
                'actionUrl' => url('/app/applications'),
            ],
            'new_message' => [
                'recipient' => $user,
                'sender' => (object) ['name' => 'HRD PT Inklusif Teknologi'],
                'vacancyTitle' => 'Frontend Engineer (Ramah Disabilitas)',
                'chatMessage' => (object) [
                    'body' => 'Halo Budi, terima kasih telah melamar. Apakah Anda bersedia mengikuti wawancara daring pada hari Senin mendatang?',
                ],
                'actionUrl' => url('/app/messages'),
            ],
            'security_alert' => [
                'user' => $user,
                'action' => 'password_updated',
                'timestamp' => now(),
                'metadata' => [
                    'ip_address' => '182.253.14.88',
                    'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0.0.0',
                ],
                'actionUrl' => url('/settings/security'),
            ],
            'new_vacancy_alert' => [
                'user' => $user,
                'companyName' => $company->company_name,
                'vacancy' => (object) [
                    'title' => 'UI/UX Designer Inklusif (WCAG)',
                    'company_name' => $company->company_name,
                    'work_model' => 'remote',
                    'location' => 'Bandung, Jawa Barat',
                    'job_type' => 'full-time',
                    'is_salary_public' => true,
                    'salary_min' => 8000000,
                    'salary_max' => 12000000,
                    'description' => 'Bergabung bersama tim produk inklusif untuk merancang antarmuka web dan aplikasi yang ramah pembaca layar serta memenuhi standar aksesibilitas WCAG 2.1 AA.',
                ],
                'actionUrl' => url('/jobs'),
            ],
            'vacancy_deadline_reminder' => [
                'user' => $user,
                'companyName' => $company->company_name,
                'daysLeft' => 5,
                'vacancy' => (object) [
                    'title' => 'Staf Administrasi & Pengarsipan Digital',
                    'company_name' => $company->company_name,
                    'work_model' => 'hybrid',
                    'location' => 'Jakarta Selatan',
                    'job_type' => 'full-time',
                    'is_salary_public' => true,
                    'salary_min' => 6000000,
                    'salary_max' => 8500000,
                    'deadline' => now()->addDays(5),
                ],
                'actionUrl' => url('/jobs'),
            ],
            default => [
                'user' => $user,
                'code' => '123456',
                'actionUrl' => url('/'),
            ],
        };

        return [
            'variables' => $variables,
            'view_data' => $viewData,
        ];
    }
}
