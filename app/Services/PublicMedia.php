<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;

class PublicMedia
{
    public const DIRECTORIES = ['avatars', 'banners', 'branding', 'company_facilities', 'company_logos', 'email-branding'];

    public static function url(?string $value): ?string
    {
        if (! $value) {
            return null;
        }

        if (str_starts_with($value, '/images/') || filter_var($value, FILTER_VALIDATE_URL)) {
            return $value;
        }

        return Storage::disk('public')->url(self::storagePath($value));
    }

    public static function renderedUrl(?string $value): ?string
    {
        return $value && str_starts_with($value, '/storage/') && config('filesystems.disks.public.driver') === 's3'
            ? self::url($value)
            : $value;
    }

    public static function storagePath(string $value): string
    {
        $path = ltrim($value, '/');

        return str_starts_with($path, 'storage/') ? substr($path, strlen('storage/')) : $path;
    }
}
