<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePasswordConfirmedIfSet
{
    /**
     * Skip password confirmation when a Google-registered user has not set a password yet.
     */
    public function handle(Request $request, Closure $next, ?string $redirectToRoute = null, string|int|null $passwordTimeoutSeconds = null): Response
    {
        $user = $request->user();

        if ($user && method_exists($user, 'hasPassword') && ! $user->hasPassword()) {
            return $next($request);
        }

        return app(RequirePassword::class)->handle($request, $next, $redirectToRoute, $passwordTimeoutSeconds);
    }
}
