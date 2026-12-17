<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class UseStandaloneFrontendOrigin
{
    public function handle(Request $request, Closure $next): Response
    {
        $origin = config('app.standalone_frontend_url');

        if (! is_string($origin) || $request->header('X-Prosera-Frontend-Origin') !== $origin) {
            return $next($request);
        }

        $url = parse_url($origin);

        if (! isset($url['scheme'], $url['host']) || ! in_array($url['scheme'], ['http', 'https'], true)) {
            return $next($request);
        }

        $secure = $url['scheme'] === 'https';
        $port = $url['port'] ?? ($secure ? 443 : 80);

        $request->headers->remove('Forwarded');
        $request->headers->remove('X-Forwarded-Host');
        $request->headers->remove('X-Forwarded-Proto');
        $request->headers->remove('X-Forwarded-Port');
        $request->headers->set('Host', $url['host'].(isset($url['port']) ? ':'.$port : ''));
        $request->server->set('HTTPS', $secure ? 'on' : 'off');
        $request->server->set('SERVER_PORT', $port);
        $request->attributes->set('standaloneFrontend', true);

        $response = $next($request);
        $response->headers->set('Cache-Control', 'private, no-store');

        return $response;
    }
}
