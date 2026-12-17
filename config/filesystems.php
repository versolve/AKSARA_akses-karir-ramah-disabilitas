<?php

$s3 = [
    'driver' => 's3',
    'key' => env('AWS_ACCESS_KEY_ID'),
    'secret' => env('AWS_SECRET_ACCESS_KEY'),
    'region' => env('AWS_DEFAULT_REGION', 'auto'),
    'endpoint' => env('AWS_ENDPOINT'),
    'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', true),
    'throw' => true,
];

$publicLocal = [
    'driver' => 'local',
    'root' => storage_path('app/public'),
    'url' => rtrim((string) env('APP_URL', 'http://localhost'), '/').'/storage',
    'visibility' => 'public',
    'throw' => true,
];

$mediaS3 = [
    ...$s3,
    'bucket' => env('AWS_MEDIA_BUCKET'),
    'url' => env('AWS_MEDIA_URL'),
    'options' => ['CacheControl' => 'public, max-age=86400'],
];

$documentsS3 = [
    ...$s3,
    'bucket' => env('AWS_BUCKET'),
    'url' => env('AWS_URL'),
];

$useCloudMedia = env('PUBLIC_MEDIA_DRIVER', 'local') === 's3';
$useCloudDocuments = env('DOCUMENT_STORAGE_DRIVER', 'local') === 's3';

if (filled($mediaS3['bucket']) && $mediaS3['bucket'] === $documentsS3['bucket']) {
    throw new InvalidArgumentException('Gunakan bucket berbeda untuk gambar publik dan dokumen privat.');
}

if ($useCloudMedia && (! $mediaS3['bucket'] || ! $mediaS3['url'])) {
    throw new InvalidArgumentException('Isi AWS_MEDIA_BUCKET dan AWS_MEDIA_URL untuk gambar di S3.');
}

if ($useCloudDocuments && ! $documentsS3['bucket']) {
    throw new InvalidArgumentException('Isi AWS_BUCKET untuk dokumen di S3.');
}

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

        'public' => $useCloudMedia ? $mediaS3 : $publicLocal,

        'legacy_public' => $publicLocal,

        'documents' => $useCloudDocuments ? $documentsS3 : [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'throw' => true,
        ],

        'media_s3' => $mediaS3,

        's3' => $documentsS3,

    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
