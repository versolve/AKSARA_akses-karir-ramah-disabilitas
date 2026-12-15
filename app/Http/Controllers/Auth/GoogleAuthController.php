<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Events\TwoFactorAuthenticationChallenged;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Laravel\Socialite\Two\User as GoogleUser;
use RuntimeException;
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

        return $this->googleProvider($this->resolveRedirectUri())->redirect();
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
            $googleUser = $this->googleProvider($this->resolveRedirectUri())->user();
        } catch (\Throwable $exception) {
            Log::warning('Google OAuth callback failed.', ['exception' => $exception::class]);

            return redirect()
                ->route($fallbackRoute)
                ->withErrors([
                    'google' => 'Gagal memverifikasi akun Google Anda. Silakan coba kembali.',
                ]);
        }

        return $this->completeAuthentication($request, $googleUser, $fallbackRoute, $role, $disabilityTypes);
    }

    public function popup(Request $request): RedirectResponse
    {
        abort_unless(config('services.google.popup_enabled') && $this->isGoogleConfigured(), 404);

        $origin = rtrim((string) (config('app.standalone_frontend_url') ?: config('app.url')), '/');
        abort_unless(
            $request->ajax()
                && $request->header('Origin') === $origin
                && $request->getSchemeAndHttpHost() === $origin,
            403,
        );

        $input = $request->validate([
            'code' => ['required', 'string', 'max:2048'],
            'intent' => ['required', 'in:login,register'],
            'role' => ['nullable', 'in:pelamar,perusahaan'],
            'disability_types' => ['nullable', 'array', 'max:6'],
        ]);
        $registration = $input['intent'] === 'register';
        $fallbackRoute = $registration ? 'register' : 'login';
        $role = $registration ? ($input['role'] ?? 'pelamar') : 'pelamar';
        $disabilityTypes = $registration ? $this->sanitizeDisabilityTypes($input['disability_types'] ?? []) : [];

        try {
            // Google issues popup codes for the origin of the page that opened it.
            $provider = $this->googleProvider($origin);
            $tokens = $provider->getAccessTokenResponse($input['code']);
            $accessToken = $tokens['access_token'] ?? null;
            if (! is_string($accessToken) || $accessToken === '') {
                throw new RuntimeException('Google did not return an access token.');
            }
            $googleUser = $provider->userFromToken($accessToken);
        } catch (\Throwable $exception) {
            Log::warning('Google OAuth popup exchange failed.', ['exception' => $exception::class]);

            return redirect()->route($fallbackRoute)->withErrors([
                'google' => 'Gagal memverifikasi akun Google Anda. Silakan coba kembali.',
            ]);
        }

        return $this->completeAuthentication($request, $googleUser, $fallbackRoute, $role, $disabilityTypes);
    }

    /**
     * @param  list<string>  $disabilityTypes
     */
    private function completeAuthentication(
        Request $request,
        SocialiteUser $googleUser,
        string $fallbackRoute,
        string $role,
        array $disabilityTypes,
    ): RedirectResponse {
        $email = trim((string) $googleUser->getEmail());
        $googleId = (string) $googleUser->getId();
        $profile = $googleUser instanceof GoogleUser ? $googleUser->getRaw() : [];

        if (! filter_var($email, FILTER_VALIDATE_EMAIL) || $googleId === '' || ($profile['email_verified'] ?? false) !== true) {
            return redirect()->route($fallbackRoute)->withErrors([
                'google' => 'Akun Google Anda perlu memiliki alamat email yang terverifikasi.',
            ]);
        }

        $googleOwnsEmail = Str::endsWith(strtolower($email), '@gmail.com') || filled($profile['hd'] ?? null);

        try {
            [$user, $registered] = DB::transaction(function () use ($googleUser, $googleId, $email, $googleOwnsEmail, $role, $disabilityTypes) {
                $user = User::where('google_id', $googleId)->lockForUpdate()->first()
                    ?? User::where('email', $email)->lockForUpdate()->first();

                if (! $user) {
                    return [$this->registerGoogleUser($googleUser, $email, $googleId, $googleOwnsEmail, $role, $disabilityTypes), true];
                }

                if ($user->is_disabled) {
                    throw ValidationException::withMessages([
                        'google' => 'Akun Anda sedang dinonaktifkan. Silakan hubungi administrator Prosera.',
                    ]);
                }

                if ($user->google_id !== $googleId && ($user->google_id !== null || ! $googleOwnsEmail)) {
                    throw ValidationException::withMessages([
                        'google' => 'Email ini sudah digunakan. Silakan masuk dengan metode yang sudah terhubung ke akun Prosera Anda.',
                    ]);
                }

                if (! $this->requiresTwoFactor($user)) {
                    $updates = ['google_id' => $googleId];
                    if (! $user->hasVerifiedEmail() && $googleOwnsEmail && strcasecmp($user->email, $email) === 0) {
                        $updates['email_verified_at'] = now();
                        $updates['verification_code'] = null;
                        $updates['verification_code_expires_at'] = null;
                    }
                    if (empty($user->getRawOriginal('avatar')) && $googleUser->getAvatar()) {
                        $updates['avatar'] = $googleUser->getAvatar();
                    }
                    $user->forceFill($updates)->save();
                }

                return [$user, false];
            }, 3);
        } catch (ValidationException $exception) {
            return redirect()->route($fallbackRoute)->withErrors($exception->errors());
        } catch (UniqueConstraintViolationException) {
            return redirect()->route($fallbackRoute)->withErrors([
                'google' => 'Akun sedang diproses. Silakan coba masuk lagi.',
            ]);
        }

        if ($this->requiresTwoFactor($user)) {
            $request->session()->regenerate();
            $request->session()->put(['login.id' => $user->getKey(), 'login.remember' => true]);
            TwoFactorAuthenticationChallenged::dispatch($user);

            return redirect()->route('two-factor.login');
        }

        Auth::login($user, true);
        $request->session()->regenerate();

        if (! $user->hasVerifiedEmail()) {
            return redirect()->route('verification.notice');
        }

        if (! $registered) {
            return redirect($user->resolveIntendedUrl($request));
        }

        if ($user->role === 'perusahaan') {
            return redirect()
                ->route('company.verification.show')
                ->with('info', 'Selamat datang di Prosera! Silakan lengkapi profil perusahaan dan berkas verifikasi akun Anda.');
        }

        return redirect($user->resolveIntendedUrl($request))
            ->with('status', 'Selamat datang di Prosera! Akun Anda berhasil didaftarkan melalui Google.');
    }

    /**
     * @param  list<string>  $disabilityTypes
     */
    private function registerGoogleUser(
        SocialiteUser $googleUser,
        string $email,
        string $googleId,
        bool $googleOwnsEmail,
        string $role,
        array $disabilityTypes,
    ): User {
        $name = trim((string) $googleUser->getName()) ?: Str::before($email, '@');
        $user = User::create([
            'name' => $name,
            'email' => $email,
            'google_id' => $googleId,
            'avatar' => $googleUser->getAvatar(),
            'password' => Str::random(40),
            'has_password' => false,
            'role' => $role,
            'is_verified' => false,
        ]);

        if ($googleOwnsEmail) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        if ($role === 'perusahaan') {
            $user->companyProfile()->create(['company_name' => $name, 'address' => '-']);

            return $user;
        }

        $user->jobSeekerProfile()->create(['headline' => 'Pencari Kerja Inklusif']);
        if ($disabilityTypes !== []) {
            $user->accessibilityProfile()->create(['disability_types' => $disabilityTypes]);
            $user->jobSeekerProfile?->calculateCompleteness();
        }

        return $user;
    }

    private function requiresTwoFactor(User $user): bool
    {
        return Features::enabled(Features::twoFactorAuthentication())
            && filled($user->two_factor_secret)
            && (! Fortify::confirmsTwoFactorAuthentication() || $user->two_factor_confirmed_at !== null);
    }

    private function isGoogleConfigured(): bool
    {
        return ! empty(config('services.google.client_id'))
            && ! empty(config('services.google.client_secret'));
    }

    private function googleProvider(string $redirectUri): AbstractProvider
    {
        $provider = Socialite::driver('google');
        if (! $provider instanceof AbstractProvider) {
            throw new RuntimeException('Google OAuth requires an OAuth 2.0 provider.');
        }

        return $provider->redirectUrl($redirectUri);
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
     * @return list<string>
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
