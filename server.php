<?php

$path = str_replace('\\', '/', rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: ''));
$legacyRoot = str_replace('\\', '/', realpath(__DIR__.'/storage/app/public') ?: '');

$resolvedPath = str_contains($path, "\0") ? false : realpath(__DIR__.'/public'.$path);
$legacyPath = $resolvedPath && $legacyRoot ? str_replace('\\', '/', $resolvedPath) : '';

if ($legacyPath && str_starts_with(strtolower($legacyPath), strtolower($legacyRoot.'/'))) {
    $path = '/storage/'.substr($legacyPath, strlen($legacyRoot) + 1);
}

if (preg_match('#^/storage/+(cvs|certifications|company_verifications)(?:/|$)#i', $path)) {
    http_response_code(404);

    return true;
}

return require __DIR__.'/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php';
