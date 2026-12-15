<?php

namespace Tests\Feature\Admin;

use App\Models\EmailTemplateSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use League\Flysystem\UnableToWriteFile;
use Mockery;
use Tests\TestCase;

class EmailBrandingSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_switching_logo_modes_keeps_the_saved_storage_path(): void
    {
        $settings = EmailTemplateSetting::query()->firstOrFail();
        $settings->update(['header_logo_url' => '/storage/email-branding/current.svg']);
        $this->actingAs(User::factory()->create(['role' => 'admin']));

        foreach (['image', 'both', 'text'] as $mode) {
            $this->from('/admin/email-automations')
                ->post('/admin/email-automations/settings/header-footer', [
                    ...EmailTemplateSetting::defaultValues(),
                    'header_logo_type' => $mode,
                    'header_logo_url' => 'https://images.example.test/email-branding/current.svg',
                ])
                ->assertRedirect('/admin/email-automations')
                ->assertSessionHasNoErrors();

            $saved = EmailTemplateSetting::getSettings();
            $this->assertSame($mode, $saved->header_logo_type);
            $this->assertSame('/storage/email-branding/current.svg', $saved->header_logo_url);

            $this->get('/admin/email-automations')->assertInertia(fn (Assert $page) => $page
                ->component('admin/email-automations/index')
                ->where('settings.header_logo_type', $mode));

            $header = view('emails.partials.header')->render();
            $this->assertSame($mode !== 'text', str_contains($header, '/email-branding/current.svg'));
            $this->assertSame($mode !== 'image', str_contains($header, 'class="logo-text"'));
        }
    }

    public function test_a_fresh_page_and_email_preview_read_the_saved_mode_even_with_an_old_cache_entry(): void
    {
        $settings = EmailTemplateSetting::query()->firstOrFail();
        Cache::put('prosera_email_template_settings', $settings, 3600);
        DB::table('email_template_settings')->where('id', $settings->id)->update([
            'header_logo_type' => 'image',
            'header_logo_url' => '/storage/email-branding/saved.svg',
        ]);

        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->get('/admin/email-automations')
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/email-automations/index')
                ->where('settings.header_logo_type', 'image'));

        $header = view('emails.partials.header')->render();
        $this->assertStringContainsString('/email-branding/saved.svg', $header);
        $this->assertStringNotContainsString('class="logo-text"', $header);
    }

    public function test_a_failed_replacement_leaves_the_existing_logo_and_mode_in_place(): void
    {
        $disk = Storage::fake('public');
        $oldPath = 'email-branding/current.svg';
        $disk->put($oldPath, 'Current logo');
        $settings = EmailTemplateSetting::query()->firstOrFail();
        $settings->update(['header_logo_type' => 'image', 'header_logo_url' => '/storage/'.$oldPath]);

        $failingDisk = Mockery::mock($disk);
        $failingDisk->shouldReceive('putFileAs')->once()
            ->andThrow(UnableToWriteFile::atLocation('email-branding/new.svg'));
        Storage::set('public', $failingDisk);

        $response = $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->from('/admin/email-automations')
            ->post('/admin/email-automations/settings/header-footer', [
                ...EmailTemplateSetting::defaultValues(),
                'header_logo_type' => 'both',
                'header_logo_file' => UploadedFile::fake()->create('brand.svg', 4, 'image/svg+xml'),
            ]);

        $disk->assertExists($oldPath);
        $response->assertRedirect('/admin/email-automations')->assertSessionHasErrors('header_logo_file');
        $this->assertSame('image', $settings->fresh()->header_logo_type);
        $this->assertSame('/storage/'.$oldPath, $settings->fresh()->header_logo_url);
    }

    public function test_a_successful_replacement_saves_the_new_logo_before_retiring_the_old_one(): void
    {
        $disk = Storage::fake('public');
        $oldPath = 'email-branding/current.svg';
        $disk->put($oldPath, 'Current logo');
        $settings = EmailTemplateSetting::query()->firstOrFail();
        $settings->update(['header_logo_type' => 'image', 'header_logo_url' => '/storage/'.$oldPath]);

        $this->actingAs(User::factory()->create(['role' => 'admin']));
        foreach (['both', 'image'] as $mode) {
            $this->from('/admin/email-automations')
                ->post('/admin/email-automations/settings/header-footer', [
                    ...EmailTemplateSetting::defaultValues(),
                    'header_logo_type' => $mode,
                    'header_logo_file' => UploadedFile::fake()->create('brand.svg', 4, 'image/svg+xml'),
                ])
                ->assertRedirect('/admin/email-automations')
                ->assertSessionHasNoErrors()
                ->assertSessionHas('success');

            $saved = EmailTemplateSetting::getSettings();
            $this->assertSame($mode, $saved->header_logo_type);
            $this->assertStringStartsWith('/storage/email-branding/', $saved->header_logo_url);
            $this->assertSame([substr($saved->header_logo_url, strlen('/storage/'))], $disk->allFiles('email-branding'));
        }
    }

    public function test_an_unsaved_branding_update_removes_only_the_new_upload(): void
    {
        $disk = Storage::fake('public');
        $oldPath = 'email-branding/current.svg';
        $disk->put($oldPath, 'Current logo');
        $settings = EmailTemplateSetting::query()->firstOrFail();
        $settings->update(['header_logo_type' => 'image', 'header_logo_url' => '/storage/'.$oldPath]);
        EmailTemplateSetting::updating(fn () => false);

        $response = $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->from('/admin/email-automations')
            ->post('/admin/email-automations/settings/header-footer', [
                ...EmailTemplateSetting::defaultValues(),
                'header_logo_type' => 'both',
                'header_logo_file' => UploadedFile::fake()->create('brand.svg', 4, 'image/svg+xml'),
            ]);

        $this->assertSame([$oldPath], $disk->allFiles('email-branding'));
        $this->assertSame('image', $settings->fresh()->header_logo_type);
        $response->assertRedirect('/admin/email-automations')->assertSessionHasErrors('branding');
    }
}
