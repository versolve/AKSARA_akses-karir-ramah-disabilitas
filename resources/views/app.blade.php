<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? request()->cookie('appearance', 'light')) == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="color-scheme" content="light dark">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        {{-- Inline script to apply theme preference from cookie/localStorage --}}
        <script>
            (function() {
                try {
                    const cookieMatch = document.cookie.match(/(?:^|; )appearance=([^;]*)/);
                    const cookieAppearance = cookieMatch ? decodeURIComponent(cookieMatch[1]) : null;
                    const localAppearance = localStorage.getItem('appearance');
                    const appearance = cookieAppearance || localAppearance || '{{ $appearance ?? "light" }}';

                    if (appearance === 'dark') {
                        document.documentElement.classList.add('dark');
                        document.documentElement.style.colorScheme = 'dark';
                    } else {
                        document.documentElement.classList.remove('dark');
                        document.documentElement.style.colorScheme = 'light';
                    }
                } catch (e) {}
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: #FFFFFF;
                overflow-y: scroll;
                scrollbar-gutter: stable;
            }

            html.dark {
                background-color: #0A0F1A;
            }
        </style>

        @php
            $branding = \App\Http\Controllers\Admin\SettingController::readSystemSettings();
            $faviconHref = $branding['favicon_url'] ?? '/images/logos/logo_prosera.svg';
            $faviconExt = strtolower(pathinfo(parse_url($faviconHref, PHP_URL_PATH) ?? '', PATHINFO_EXTENSION));
            $faviconMime = match ($faviconExt) {
                'svg' => 'image/svg+xml',
                'png' => 'image/png',
                'jpg', 'jpeg' => 'image/jpeg',
                'webp' => 'image/webp',
                'ico' => 'image/x-icon',
                default => null,
            };
        @endphp
        <link id="dynamic-favicon" rel="icon" href="{{ $faviconHref }}"@if($faviconMime) type="{{ $faviconMime }}"@endif>
        <link id="dynamic-shortcut-icon" rel="shortcut icon" href="{{ $faviconHref }}">
        <link id="dynamic-apple-icon" rel="apple-touch-icon" href="{{ $faviconHref }}">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
