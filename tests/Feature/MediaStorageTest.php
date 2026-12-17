<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\User;
use App\Services\PrivateDocuments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MediaStorageTest extends TestCase
{
    use RefreshDatabase;

    public function test_banner_uses_the_public_disk_url(): void
    {
        Storage::fake('public', ['url' => 'https://images.example.test']);

        $banner = new Banner(['image_path' => 'banners/welcome.png']);

        $this->assertSame('https://images.example.test/banners/welcome.png', $banner->display_image_url);
    }

    public function test_a_signed_document_link_is_bound_to_its_viewer_and_can_read_legacy_files(): void
    {
        Storage::fake('documents');
        Storage::fake('public')->put('cvs/profile/example.pdf', '%PDF-1.4');
        $owner = User::factory()->create(['role' => 'pelamar']);
        $anotherUser = User::factory()->create(['role' => 'pelamar']);
        $this->actingAs($owner);

        $link = PrivateDocuments::url('cvs/profile/example.pdf');
        $this->get($link)->assertOk()->assertStreamedContent('%PDF-1.4');
        $this->get($link.'&path=cvs/other.pdf')->assertForbidden();
        $this->actingAs($anotherUser)->get($link)->assertForbidden();
    }

    public function test_profile_update_cannot_attach_another_users_certificate(): void
    {
        $viewer = User::factory()->create(['role' => 'pelamar']);
        $owner = User::factory()->create(['role' => 'pelamar']);

        $this->actingAs($viewer)->post('/app/profile', [
            'certifications' => [[
                'name' => 'Sertifikat',
                'file_path' => 'certifications/'.$owner->id.'/'.str_repeat('a', 40).'.pdf',
            ]],
        ])->assertInvalid('certifications.0.file_path');
    }

    public function test_existing_files_are_copied_only_to_the_appropriate_bucket(): void
    {
        config([
            'filesystems.disks.media_s3.bucket' => 'images',
            'filesystems.disks.media_s3.url' => 'https://images.example.test',
            'filesystems.disks.s3.bucket' => 'documents',
        ]);
        Storage::fake('local');
        Storage::fake('legacy_public')->put('banners/welcome.png', 'image');
        Storage::disk('legacy_public')->put('cvs/profile/example.pdf', 'document');
        Storage::disk('legacy_public')->put('banners/note.pdf', 'document');
        Storage::fake('media_s3');
        Storage::fake('s3');

        $this->artisan('media:copy-to-object-storage')->assertSuccessful();
        $this->artisan('media:copy-to-object-storage')->assertSuccessful();

        Storage::disk('media_s3')->assertExists('banners/welcome.png');
        Storage::disk('media_s3')->assertMissing(['cvs/profile/example.pdf', 'banners/note.pdf']);
        Storage::disk('s3')->assertExists('cvs/profile/example.pdf');
        Storage::disk('legacy_public')->assertExists('cvs/profile/example.pdf');
    }
}
