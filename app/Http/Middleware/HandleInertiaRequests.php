<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;
use Illuminate\Http\Response as LaravelResponse;
use Inertia\Middleware;
use Inertia\Support\Header;
use Symfony\Component\HttpFoundation\Response;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    public function handle(Request $request, Closure $next): Response
    {
        $response = parent::handle($request, $next);
        $frontend = config('app.standalone_frontend_url');

        if (app()->isProduction()
            && is_string($frontend)
            && $frontend !== ''
            && ! $request->attributes->get('standaloneFrontend')
            && $response instanceof LaravelResponse
            && ($view = $response->getOriginalContent()) instanceof View
            && $view->name() === $this->rootView($request)
        ) {
            return response()->json([
                'message' => 'Halaman Prosera tersedia di alamat frontend.',
                'frontend_url' => $frontend,
            ], $response->isSuccessful() ? 404 : $response->getStatusCode(), [
                'Cache-Control' => 'no-store',
            ]);
        }

        return $response;
    }

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function onVersionChange(Request $request, Response $response): Response
    {
        if ($request->attributes->get('standaloneFrontend')
            && $request->header('X-Prosera-Bootstrap') === '1'
            && ! $request->headers->has(Header::VERSION)
        ) {
            return $response;
        }

        return parent::onVersionChange($request, $response);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'appearance' => $request->cookie('appearance', 'light'),
            'branding' => function () {
                $settings = \App\Http\Controllers\Admin\SettingController::readSystemSettings();

                return [
                    'app_name' => $settings['app_name'] ?? 'Prosera',
                    'logo_light_url' => \App\Services\PublicMedia::renderedUrl($settings['logo_light_url'] ?? ($settings['logo_url'] ?? '/images/logos/logo_biru.svg')),
                    'logo_dark_url' => \App\Services\PublicMedia::renderedUrl($settings['logo_dark_url'] ?? '/images/logos/logo_putih.svg'),
                    'favicon_url' => \App\Services\PublicMedia::renderedUrl($settings['favicon_url'] ?? '/images/logos/logo_prosera.svg'),
                ];
            },
            'authBanner' => fn () => $request->is('login', 'register', 'forgot-password', 'reset-password*', 'two-factor-challenge', 'email/verify*')
                ? \App\Models\Banner::activeBackgroundFor(\App\Models\Banner::PLACEMENT_AUTH_PANEL)
                : null,
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
            'auth' => [
                'user' => fn () => $user ? array_merge($user->toArray(), [
                    'avatar' => $user->avatar,
                    'has_password' => $user->hasPassword(),
                    'company_profile' => ($user->role === 'perusahaan') ? $user->companyProfile : null,
                ]) : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'adminNotifications' => fn () => ($user && $user->role === 'admin')
                ? array_slice(\App\Http\Controllers\Admin\NotificationController::collectAdminNotifications($user), 0, 6)
                : [],
            'adminUnreadNotificationsCount' => fn () => ($user && $user->role === 'admin')
                ? count(array_filter(\App\Http\Controllers\Admin\NotificationController::collectAdminNotifications($user), fn ($n) => !$n['is_read']))
                : 0,
            'companyNotifications' => fn () => ($user && $user->role === 'perusahaan')
                ? array_slice(\App\Http\Controllers\Company\NotificationController::collectCompanyNotifications($user), 0, 6)
                : [],
            'companyUnreadNotificationsCount' => fn () => ($user && $user->role === 'perusahaan')
                ? count(array_filter(\App\Http\Controllers\Company\NotificationController::collectCompanyNotifications($user), fn ($n) => !$n['is_read']))
                : 0,
            'seekerNotifications' => fn () => ($user && $user->role === 'pelamar')
                ? array_slice(\App\Http\Controllers\Seeker\NotificationController::collectSeekerNotifications($user), 0, 6)
                : [],
            'seekerUnreadNotificationsCount' => fn () => ($user && $user->role === 'pelamar')
                ? $user->unreadNotifications()->count()
                : 0,
        ];
    }
}
