<?php

namespace App\Http\Controllers;

use App\Services\PublicMedia;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ProfileAvatarController extends Controller
{
    /**
     * Upload, resize, and convert user profile picture to standard 300x300 WebP format.
     */
    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpeg,png,jpg,webp', 'max:10240'], // Max 10MB upload allowed
        ]);

        $file = $request->file('avatar');
        $user = $request->user();

        try {
            $rawContent = file_get_contents($file->getRealPath());
            $srcImage = imagecreatefromstring($rawContent);

            if ($srcImage === false) {
                return back()->withErrors(['avatar' => 'Format gambar tidak dapat diproses.']);
            }

            $origWidth = imagesx($srcImage);
            $origHeight = imagesy($srcImage);

            // Calculate center square crop
            $cropSize = min($origWidth, $origHeight);
            $srcX = (int) floor(($origWidth - $cropSize) / 2);
            $srcY = (int) floor(($origHeight - $cropSize) / 2);

            // Target standard avatar dimensions (300x300)
            $targetSize = 300;
            $dstImage = imagecreatetruecolor($targetSize, $targetSize);

            // Preserve alpha channel if any
            imagealphablending($dstImage, false);
            imagesavealpha($dstImage, true);

            // High quality resample & crop
            imagecopyresampled(
                $dstImage,
                $srcImage,
                0,
                0,
                $srcX,
                $srcY,
                $targetSize,
                $targetSize,
                $cropSize,
                $cropSize
            );

            $webp = function_exists('imagewebp');
            $relativePath = 'avatars/avatar_'.$user->id.'_'.Str::uuid().($webp ? '.webp' : '.jpg');
            $stream = tmpfile();
            throw_unless(is_resource($stream), \RuntimeException::class, 'File sementara avatar tidak tersedia.');

            try {
                $encoded = $webp ? imagewebp($dstImage, $stream, 85) : imagejpeg($dstImage, $stream, 85);
                throw_unless($encoded && ftell($stream) > 0, \RuntimeException::class, 'Gambar avatar gagal dikompresi.');
                rewind($stream);

                Storage::disk('public')->put($relativePath, $stream);
            } finally {
                if (is_resource($stream)) {
                    fclose($stream);
                }
                imagedestroy($dstImage);
                imagedestroy($srcImage);
            }

            $oldAvatar = $user->getRawOriginal('avatar');
            $user->update(['avatar' => '/storage/'.$relativePath]);
            $this->deleteStoredAvatar($oldAvatar);

            return back()->with('status', 'Foto profil berhasil diperbarui.');
        } catch (Throwable $e) {
            return back()->withErrors(['avatar' => 'Gagal memproses gambar: ' . $e->getMessage()]);
        }
    }

    /**
     * Delete user profile picture.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($avatar = $user->getRawOriginal('avatar')) {
            $this->deleteStoredAvatar($avatar);
            $user->update(['avatar' => null]);
        }

        return back()->with('status', 'Foto profil berhasil dihapus.');
    }

    private function deleteStoredAvatar(?string $avatar): void
    {
        $path = PublicMedia::storagePath($avatar ?? '');

        if (str_starts_with($path, 'avatars/')) {
            Storage::disk('public')->delete($path);
        }
    }
}
