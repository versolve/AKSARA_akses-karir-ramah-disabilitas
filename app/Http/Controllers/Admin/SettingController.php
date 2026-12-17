<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    /**
     * Path to the persisted settings JSON file.
     */
    protected static function settingsFilePath(): string
    {
        return storage_path('app/system_settings.json');
    }

    /**
     * Default system settings matching Reference UI.
     */
    public static function defaultSystemSettings(): array
    {
        return [
            'app_name' => 'Prosera',
            'app_description' => 'Prosera (Profesi Setara) adalah portal karier inklusif untuk semua talenta yang dilengkapi fitur aksesibilitas ramah disabilitas.',
            'app_version' => 'v1.0.0',
            'operational_year' => '2024',
            'official_email' => 'info@prosera.id',
            'contact_phone' => '+62 21 1234 5678',
            'logo_url' => '/images/logos/logo_biru.svg',
            'logo_light_url' => '/images/logos/logo_biru.svg',
            'logo_dark_url' => '/images/logos/logo_putih.svg',
            'favicon_url' => '/images/logos/logo_prosera.svg',
            'theme_color' => '#1769E0',
            'maintenance_mode' => false,
            'user_registration' => true,
            'email_verification' => true,
            'show_dashboard_stats' => true,
            'languages' => [
                'id' => true,
                'en' => false,
                'ar' => false,
                'ja' => false,
            ],
            'timezone' => 'WIB (GMT+7)',
            'default_location' => 'Indonesia',
            'last_backup_at' => '12 Jun 2024, 08:30',
            'last_backup_status' => 'Berhasil',
            'support_email' => 'support@prosera.id',
            'support_whatsapp' => '+62 812 3456 7890',
            'support_operational_hours' => 'Senin - Jumat, 08:00 - 17:00',
        ];
    }

    /**
     * Read persisted system settings statically for shared middleware and Blade views.
     */
    public static function readSystemSettings(): array
    {
        $path = static::settingsFilePath();
        $defaults = static::defaultSystemSettings();

        if (! File::exists($path)) {
            return $defaults;
        }

        try {
            $content = File::get($path);
            $saved = json_decode($content, true);
            if (! is_array($saved)) {
                return $defaults;
            }

            $merged = array_replace_recursive($defaults, $saved);

            // Backward compatibility: if only legacy logo_url was saved, mirror to logo_light_url
            if (empty($saved['logo_light_url']) && ! empty($saved['logo_url'])) {
                $merged['logo_light_url'] = $saved['logo_url'];
            }

            // Normalize legacy /favicon.ico default when no favicon file was uploaded
            if (($merged['favicon_url'] ?? '') === '/favicon.ico' && ! File::exists(public_path('favicon.ico'))) {
                $merged['favicon_url'] = $defaults['favicon_url'];
            }

            return $merged;
        } catch (\Throwable $e) {
            return $defaults;
        }
    }

    protected function getSettingsFilePath(): string
    {
        return static::settingsFilePath();
    }

    protected function getDefaultSettings(): array
    {
        return static::defaultSystemSettings();
    }

    /**
     * Retrieve all current system settings (initializing storage file if absent).
     */
    protected function getSettings(): array
    {
        $path = $this->getSettingsFilePath();
        $defaults = $this->getDefaultSettings();

        if (! File::exists($path)) {
            $dir = dirname($path);
            if (! File::isDirectory($dir)) {
                File::makeDirectory($dir, 0755, true);
            }
            File::put($path, json_encode($defaults, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
            return $defaults;
        }

        return static::readSystemSettings();
    }

    /**
     * Persist system settings.
     */
    protected function saveSettings(array $data): void
    {
        $path = $this->getSettingsFilePath();
        $current = $this->getSettings();
        $merged = array_replace_recursive($current, $data);

        $dir = dirname($path);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        File::put($path, json_encode($merged, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }

    /**
     * Display settings page.
     */
    public function index(Request $request): Response
    {
        $settings = $this->getSettings();
        foreach (['logo_url', 'logo_light_url', 'logo_dark_url', 'favicon_url'] as $key) {
            $settings[$key] = \App\Services\PublicMedia::renderedUrl($settings[$key] ?? null);
        }
        $tab = $request->query('tab', 'system');

        return Inertia::render('admin/settings/index', [
            'settings' => $settings,
            'activeTab' => $tab,
            'mustVerifyEmail' => false,
            'status' => session('status'),
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
        ]);
    }

    /**
     * Update system settings.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'app_name' => ['nullable', 'string', 'max:100'],
            'app_description' => ['nullable', 'string', 'max:250'],
            'app_version' => ['nullable', 'string', 'max:30'],
            'operational_year' => ['nullable', 'string', 'max:10'],
            'official_email' => ['nullable', 'email', 'max:150'],
            'contact_phone' => ['nullable', 'string', 'max:50'],
            'theme_color' => ['nullable', 'string', 'max:30'],
            'maintenance_mode' => ['nullable', 'boolean'],
            'user_registration' => ['nullable', 'boolean'],
            'email_verification' => ['nullable', 'boolean'],
            'show_dashboard_stats' => ['nullable', 'boolean'],
            'languages' => ['nullable', 'array'],
            'timezone' => ['nullable', 'string', 'max:50'],
            'default_location' => ['nullable', 'string', 'max:50'],
            'support_email' => ['nullable', 'email', 'max:150'],
            'support_whatsapp' => ['nullable', 'string', 'max:50'],
            'support_operational_hours' => ['nullable', 'string', 'max:100'],
            'logo' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
            'logo_light' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
            'logo_dark' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
            'favicon' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,ico,svg', 'max:1024'],
            'reset_logo_light' => ['nullable', 'boolean'],
            'reset_logo_dark' => ['nullable', 'boolean'],
            'reset_favicon' => ['nullable', 'boolean'],
        ]);

        $excludedKeys = ['logo', 'logo_light', 'logo_dark', 'favicon', 'reset_logo_light', 'reset_logo_dark', 'reset_favicon'];
        $payload = [];
        foreach ($validated as $key => $value) {
            if (! in_array($key, $excludedKeys, true)) {
                $payload[$key] = $value;
            }
        }

        $current = $this->getSettings();
        $defaults = $this->getDefaultSettings();

        // Reset atau upload Logo Mode Terang
        if ($request->boolean('reset_logo_light')) {
            $this->deleteOldBrandingFile($current['logo_light_url'] ?? null);
            $payload['logo_light_url'] = $defaults['logo_light_url'];
            $payload['logo_url'] = $defaults['logo_url'];
        } elseif ($request->hasFile('logo_light') || $request->hasFile('logo')) {
            $this->deleteOldBrandingFile($current['logo_light_url'] ?? null);
            $file = $request->file('logo_light') ?? $request->file('logo');
            $logoPath = $file->store('branding', 'public');
            $logoUrl = '/storage/'.$logoPath;
            $payload['logo_light_url'] = $logoUrl;
            $payload['logo_url'] = $logoUrl;
        }

        // Reset atau upload Logo Mode Gelap
        if ($request->boolean('reset_logo_dark')) {
            $this->deleteOldBrandingFile($current['logo_dark_url'] ?? null);
            $payload['logo_dark_url'] = $defaults['logo_dark_url'];
        } elseif ($request->hasFile('logo_dark')) {
            $this->deleteOldBrandingFile($current['logo_dark_url'] ?? null);
            $logoDarkPath = $request->file('logo_dark')->store('branding', 'public');
            $payload['logo_dark_url'] = '/storage/'.$logoDarkPath;
        }

        // Reset atau upload Favicon tab browser
        if ($request->boolean('reset_favicon')) {
            $this->deleteOldBrandingFile($current['favicon_url'] ?? null);
            $payload['favicon_url'] = $defaults['favicon_url'];
        } elseif ($request->hasFile('favicon')) {
            $this->deleteOldBrandingFile($current['favicon_url'] ?? null);
            $faviconPath = $request->file('favicon')->store('branding', 'public');
            $payload['favicon_url'] = '/storage/'.$faviconPath;
        }

        $this->saveSettings($payload);

        return back()->with('success', 'Pengaturan sistem berhasil diperbarui.');
    }

    /**
     * Hapus file branding lama dari storage public jika sebelumnya hasil upload admin.
     */
    protected function deleteOldBrandingFile(?string $url): void
    {
        if (! $url || ! str_starts_with($url, '/storage/branding/')) {
            return;
        }

        $relativePath = ltrim(substr($url, strlen('/storage/')), '/');
        if ($relativePath && Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    /**
     * Trigger a mock system backup.
     */
    public function backup(Request $request): RedirectResponse
    {
        $current = $this->getSettings();
        $current['last_backup_at'] = now()->translatedFormat('d M Y, H:i');
        $current['last_backup_status'] = 'Berhasil';

        $this->saveSettings($current);

        return back()->with('success', 'Pencadangan data sistem berhasil diselesaikan.');
    }

    /**
     * Update admin profile directly to stay on admin settings page.
     */
    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users')->ignore($user->id)],
        ]);

        $user->fill($validated);
        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }
        $user->save();

        return back()->with('success', 'Profil administrator berhasil diperbarui.');
    }

    /**
     * Update admin password directly to stay on admin settings page.
     */
    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', \Illuminate\Validation\Rules\Password::defaults(), 'confirmed'],
        ]);

        $request->user()->update([
            'password' => \Illuminate\Support\Facades\Hash::make($validated['password']),
        ]);

        // Kirim email peringatan keamanan update password admin
        try {
            $request->user()->notify(new \App\Notifications\AccountSecurityAlertNotification('password_updated', [
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]));
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Gagal mengirim email peringatan update password admin: " . $e->getMessage());
        }

        return back()->with('success', 'Password akun berhasil diperbarui.');
    }
}
