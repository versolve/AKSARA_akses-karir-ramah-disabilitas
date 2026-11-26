<?php

namespace Tests\Feature\Admin;

use App\Models\Banner;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BannerManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_access_banner_management(): void
    {
        $pelamar = User::factory()->create(['role' => 'pelamar']);
        $this->actingAs($pelamar)->get('/admin/banners')->assertStatus(403);
    }

    public function test_admin_can_access_banner_management_page(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        Banner::create([
            'title' => 'Halo, {name}!',
            'type' => 'interactive',
            'order' => 1,
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->get('/admin/banners');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('admin/banners/index')
            ->has('banners')
            ->has('welcomeBanners')
            ->has('welcomeShowcaseBanners')
            ->has('authBanners')
            ->has('stats')
        );
    }

    public function test_admin_can_create_image_banner(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);

        $file = UploadedFile::fake()->image('test-banner.gif');

        $response = $this->actingAs($admin)->post('/admin/banners', [
            'title' => 'Banner Animasi GIF Test',
            'subtitle' => 'Deskripsi banner animasi test',
            'type' => 'image',
            'image' => $file,
            'image_position' => '50% 20%',
            'image_scale' => 125,
            'link_url' => '/jobs',
            'order' => 1,
            'is_active' => 1,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('banners', [
            'title' => 'Banner Animasi GIF Test',
            'type' => 'image',
            'image_position' => '50% 20%',
            'image_scale' => 125,
        ]);

        $banner = Banner::where('title', 'Banner Animasi GIF Test')->first();
        $this->assertNotNull($banner->image_path);
        Storage::disk('public')->assertExists($banner->image_path);
    }

    public function test_admin_can_toggle_banner_active(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $banner = Banner::create([
            'title' => 'Toggle Test',
            'type' => 'info',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->post("/admin/banners/{$banner->id}/toggle");
        $response->assertRedirect();

        $this->assertFalse($banner->fresh()->is_active);
    }

    public function test_admin_can_delete_banner(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $banner = Banner::create([
            'title' => 'Delete Test',
            'type' => 'interactive',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->delete("/admin/banners/{$banner->id}");
        $response->assertRedirect();

        $this->assertDatabaseMissing('banners', ['id' => $banner->id]);
    }

    public function test_seeker_receives_active_banners_on_dashboard(): void
    {
        $pelamar = User::factory()->create(['role' => 'pelamar', 'name' => 'Budi Santoso']);

        Banner::create([
            'title' => 'Halo, {name}!',
            'type' => 'interactive',
            'order' => 1,
            'is_active' => true,
        ]);

        Banner::create([
            'title' => 'Draft Inactive Banner',
            'type' => 'info',
            'order' => 2,
            'is_active' => false,
        ]);

        $response = $this->actingAs($pelamar)->get('/app/dashboard');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('app/dashboard')
            ->has('banners', 1)
            ->where('banners.0.title', 'Halo, Budi Santoso!')
        );
    }

    public function test_admin_can_configure_welcome_hero_and_auth_panel_backgrounds_without_leaking_to_seeker_carousel(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);
        $pelamar = User::factory()->create(['role' => 'pelamar', 'name' => 'Ani']);

        Banner::create([
            'title' => 'Carousel Pelamar',
            'type' => 'interactive',
            'target_role' => 'pelamar',
            'order' => 1,
            'is_active' => true,
        ]);

        // Upload background Welcome Page (parallax)
        $welcomeFile = UploadedFile::fake()->image('welcome-bg.jpg');
        $this->actingAs($admin)->post('/admin/banners', [
            'title' => 'Background Hero Welcome Page',
            'type' => 'image',
            'target_role' => 'welcome_hero',
            'image' => $welcomeFile,
            'image_position' => '50% 30%',
            'image_scale' => 115,
            'text_color' => 'light',
            'order' => 2,
            'is_active' => 1,
        ])->assertRedirect();

        // Upload background Login & Register panel kiri
        $authFile = UploadedFile::fake()->image('auth-bg.png');
        $this->actingAs($admin)->post('/admin/banners', [
            'title' => 'Background Login Register',
            'type' => 'image',
            'target_role' => 'auth_panel',
            'image' => $authFile,
            'image_position' => '40% 60%',
            'image_scale' => 110,
            'text_color' => 'light',
            'order' => 3,
            'is_active' => 1,
        ])->assertRedirect();

        // Upload background Kategori & AI Assistant Welcome Page
        $showcaseFile = UploadedFile::fake()->image('showcase-bg.jpg');
        $this->actingAs($admin)->post('/admin/banners', [
            'title' => 'Background Kategori & AI Welcome',
            'type' => 'image',
            'target_role' => 'welcome_showcase',
            'image' => $showcaseFile,
            'image_position' => '50% 45%',
            'image_scale' => 110,
            'text_color' => 'dark',
            'order' => 2,
            'is_active' => 1,
        ])->assertRedirect();

        // Logout admin terlebih dahulu karena halaman login/register khusus guest
        \Illuminate\Support\Facades\Auth::logout();

        // Welcome page menerima heroBanner dan showcaseBanner
        $this->get('/')->assertStatus(200)->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('heroBanner.title', 'Background Hero Welcome Page')
            ->where('heroBanner.image_position', '50% 30%')
            ->where('heroBanner.image_scale', 115)
            ->where('heroBanner.text_color', 'light')
            ->where('heroBanner.image_url', fn ($url) => is_string($url) && str_contains($url, 'storage/banners/'))
            ->where('showcaseBanner.title', 'Background Kategori & AI Welcome')
            ->where('showcaseBanner.image_position', '50% 45%')
            ->where('showcaseBanner.image_scale', 110)
            ->where('showcaseBanner.text_color', 'dark')
            ->where('showcaseBanner.image_url', fn ($url) => is_string($url) && str_contains($url, 'storage/banners/'))
        );

        // Login & Register menerima authBanner
        $this->get('/login')->assertStatus(200)->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('authBanner.title', 'Background Login Register')
            ->where('authBanner.image_position', '40% 60%')
            ->where('authBanner.image_scale', 110)
            ->where('authBanner.image_url', fn ($url) => is_string($url) && str_contains($url, 'storage/banners/'))
        );

        $this->get('/register')->assertStatus(200)->assertInertia(fn (Assert $page) => $page
            ->component('auth/register')
            ->where('authBanner.title', 'Background Login Register')
        );

        // Carousel dashboard pelamar hanya menerima banner pelamar (tidak bocor welcome_hero / auth_panel)
        $this->actingAs($pelamar)->get('/app/dashboard')->assertStatus(200)->assertInertia(fn (Assert $page) => $page
            ->component('app/dashboard')
            ->has('banners', 1)
            ->where('banners.0.title', 'Carousel Pelamar')
        );
    }
}
