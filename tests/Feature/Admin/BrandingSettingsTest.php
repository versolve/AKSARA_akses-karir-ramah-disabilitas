<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BrandingSettingsTest extends TestCase
{
    use RefreshDatabase;

    private ?string $originalSettingsBackup = null;

    private string $settingsPath;

    protected function setUp(): void
    {
        parent::setUp();
        $this->settingsPath = storage_path('app/system_settings.json');
        if (File::exists($this->settingsPath)) {
            $this->originalSettingsBackup = File::get($this->settingsPath);
        }
    }

    protected function tearDown(): void
    {
        if ($this->originalSettingsBackup !== null) {
            File::put($this->settingsPath, $this->originalSettingsBackup);
        } elseif (File::exists($this->settingsPath)) {
            File::delete($this->settingsPath);
        }
        parent::tearDown();
    }

    public function test_admin_can_upload_light_logo_dark_logo_and_favicon_and_share_globally(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);

        $lightLogo = UploadedFile::fake()->image('logo-terang.png', 300, 100);
        $darkLogo = UploadedFile::fake()->image('logo-gelap.png', 300, 100);
        $favicon = UploadedFile::fake()->image('favicon.png', 32, 32);

        $this->actingAs($admin)->post('/admin/settings', [
            'logo_light' => $lightLogo,
            'logo_dark' => $darkLogo,
            'favicon' => $favicon,
        ])->assertRedirect();

        $saved = json_decode(File::get($this->settingsPath), true);
        $this->assertStringContainsString('/storage/branding/', $saved['logo_light_url']);
        $this->assertStringContainsString('/storage/branding/', $saved['logo_dark_url']);
        $this->assertStringContainsString('/storage/branding/', $saved['favicon_url']);

        // Shared via Inertia branding prop
        $this->get('/')->assertStatus(200)->assertInertia(fn (Assert $page) => $page
            ->where('branding.logo_light_url', $saved['logo_light_url'])
            ->where('branding.logo_dark_url', $saved['logo_dark_url'])
            ->where('branding.favicon_url', $saved['favicon_url'])
        );

        // Rendered in Blade root template <link id="dynamic-favicon" href="...">
        $html = $this->get('/')->getContent();
        $this->assertStringContainsString('id="dynamic-favicon"', $html);
        $this->assertStringContainsString($saved['favicon_url'], $html);

        // Admin reset kembali ke default
        $this->actingAs($admin)->post('/admin/settings', [
            'reset_logo_light' => true,
            'reset_logo_dark' => true,
            'reset_favicon' => true,
        ])->assertRedirect();

        $reset = json_decode(File::get($this->settingsPath), true);
        $this->assertSame('/images/logos/logo_biru.svg', $reset['logo_light_url']);
        $this->assertSame('/images/logos/logo_putih.svg', $reset['logo_dark_url']);
        $this->assertSame('/images/logos/logo_profabel.svg', $reset['favicon_url']);
    }
}
