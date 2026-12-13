<?php

namespace App\Services;

use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\Response;

class PrivateDocuments
{
    public const DIRECTORIES = ['cvs', 'certifications', 'company_verifications'];

    public static function store(UploadedFile $file, string $directory): string
    {
        $path = $file->store($directory, 'documents');

        throw_unless(is_string($path), \RuntimeException::class, 'Dokumen gagal disimpan.');

        return $path;
    }

    public static function locate(?string $path): ?FilesystemAdapter
    {
        if (! $path) {
            return null;
        }

        foreach (self::disks() as $name) {
            $disk = Storage::disk($name);

            if ($disk->exists($path)) {
                return $disk;
            }
        }

        return null;
    }

    public static function delete(string $path): void
    {
        foreach (self::disks() as $name) {
            Storage::disk($name)->delete($path);
        }
    }

    private static function disks(): array
    {
        $legacyPublic = config('filesystems.disks.public.driver') === 'local' ? 'public' : 'legacy_public';

        return ['documents', 'local', $legacyPublic];
    }

    public static function url(?string $path, ?string $fallback = null): ?string
    {
        return $path && auth()->check() ? URL::temporarySignedRoute('documents.show', now()->addMinutes(30), [
            'path' => $path,
            'fallback' => $fallback,
            'viewer' => auth()->id(),
        ], absolute: false) : null;
    }

    public static function response(string $path, ?string $fallback = null): Response
    {
        $disk = self::locate($path);

        if (! $disk && $fallback) {
            $path = $fallback;
            $disk = self::locate($path);
        }

        abort_unless($disk, 404);

        if ($disk instanceof AwsS3V3Adapter) {
            return redirect()->away($disk->temporaryUrl($path, now()->addMinutes(5)), 302, [
                'Cache-Control' => 'private, no-store',
            ]);
        }

        return $disk->response($path, headers: [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
