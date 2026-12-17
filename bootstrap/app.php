<?php

use App\Http\Middleware\CheckUserRole;
use App\Http\Middleware\EnsureRoleRedirect;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\UseStandaloneFrontendOrigin;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);
        $middleware->redirectUsersTo(fn (Request $request) => $request->user()?->getDashboardRoute() ?? '/');

        // Role-based access control middleware aliases
        $middleware->alias([
            'role' => CheckUserRole::class,
            'role.redirect' => EnsureRoleRedirect::class,
            'verified.user' => \App\Http\Middleware\EnsureUserIsVerified::class,
        ]);

        $middleware->web(prepend: [UseStandaloneFrontendOrigin::class], append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            \App\Http\Middleware\EnsureUserIsVerified::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->respond(function (\Symfony\Component\HttpFoundation\Response $response, \Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            if (! $request->is('api/*') && ! $request->wantsJson()) {
                if (in_array($status, [403, 404, 503], true) || ($status === 500 && ! app()->environment(['local', 'testing']))) {
                    $defaultMessage = match ($status) {
                        403 => 'Maaf, akun Anda tidak memiliki izin untuk mengakses halaman atau sumber daya ini.',
                        404 => 'Halaman atau data yang Anda cari tidak ditemukan atau sudah dipindahkan.',
                        503 => 'Platform Prosera sedang menjalani pemeliharaan berkala. Silakan coba beberapa saat lagi.',
                        default => 'Terjadi gangguan pada server kami. Tim Prosera sedang menanganinya.',
                    };

                    return \Inertia\Inertia::render('errors/error', [
                        'status' => $status,
                        'message' => $defaultMessage,
                    ])->toResponse($request)->setStatusCode($status);
                }

                if ($status === 419) {
                    return back()->with([
                        'error' => 'Sesi halaman telah berakhir. Silakan muat ulang dan coba kembali.',
                    ]);
                }
            }

            return $response;
        });
    })->create();
