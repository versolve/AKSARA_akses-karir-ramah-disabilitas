<?php

namespace App\Console\Commands;

use App\Services\PrivateDocuments;
use App\Services\PublicMedia;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class CopyMediaToObjectStorage extends Command
{
    protected $signature = 'media:copy-to-object-storage';

    protected $description = 'Copy existing public images and private documents to their configured buckets';

    public function handle(): int
    {
        if (! config('filesystems.disks.media_s3.bucket') || ! config('filesystems.disks.s3.bucket')
            || ! config('filesystems.disks.media_s3.url')) {
            $this->error('Isi AWS_MEDIA_BUCKET, AWS_MEDIA_URL, dan AWS_BUCKET sebelum menyalin file.');

            return self::FAILURE;
        }

        $groups = [
            ['legacy_public', 'media_s3', PublicMedia::DIRECTORIES],
            ['local', 's3', PrivateDocuments::DIRECTORIES],
            ['legacy_public', 's3', PrivateDocuments::DIRECTORIES],
        ];

        $copied = $existing = 0;

        foreach ($groups as [$sourceName, $targetName, $directories]) {
            $source = Storage::disk($sourceName);
            $target = Storage::disk($targetName);

            foreach ($directories as $directory) {
                foreach ($source->allFiles($directory) as $path) {
                    $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

                    if (($targetName === 'media_s3' && ! in_array($extension, ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'ico'], true))
                        || str_starts_with(basename($path), '.')) {
                        continue;
                    }

                    if ($target->exists($path)) {
                        if ($target->size($path) !== $source->size($path)) {
                            $this->error("Isi lokal dan bucket berbeda untuk $path.");

                            return self::FAILURE;
                        }
                        $existing++;

                        continue;
                    }

                    $stream = $source->readStream($path);
                    throw_unless(is_resource($stream), \RuntimeException::class, "File tidak dapat dibaca: $path");

                    try {
                        $target->put($path, $stream);
                    } finally {
                        if (is_resource($stream)) {
                            fclose($stream);
                        }
                    }

                    $copied++;
                }
            }
        }

        $this->info("$copied file tersalin, $existing file sudah ada di bucket.");

        return self::SUCCESS;
    }
}
