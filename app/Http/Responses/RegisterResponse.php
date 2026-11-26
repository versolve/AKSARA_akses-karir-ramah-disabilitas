<?php

namespace App\Http\Responses;

use App\Http\Responses\Concerns\RedirectsToCurrentTeam;
use Illuminate\Http\JsonResponse;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

class RegisterResponse implements RegisterResponseContract
{
    use RedirectsToCurrentTeam;

    public function toResponse($request): Response
    {
        $user = $request->user();

        if ($user && ! $user->hasVerifiedEmail()) {
            return redirect()->route('verification.notice');
        }

        if ($user && $user->role === 'perusahaan') {
            return redirect()->route('company.verification.show')->with('info', 'Selamat datang di Profabel! Silakan lengkapi profil perusahaan dan berkas verifikasi akun Anda.');
        }

        return $request->wantsJson()
            ? new JsonResponse(['two_factor' => false], 201)
            : redirect()->intended($user?->getDashboardRoute() ?? $this->redirectPathForCurrentTeam($request, Fortify::redirects('register')));
    }
}
