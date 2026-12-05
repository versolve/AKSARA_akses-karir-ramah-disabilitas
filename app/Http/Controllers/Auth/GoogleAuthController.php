<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;

class GoogleAuthController extends Controller
{
    /**
     * Redirect the user to Google's OAuth consent screen.
     */
    public function redirect(Request $request): SymfonyRedirectResponse|RedirectResponse
    {
        $intent = $request->query('intent') === 'register' ? 'register' : 'login';
        $role = $request->query('role') === 'perusahaan' ? 'perusahaan' : 'pelamar';
        $disabilityTypes = $this->sanitizeDisabilityTypes($request->query('disability_types', []));

        if (! $this->isGoogleConfigured()) {
            return redirect()
                ->route($intent === 'register' ? 'register' : 'login')
                ->withErrors([
                    'google' => 'Login & Daftar dengan Google belum dikonfigurasi. Tambahkan GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di file .env.',
                ]);
        }

        $request->session()->put([
            'google_oauth_intent' => $intent,
            'google_oauth_role' => $role,
            'google_oauth_disability_types' => $disabilityTypes,
        ]);

        return Socialite::driver('google')
            ->redirectUrl($this->resolveRedirectUri())
            ->redirect();
    }

    /**
     * Obtain user information from Google and authenticate or register the user.
     */
    public function callback(Request $request): RedirectResponse
    {
        $intent = $request->session()->pull('google_oauth_intent', 'login') === 'register' ? 'register' : 'login';
        $role = $request->session()->pull('google_oauth_role', 'pelamar') === 'perusahaan' ? 'perusahaan' : 'pelamar';
        $disabilityTypes = $this->sanitizeDisabilityTypes($request->session()->pull('google_oauth_disability_types', []));
        $fallbackRoute = $intent === 'register' ? 'register' : 'login';

        if (! $this->isGoogleConfigured()) {
            return redirect()
                ->route($fallbackRoute)
                ->withErrors([
                    'google' => 'Konfigurasi Google OAuth belum lengkap di file .env.',
                ]);
        }

        if ($request->filled('error')) {
            return redirect()
                ->route($fallbackRoute)
                ->withErrors([
                    'google' => 'Autentikasi Google dibatalkan atau ditolak.',
                ]);
        }

        try {
            $googleUser = Socialite::driver('google')
                ->redirectUrl($this->resolveRedirectUri())
                ->user();
        } catch (\Throwable $e) {
            Log::warning('Google OAuth callback failed: ' . $e->getMessage());

            return redirect()
                ->route($fallbackRoute)
                ->withErrors([
                    'google' => 'Gagal memverifikasi akun Google Anda. Silakan coba kembali.',
                ]);
        }

        $email = trim((string) $googleUser->getEmail());
        $googleId = (string) $googleUser->getId();

        if ($email === '' || $googleId === '') {
            return redirect()
                ->route($fallbackRoute)
                ->withErrors([
                    'google' => 'Akun Google Anda tidak mengirimkan alamat email yang valid.',
                ]);
        }

        $user = User::where('google_id', $googleId)
            ->orWhere('email', $email)
            ->first();

        if ($user) {
            if ($user->is_disabled) {
                return redirect()
                    ->route('login')
                    ->withErrors([
                        'google' => 'Akun Anda sedang dinonaktifkan. Silakan hubungi administrator Prosera.',
                    ]);
            }

            $updates = [];
            if (empty($user->google_id)) {
                $updates['google_id'] = $googleId;
            }
            if (! $user->hasVerifiedEmail()) {
                $updates['email_verified_at'] = now();
                $updates['verification_code'] = null;
                $updates['verification_code_expires_at'] = null;
            }
            if (empty($user->getRawOriginal('avatar')) && $googleUser->getAvatar()) {
                $updates['avatar'] = $googleUser->getAvatar();
            }
            if (! empty($updates)) {
                $user->forceFill($updates)->save();
            }

            Auth::login($user, true);
            $request->session()->regenerate();

            return redirect($user->resolveIntendedUrl($request));
        }

        $user = DB::transaction(function () use ($googleUser, $email, $googleId, $role, $disabilityTypes): User {
            $name = trim((string) $googleUser->getName()) ?: Str::before($email, '@');

            $created = User::create([
                'name' => $name,
                'email' => $email,
                'google_id' => $googleId,
                'avatar' => $googleUser->getAvatar(),
                'password' => Str::random(40),
                'has_password' => false,
                'role' => $role,
                'is_verified' => false,
            ]);

            $created->forceFill([
                'email_verified_at' => now(),
            ])->save();

            if ($role === 'pelamar') {
                $created->jobSeekerProfile()->create([
                    'headline' => 'Pencari Kerja Inklusif',
                ]);

                if (! empty($disabilityTypes)) {
                    $created->accessibilityProfile()->create([
                        'disability_types' => $disabilityTypes,
                    ]);
                    $created->jobSeekerProfile?->calculateCompleteness();
                }
            } else {
                $created->companyProfile()->create([
                    'company_name' => $name,
                    'address' => '-',
                ]);
            }

            return $created;
        });

        Auth::login($user, true);
        $request->session()->regenerate();

        if ($user->role === 'perusahaan') {
            return redirect()
                ->route('company.verification.show')
                ->with('info', 'Selamat datang di Prosera! Silakan lengkapi profil perusahaan dan berkas verifikasi akun Anda.');
        }

        return redirect($user->resolveIntendedUrl($request))
            ->with('status', 'Selamat datang di Prosera! Akun Anda berhasil didaftarkan melalui Google.');
    }

    private function isGoogleConfigured(): bool
    {
        return ! empty(config('services.google.client_id'))
            && ! empty(config('services.google.client_secret'));
    }

    private function resolveRedirectUri(): string
    {
        $configured = (string) (config('services.google.redirect') ?: '/auth/google/callback');

        if (str_starts_with($configured, 'http://') || str_starts_with($configured, 'https://')) {
            return $configured;
        }

        return url($configured);
    }

    /**
     * @return array<int, string>
     */
    private function sanitizeDisabilityTypes(mixed $raw): array
    {
        if (! is_array($raw)) {
            return [];
        }

        $allowed = ['fisik', 'netra', 'rungu', 'wicara', 'intelektual', 'sensorik'];

        return array_values(array_intersect(
            array_filter($raw, 'is_string'),
            $allowed
        ));
    }
}
