<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse as TwoFactorLoginResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

class TwoFactorLoginResponse implements TwoFactorLoginResponseContract
{
    public function toResponse($request): Response
    {
        $redirect = $request->user()?->resolveIntendedUrl($request) ?? Fortify::redirects('login', '/');

        return $request->wantsJson()
            ? new JsonResponse(['two_factor' => false], 200)
            : redirect($redirect);
    }
}
